import { LogEntry, NetworkRequest, StoreState, MockRule, Visit, VisitStats, ConsoleView, LevelFilter } from './types';

/** Clave de origen de lo que hace la propia página (sin iframe). */
export const SHELL_KEY = 'shell';

export class Store {
    state: StoreState;
    listeners: Function[] = [];
    /** Se llama cada vez que cambian los mocks (la shell los reenvía a sus iframes). */
    mockListeners: Function[] = [];

    constructor(_maxLogs: number = 300) {
        this.state = {
            logs: [],
            reqs: {},
            mocks: [],
            fps: 0,
            isOpen: false,
            activeTab: 'console',
            searchQuery: '',
            visits: [],
            consoleView: 'list',
            sourceFilter: '',
            levelFilter: 'all',
            expandedVisits: {}
        };
    }

    addMock(mock: MockRule) {
        this.state.mocks.push(mock);
        this.mocksChanged();
    }

    removeMock(id: string) {
        this.state.mocks = this.state.mocks.filter(m => m.id !== id);
        this.mocksChanged();
    }

    toggleMock(id: string) {
        const m = this.state.mocks.find(m => m.id === id);
        if (m) {
            m.active = !m.active;
            this.mocksChanged();
        }
    }

    updateMock(id: string, updates: Partial<MockRule>) {
        const m = this.state.mocks.find(m => m.id === id);
        if (m) {
            Object.assign(m, updates);
            this.mocksChanged();
        }
    }

    clearMocks() {
        this.state.mocks = [];
        this.mocksChanged();
    }

    /** Reemplaza los mocks (el agente recibe los de la shell). */
    setMocks(mocks: MockRule[]) {
        this.state.mocks = mocks;
        this.notify();
    }

    onMocksChange(listener: Function) {
        this.mockListeners.push(listener);
        return () => {
            this.mockListeners = this.mockListeners.filter(l => l !== listener);
        };
    }

    private mocksChanged() {
        this.mockListeners.forEach(l => l(this.state.mocks));
        this.notify();
    }

    subscribe(listener: Function) {
        this.listeners.push(listener);
        return () => {
            this.listeners = this.listeners.filter(l => l !== listener);
        };
    }

    notify() {
        this.listeners.forEach(l => l(this.state));
    }

    /** Hay al menos un sitio dentro de un iframe enviando datos. */
    hasVisits(): boolean {
        return this.state.visits.length > 0;
    }

    private isVisible(...tabs: string[]): boolean {
        if (!this.state.isOpen) return false;
        const tab = this.state.activeTab;
        if (tabs.includes(tab)) return true;
        if (!this.hasVisits()) return false;
        if (tab === 'steps') return true;
        return tab === 'console' && this.state.consoleView === 'steps';
    }

    addLog(log: LogEntry, maxLogs: number) {
        const lastLog = this.state.logs[this.state.logs.length - 1];
        const isDuplicate = lastLog &&
            lastLog.type === log.type &&
            lastLog.visitId === log.visitId &&
            this.compareArgs(lastLog.args, log.args);

        if (isDuplicate) {
            lastLog.count = (lastLog.count || 1) + 1;
            lastLog.time = log.time;
            if (this.isVisible('console')) {
                this.notify();
            }
            return;
        }

        log.count = 1;
        this.state.logs.push(log);
        if (this.state.logs.length > maxLogs) {
            this.state.logs.shift();
        }

        if (this.isVisible('console')) {
            this.notify();
        }
    }

    private compareArgs(a: any[], b: any[]): boolean {
        if (a.length !== b.length) return false;
        try {
            return JSON.stringify(a) === JSON.stringify(b);
        } catch {
            return false;
        }
    }

    addRequest(req: NetworkRequest) {
        this.state.reqs[req.id] = req;
        if (this.isVisible('network')) {
            this.notify();
        }
    }

    updateRequest(id: string, updates: Partial<NetworkRequest>) {
        if (this.state.reqs[id]) {
            Object.assign(this.state.reqs[id], updates);
            if (this.isVisible('network')) {
                this.notify();
            }
        }
    }

    setSearchQuery(query: string) {
        this.state.searchQuery = query.toLowerCase();
        this.notify();
    }

    // ---- Visitas (sitios dentro de iframes) ----

    addVisit(visit: Visit) {
        this.state.visits.push(visit);
        this.notify();
    }

    endVisit(id: string, at: number) {
        const v = this.getVisit(id);
        if (v && v.endedAt === undefined) {
            v.endedAt = at;
            this.notify();
        }
    }

    getVisit(id: string | undefined): Visit | undefined {
        if (!id) return undefined;
        return this.state.visits.find(v => v.id === id);
    }

    /** Clave del sitio (para el filtro "Origen") de un log o petición. */
    siteKeyOf(visitId: string | undefined): string {
        const v = this.getVisit(visitId);
        return v ? v.frameKey : SHELL_KEY;
    }

    /** Sitios distintos en orden de aparición: la shell primero. */
    getSites(): { key: string; label: string }[] {
        const sites = [{ key: SHELL_KEY, label: '' }];
        this.state.visits.forEach(v => {
            if (!sites.some(s => s.key === v.frameKey)) sites.push({ key: v.frameKey, label: v.label });
        });
        return sites;
    }

    visitStats(visitId: string | undefined): VisitStats {
        const stats: VisitStats = { logs: 0, warns: 0, errors: 0, requests: 0, failedRequests: 0 };
        this.state.logs.forEach(l => {
            if (l.visitId !== visitId) return;
            const n = l.count || 1;
            stats.logs += n;
            if (l.type === 'warn') stats.warns += n;
            if (l.type === 'error') stats.errors += n;
        });
        Object.values(this.state.reqs).forEach(r => {
            if (r.visitId !== visitId) return;
            stats.requests++;
            if (isFailedStatus(r.status)) stats.failedRequests++;
        });
        return stats;
    }

    setConsoleView(view: ConsoleView) {
        this.state.consoleView = view;
        this.notify();
    }

    setSourceFilter(filter: string) {
        this.state.sourceFilter = filter;
        if (!filter.startsWith('visit:')) this.state.levelFilter = 'all';
        this.notify();
    }

    setLevelFilter(level: LevelFilter) {
        this.state.levelFilter = level;
        this.notify();
    }

    setVisitExpanded(key: string, open: boolean) {
        this.state.expandedVisits[key] = open;
        this.notify();
    }

    private matchesSource(visitId: string | undefined): boolean {
        const f = this.state.sourceFilter;
        if (!f) return true;
        if (f.startsWith('visit:')) return (visitId || SHELL_KEY) === f.slice(6);
        if (f.startsWith('site:')) return this.siteKeyOf(visitId) === f.slice(5);
        return true;
    }

    getFilteredLogs(): LogEntry[] {
        const { searchQuery, sourceFilter, levelFilter } = this.state;
        if (!searchQuery && !sourceFilter && levelFilter === 'all') return this.state.logs;

        return this.state.logs.filter(log => {
            if (!this.matchesSource(log.visitId)) return false;
            if (levelFilter !== 'all' && log.type !== levelFilter) return false;
            if (!searchQuery) return true;
            const content = log.args.map(a => {
                try {
                    return typeof a === 'object' ? JSON.stringify(a) : String(a);
                } catch {
                    return '[Circular]';
                }
            }).join(' ').toLowerCase();

            return content.includes(searchQuery);
        });
    }

    getFilteredRequests(): NetworkRequest[] {
        const list = Object.values(this.state.reqs).reverse();
        const { searchQuery, sourceFilter } = this.state;
        if (!searchQuery && !sourceFilter) return list;

        return list.filter(req => {
            if (!this.matchesSource(req.visitId)) return false;
            if (!searchQuery) return true;
            const url = req.url.toLowerCase();
            const method = req.method.toLowerCase();
            const status = String(req.status).toLowerCase();
            return url.includes(searchQuery) ||
                method.includes(searchQuery) ||
                status.includes(searchQuery);
        });
    }

    clearLogs() {
        this.state.logs = [];
        this.notify();
    }

    clearRequests() {
        this.state.reqs = {};
        this.notify();
    }
}

export function isFailedStatus(status: number | string): boolean {
    if (status === 'ERR') return true;
    const n = Number(status);
    return !isNaN(n) && n >= 400;
}
