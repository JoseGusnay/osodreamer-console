import { deserialize, RemoteText, sanitizeMocks, serialize, unwrap, wrap } from '../src/bridge/protocol';

const roundTrip = (v: unknown) => deserialize(JSON.parse(JSON.stringify(serialize(v))));

describe('protocol', () => {
    test('keeps plain JSON values as they are', () => {
        const value = { a: 1, b: 'x', c: [true, null, { d: 2.5 }] };
        expect(roundTrip(value)).toEqual(value);
    });

    test('rebuilds errors with name, message and stack', () => {
        const err = new TypeError('token vencido');
        err.stack = 'TypeError: token vencido\n    at cobrar (debito.js:88)';
        const back = roundTrip(err) as Error;
        expect(back).toBeInstanceOf(Error);
        expect(back.name).toBe('TypeError');
        expect(back.message).toBe('token vencido');
        expect(back.stack).toContain('debito.js:88');
    });

    test('turns values that are not JSON into readable text', () => {
        function guardar() { }
        const div = document.createElement('div');
        div.id = 'formulario';
        div.className = 'a b';
        const back = roundTrip([guardar, undefined, div, new Date('2026-01-02T03:04:05Z'), NaN, BigInt(5), Symbol('s')]) as unknown[];
        expect(back[0]).toEqual(new RemoteText('f guardar'));
        expect(back[1]).toBeUndefined();
        expect(back[2]).toEqual(new RemoteText('<div#formulario.a.b>'));
        expect(back[3]).toEqual(new RemoteText('2026-01-02T03:04:05.000Z'));
        expect(back[4]).toEqual(new RemoteText('NaN'));
        expect(back[5]).toEqual(new RemoteText('5n'));
        expect(back[6]).toEqual(new RemoteText('Symbol(s)'));
    });

    test('cuts cycles, depth, long lists and long strings', () => {
        const a: any = { name: 'a' };
        a.self = a;
        expect(roundTrip(a)).toEqual({ name: 'a', self: new RemoteText('[Circular]') });

        const deep = { l1: { l2: { l3: { l4: { l5: { l6: { l7: 1 } } } } } } };
        expect(JSON.stringify(roundTrip(deep))).toContain('{…}');

        const list = Array.from({ length: 150 }, (_, i) => i);
        const back = roundTrip(list) as unknown[];
        expect(back).toHaveLength(101);
        expect(back[100]).toEqual(new RemoteText('… 50 more'));

        expect((roundTrip('x'.repeat(20000)) as string).length).toBe(10001);
    });

    test('repeated (non-cyclic) references are kept', () => {
        const shared = { v: 1 };
        expect(roundTrip({ a: shared, b: shared })).toEqual({ a: { v: 1 }, b: { v: 1 } });
    });

    test('maps and sets become objects and lists', () => {
        expect(roundTrip(new Map([['k', 1]]))).toEqual({ k: 1 });
        expect(roundTrip(new Set([1, 2]))).toEqual([1, 2]);
    });

    test('unwrap only accepts envelopes of this library and version', () => {
        expect(unwrap(wrap({ kind: 'hello', href: 'x' }))).toEqual({ kind: 'hello', href: 'x' });
        expect(unwrap(null)).toBeNull();
        expect(unwrap('text')).toBeNull();
        expect(unwrap({ __odc: 'other', v: 1, msg: { kind: 'hello' } })).toBeNull();
        expect(unwrap({ __odc: 'osodreamer-console', v: 2, msg: { kind: 'hello' } })).toBeNull();
        expect(unwrap({ __odc: 'osodreamer-console', v: 1, msg: { kind: 5 } })).toBeNull();
    });

    test('sanitizeMocks keeps valid mocks and rejects malformed lists', () => {
        const mock = { id: '1', active: true, method: '*', urlPattern: '/api', status: 200, responseBody: '{}', delay: 10, extra: 'x' };
        expect(sanitizeMocks([mock])).toEqual([{ id: '1', active: true, method: '*', urlPattern: '/api', status: 200, responseBody: '{}', delay: 10 }]);
        expect(sanitizeMocks([{ ...mock, status: '200' }])).toBeNull();
        expect(sanitizeMocks('nope')).toBeNull();
        expect(sanitizeMocks([null])).toBeNull();
    });
});
