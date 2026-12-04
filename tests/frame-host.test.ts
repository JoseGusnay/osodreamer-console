import { FrameHost } from '../src/bridge/frame-host';
import { Store } from '../src/store';
import { serialize } from '../src/bridge/protocol';
import { envelope, fakeWindow, messageEvent } from './helpers/frames';

const FRAMES = {
    'https://tramites.com/residencia': 'Residencia fiscal',
    'https://tramites.com': 'Trámites',
    'https://banco.com/debito': 'Tarjeta de débito',
    'https://firma.com': true as const
};

describe('FrameHost', () => {
    let store: Store;
    let host: FrameHost;

    const send = (msg: unknown, origin: string, source: unknown) =>
        window.dispatchEvent(messageEvent(envelope(msg), origin, source));

    const hello = (frame: any, origin: string, href: string) => {
        send({ kind: 'hello', href }, origin, frame);
        const ack = frame.sent[frame.sent.length - 1];
        return ack?.data?.msg?.visitId as string | undefined;
    };

    beforeEach(() => {
        store = new Store();
        host = new FrameHost(store, FRAMES, 300);
        host.enable();
    });

    afterEach(() => host.disable());

    test('ignores sites whose origin is not configured', () => {
        const frame = fakeWindow('https://evil.com');
        expect(hello(frame, 'https://evil.com', 'https://evil.com/x')).toBeUndefined();
        expect(store.state.visits).toHaveLength(0);
        expect(frame.sent).toHaveLength(0);
    });

    test('ignores messages that are not from this library', () => {
        window.dispatchEvent(messageEvent({ kind: 'hello' }, 'https://banco.com', fakeWindow('https://banco.com')));
        expect(store.state.visits).toHaveLength(0);
    });

    test('creates a visit with the longest matching alias and answers only to that origin', () => {
        store.addMock({ id: 'm1', active: true, method: '*', urlPattern: '/api', status: 200, responseBody: '{}' });
        const frame = fakeWindow('https://tramites.com');
        const id = hello(frame, 'https://tramites.com', 'https://tramites.com/residencia/paso?token=secreto#x');

        const visit = store.state.visits[0];
        expect(visit.id).toBe(id);
        expect(visit.label).toBe('Residencia fiscal');
        expect(visit.frameKey).toBe('https://tramites.com/residencia');
        expect(visit.url).toBe('https://tramites.com/residencia/paso');
        expect(visit.seq).toBe(1);
        expect(frame.sent[0].origin).toBe('https://tramites.com');
        expect(frame.sent[0].data.msg.kind).toBe('ack');
        expect(frame.sent[0].data.msg.mocks).toHaveLength(1);
    });

    test('uses the shorter prefix for other paths and the host when the value is true', () => {
        const a = fakeWindow('https://tramites.com');
        hello(a, 'https://tramites.com', 'https://tramites.com/otro');
        const b = fakeWindow('https://firma.com');
        hello(b, 'https://firma.com', 'https://firma.com/firmar');
        expect(store.state.visits.map(v => v.label)).toEqual(['Trámites', 'firma.com']);
    });

    test('a site of an allowed origin but no matching path shows its host', () => {
        const frame = fakeWindow('https://banco.com');
        hello(frame, 'https://banco.com', 'https://banco.com/credito');
        expect(store.state.visits[0]).toMatchObject({ label: 'banco.com', frameKey: 'https://banco.com' });
    });

    test('a href from another origin is replaced by the real origin', () => {
        const frame = fakeWindow('https://banco.com');
        hello(frame, 'https://banco.com', 'https://tramites.com/residencia');
        expect(store.state.visits[0].url).toBe('https://banco.com');
        expect(store.state.visits[0].label).toBe('banco.com');
    });

    test("'*' accepts any site and labels it with its host", () => {
        host.disable();
        host = new FrameHost(store, '*', 300);
        host.enable();
        hello(fakeWindow('http://localhost:5173'), 'http://localhost:5173', 'http://localhost:5173/a');
        expect(store.state.visits[0].label).toBe('localhost:5173');
    });

    test('stores logs of the visit, rebuilding errors and keeping dedupe per visit', () => {
        const frame = fakeWindow('https://banco.com');
        const visitId = hello(frame, 'https://banco.com', 'https://banco.com/debito')!;
        const err = new Error('token vencido');
        send({ kind: 'log', visitId, log: { type: 'error', args: serialize([err]), time: 1000 } }, 'https://banco.com', frame);
        send({ kind: 'log', visitId, log: { type: 'bogus', args: ['x'], time: 1000 } }, 'https://banco.com', frame);
        send({ kind: 'log', visitId, log: { type: 'bogus', args: ['x'], time: 1001 } }, 'https://banco.com', frame);

        const [first, second] = store.state.logs;
        expect(first.visitId).toBe(visitId);
        expect(first.type).toBe('error');
        expect(first.args[0]).toBeInstanceOf(Error);
        expect(second.type).toBe('log');
        expect(second.count).toBe(2);

        store.addLog({ type: 'log', args: ['x'], time: new Date() }, 300);
        expect(store.state.logs).toHaveLength(3);
    });

    test('ignores writes to a visit from another window or origin', () => {
        const frame = fakeWindow('https://banco.com');
        const visitId = hello(frame, 'https://banco.com', 'https://banco.com/debito')!;
        const intruder = fakeWindow('https://banco.com');
        send({ kind: 'log', visitId, log: { type: 'log', args: ['fake'], time: 1 } }, 'https://banco.com', intruder);
        send({ kind: 'log', visitId, log: { type: 'log', args: ['fake'], time: 1 } }, 'https://firma.com', frame);
        send({ kind: 'log', visitId: 'nope', log: { type: 'log', args: ['fake'], time: 1 } }, 'https://banco.com', frame);
        expect(store.state.logs).toHaveLength(0);
    });

    test('a new page in the same iframe ends the previous visit and counts the visit number', () => {
        const frame = fakeWindow('https://tramites.com');
        const first = hello(frame, 'https://tramites.com', 'https://tramites.com/residencia')!;
        hello(frame, 'https://tramites.com', 'https://tramites.com/residencia');
        const [a, b] = store.state.visits;
        expect(a.id).toBe(first);
        expect(a.endedAt).toBeDefined();
        expect(b.seq).toBe(2);
        expect(b.endedAt).toBeUndefined();

        send({ kind: 'log', visitId: first, log: { type: 'log', args: ['late'], time: 1 } }, 'https://tramites.com', frame);
        expect(store.state.logs).toHaveLength(0);
    });

    test('bye ends the visit', () => {
        const frame = fakeWindow('https://banco.com');
        const visitId = hello(frame, 'https://banco.com', 'https://banco.com/debito')!;
        send({ kind: 'bye', visitId }, 'https://banco.com', frame);
        expect(store.state.visits[0].endedAt).toBeDefined();
    });

    test('stores requests with ids scoped to the visit and applies updates', () => {
        const frame = fakeWindow('https://banco.com');
        const visitId = hello(frame, 'https://banco.com', 'https://banco.com/debito')!;
        const req = {
            id: 'r1', method: 'POST', type: 'fetch', url: '/api/cobro', fullUrl: 'https://banco.com/api/cobro',
            params: {}, reqHeaders: { a: 'b' }, resHeaders: {}, status: '...', _start: 5, duration: 0,
            reqBody: serialize({ monto: 25.5 }), resBody: serialize(null)
        };
        send({ kind: 'req', visitId, req }, 'https://banco.com', frame);
        send({ kind: 'req:update', visitId, id: 'r1', updates: { status: 401, duration: 150, resBody: serialize({ error: 'x' }) } }, 'https://banco.com', frame);

        const stored = store.state.reqs[`${visitId}:r1`];
        expect(stored).toMatchObject({ method: 'POST', status: 401, duration: 150, visitId, reqBody: { monto: 25.5 }, resBody: { error: 'x' } });
        expect(store.visitStats(visitId)).toMatchObject({ requests: 1, failedRequests: 1 });
    });

    test('sends mock changes to every open visit', () => {
        const a = fakeWindow('https://banco.com');
        hello(a, 'https://banco.com', 'https://banco.com/debito');
        const b = fakeWindow('https://firma.com');
        const bVisit = hello(b, 'https://firma.com', 'https://firma.com/')!;
        send({ kind: 'bye', visitId: bVisit }, 'https://firma.com', b);

        store.addMock({ id: 'm', active: true, method: 'GET', urlPattern: '/x', status: 500, responseBody: '{}' });
        expect(a.sent[a.sent.length - 1]).toMatchObject({ origin: 'https://banco.com', data: { msg: { kind: 'mocks' } } });
        expect(b.sent.filter((s: any) => s.data.msg.kind === 'mocks')).toHaveLength(0);
    });

    test('disable stops listening', () => {
        host.disable();
        hello(fakeWindow('https://banco.com'), 'https://banco.com', 'https://banco.com/debito');
        expect(store.state.visits).toHaveLength(0);
    });
});
