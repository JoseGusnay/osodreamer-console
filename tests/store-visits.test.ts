import { isFailedStatus, Store } from '../src/store';

describe('Store with visits', () => {
    let store: Store;
    let calls: number;

    beforeEach(() => {
        store = new Store();
        calls = 0;
        store.subscribe(() => calls++);
    });

    const addVisit = (id: string, frameKey: string) =>
        store.addVisit({ id, frameKey, label: id, origin: new URL(frameKey).origin, url: frameKey, seq: 1, startedAt: 0 });

    test('without visits, notifies exactly as before (only the visible tab)', () => {
        store.state.isOpen = true;
        store.state.activeTab = 'network';
        store.addLog({ type: 'log', args: ['a'], time: new Date() }, 10);
        expect(calls).toBe(0);
        store.state.activeTab = 'console';
        store.addRequest({ id: 'r', method: 'GET', type: 'fetch', url: '/', fullUrl: '', params: {}, reqHeaders: {}, resHeaders: {}, status: 200, _start: 0, duration: 0, reqBody: null, resBody: null });
        expect(calls).toBe(0);
    });

    test('with visits, the steps tab and the by-step view are refreshed by logs and requests', () => {
        addVisit('v1', 'https://a.com');
        calls = 0;
        store.state.isOpen = true;
        store.state.activeTab = 'steps';
        store.addLog({ type: 'log', args: ['a'], time: new Date(), visitId: 'v1' }, 10);
        store.state.activeTab = 'console';
        store.state.consoleView = 'steps';
        store.addRequest({ id: 'r', method: 'GET', type: 'fetch', url: '/', fullUrl: '', params: {}, reqHeaders: {}, resHeaders: {}, status: 200, _start: 0, duration: 0, reqBody: null, resBody: null, visitId: 'v1' });
        expect(calls).toBe(2);
    });

    test('visit stats count repeated logs and failed requests', () => {
        addVisit('v1', 'https://a.com');
        const l = { type: 'error' as const, args: ['x'], time: new Date(), visitId: 'v1' };
        store.addLog({ ...l }, 10);
        store.addLog({ ...l }, 10);
        store.addRequest({ id: 'r', method: 'GET', type: 'fetch', url: '/', fullUrl: '', params: {}, reqHeaders: {}, resHeaders: {}, status: 'ERR', _start: 0, duration: 0, reqBody: null, resBody: null, visitId: 'v1' });
        expect(store.visitStats('v1')).toEqual({ logs: 2, warns: 0, errors: 2, requests: 1, failedRequests: 1 });
        expect(store.visitStats(undefined)).toEqual({ logs: 0, warns: 0, errors: 0, requests: 0, failedRequests: 0 });
    });

    test('filters by site, by visit and by level; changing source resets the level', () => {
        addVisit('v1', 'https://a.com');
        addVisit('v2', 'https://a.com');
        store.addLog({ type: 'log', args: ['shell'], time: new Date() }, 10);
        store.addLog({ type: 'warn', args: ['a1'], time: new Date(), visitId: 'v1' }, 10);
        store.addLog({ type: 'log', args: ['a2'], time: new Date(), visitId: 'v2' }, 10);

        store.setSourceFilter('site:https://a.com');
        expect(store.getFilteredLogs().map(l => l.args[0])).toEqual(['a1', 'a2']);
        store.setSourceFilter('site:shell');
        expect(store.getFilteredLogs().map(l => l.args[0])).toEqual(['shell']);
        store.setSourceFilter('visit:v1');
        store.setLevelFilter('log');
        expect(store.getFilteredLogs()).toHaveLength(0);
        store.setSourceFilter('');
        expect(store.state.levelFilter).toBe('all');
        expect(store.getFilteredLogs()).toHaveLength(3);
    });

    test('sites are listed once each, shell first', () => {
        addVisit('v1', 'https://a.com');
        addVisit('v2', 'https://a.com');
        addVisit('v3', 'https://b.com');
        expect(store.getSites().map(s => s.key)).toEqual(['shell', 'https://a.com', 'https://b.com']);
    });

    test('mock listeners hear every change', () => {
        const heard: number[] = [];
        store.onMocksChange((m: unknown[]) => heard.push(m.length));
        store.addMock({ id: '1', active: true, method: '*', urlPattern: '/', status: 200, responseBody: '' });
        store.toggleMock('1');
        store.updateMock('1', { status: 500 });
        store.removeMock('1');
        store.addMock({ id: '2', active: true, method: '*', urlPattern: '/', status: 200, responseBody: '' });
        store.clearMocks();
        expect(heard).toEqual([1, 1, 1, 0, 1, 0]);
    });

    test('isFailedStatus', () => {
        expect(isFailedStatus(200)).toBe(false);
        expect(isFailedStatus('...')).toBe(false);
        expect(isFailedStatus(404)).toBe(true);
        expect(isFailedStatus('ERR')).toBe(true);
    });
});
