import { OsoDreamerAgent } from '../src/agent';
import { FrameHost } from '../src/bridge/frame-host';
import { Store } from '../src/store';
import OsoDreamerConsole from '../src/index';
import { envelope, fakeWindow, messageEvent, snapshotGlobals } from './helpers/frames';

describe('OsoDreamerAgent', () => {
    let restore: () => void;

    beforeEach(() => {
        document.body.innerHTML = '';
        restore = snapshotGlobals();
        console.log = jest.fn();
        console.warn = jest.fn();
        console.error = jest.fn();
        console.info = jest.fn();
        jest.useFakeTimers();
    });

    afterEach(() => {
        jest.useRealTimers();
        restore();
    });

    /** Una página dentro de un iframe: su padre es la shell. */
    function framed(origin = 'https://banco.com', path = '/debito') {
        const parent = fakeWindow('https://shell.com');
        const child = fakeWindow(origin, path);
        child.parent = parent;
        return { parent, child };
    }

    const reply = (child: any, parent: any, msg: unknown, origin = 'https://shell.com') =>
        child.dispatchEvent(messageEvent(envelope(msg), origin, parent));

    test('opened alone (no parent) it shows its own panel right away', () => {
        const win = fakeWindow('https://banco.com');
        win.parent = win;
        const agent = new OsoDreamerAgent({}, win);
        expect(agent.status).toBe('panel');
        expect(document.getElementById('odc-btn')).toBeTruthy();
    });

    test("fallback 'silent' shows nothing", () => {
        const win = fakeWindow('https://banco.com');
        win.parent = win;
        const agent = new OsoDreamerAgent({ fallback: 'silent' }, win);
        expect(agent.status).toBe('silent');
        expect(document.getElementById('odc-btn')).toBeNull();
    });

    test('says hello to the parent without query or hash, and waits', () => {
        const { parent, child } = framed();
        const agent = new OsoDreamerAgent({}, child);
        expect(agent.status).toBe('connecting');
        expect(parent.sent[0]).toEqual({ origin: '*', data: envelope({ kind: 'hello', href: 'https://banco.com/debito' }) });
    });

    test('buffers while connecting, then sends everything to the shell origin only', () => {
        const { parent, child } = framed();
        const agent = new OsoDreamerAgent({}, child);
        console.log('antes', { a: 1 });

        reply(child, parent, { kind: 'ack', visitId: 'v1', mocks: [] });
        expect(agent.status).toBe('connected');
        console.warn('después');

        const logs = parent.sent.filter((s: any) => s.data.msg.kind === 'log');
        expect(logs.map((s: any) => s.data.msg.log.args[0])).toEqual(['antes', 'después']);
        expect(logs.every((s: any) => s.origin === 'https://shell.com' && s.data.msg.visitId === 'v1')).toBe(true);
        expect(document.getElementById('odc-btn')).toBeNull();
    });

    test('applies the mocks the shell sends', () => {
        const { parent, child } = framed();
        const agent = new OsoDreamerAgent({}, child);
        const mock = { id: 'm', active: true, method: '*', urlPattern: '/api', status: 200, responseBody: '{}' };
        reply(child, parent, { kind: 'ack', visitId: 'v1', mocks: [mock] });
        expect(agent.store.state.mocks).toHaveLength(1);

        reply(child, parent, { kind: 'mocks', mocks: [] });
        expect(agent.store.state.mocks).toHaveLength(0);

        reply(child, parent, { kind: 'mocks', mocks: [mock] }, 'https://evil.com');
        expect(agent.store.state.mocks).toHaveLength(0);
    });

    test('ignores answers from other windows or from origins outside shellOrigins', () => {
        const { parent, child } = framed();
        const agent = new OsoDreamerAgent({ shellOrigins: ['https://shell.com'] }, child);
        reply(child, fakeWindow('https://shell.com'), { kind: 'ack', visitId: 'x', mocks: [] });
        reply(child, parent, { kind: 'ack', visitId: 'x', mocks: [] }, 'https://evil.com');
        expect(agent.status).toBe('connecting');
        reply(child, parent, { kind: 'ack', visitId: 'x', mocks: [] });
        expect(agent.status).toBe('connected');
    });

    test('without an answer it shows its own panel, with what it captured', () => {
        const { parent, child } = framed();
        const agent = new OsoDreamerAgent({ connectTimeout: 500 }, child);
        console.log('sin shell');
        jest.advanceTimersByTime(500);
        expect(agent.status).toBe('panel');
        expect(agent.store.state.logs.some(l => l.args[0] === 'sin shell')).toBe(true);
        expect(document.getElementById('odc-btn')).toBeTruthy();

        reply(child, parent, { kind: 'ack', visitId: 'late', mocks: [] });
        expect(agent.status).toBe('panel');
    });

    test('says bye when the page goes away', () => {
        const { parent, child } = framed();
        new OsoDreamerAgent({}, child);
        reply(child, parent, { kind: 'ack', visitId: 'v1', mocks: [] });
        child.dispatchEvent(new Event('pagehide'));
        expect(parent.sent[parent.sent.length - 1].data.msg).toEqual({ kind: 'bye', visitId: 'v1' });
    });

    test('forwards requests and their updates', async () => {
        const { parent, child } = framed();
        const agent = new OsoDreamerAgent({}, child);
        reply(child, parent, { kind: 'ack', visitId: 'v1', mocks: [] });
        agent.store.addRequest({
            id: 'r', method: 'GET', type: 'fetch', url: '/a', fullUrl: 'https://banco.com/a', params: {},
            reqHeaders: {}, resHeaders: {}, status: '...', _start: 1, duration: 0, reqBody: null, resBody: null
        });
        agent.store.updateRequest('r', { status: 500, resBody: new Error('boom') });
        const kinds = parent.sent.map((s: any) => s.data.msg.kind);
        expect(kinds).toEqual(expect.arrayContaining(['req', 'req:update']));
        const update = parent.sent.find((s: any) => s.data.msg.kind === 'req:update').data.msg;
        expect(update).toMatchObject({ id: 'r', updates: { status: 500, resBody: { __odcv: 'error', message: 'boom' } } });
    });

    test('OsoDreamerConsole.agent() creates an agent', () => {
        expect(OsoDreamerConsole.agent({ fallback: 'silent' })).toBeInstanceOf(OsoDreamerAgent);
    });
});

describe('agent and shell together', () => {
    let restore: () => void;

    beforeEach(() => {
        restore = snapshotGlobals();
        console.log = jest.fn();
        console.error = jest.fn();
    });

    afterEach(() => restore());

    test('what the site logs ends up in the shell, under its alias', () => {
        const store = new Store();
        const host = new FrameHost(store, { 'https://banco.com/debito': 'Tarjeta de débito' }, 300);
        host.enable();

        const shellWin: any = { postMessage: (data: any) => window.dispatchEvent(messageEvent(data, 'https://banco.com', child)) };
        const child: any = new EventTarget();
        child.location = { origin: 'https://banco.com', pathname: '/debito' };
        child.parent = shellWin;
        child.postMessage = (data: any) => child.dispatchEvent(messageEvent(data, 'https://shell.com', shellWin));

        const agent = new OsoDreamerAgent({}, child);
        expect(agent.status).toBe('connected');

        console.error('Error: token vencido', new Error('token vencido'));
        store.addMock({ id: 'm', active: true, method: '*', urlPattern: '/api', status: 200, responseBody: '{}' });

        expect(store.state.visits[0].label).toBe('Tarjeta de débito');
        const log = store.state.logs.find(l => l.visitId === store.state.visits[0].id)!;
        expect(log.type).toBe('error');
        expect(log.args[1]).toBeInstanceOf(Error);
        expect(agent.store.state.mocks).toHaveLength(1);
        host.disable();
    });
});
