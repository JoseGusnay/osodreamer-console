import { Store } from '../store';
import { FramesConfig, LogType, NetworkRequest, Visit } from '../types';
import { deserialize, SerializedRequest, ShellMessage, unwrap, wrap } from './protocol';

const LOG_TYPES: LogType[] = ['log', 'warn', 'error', 'info'];
const MAX_HREF = 2048;

interface Connection {
    source: MessageEventSource;
    origin: string;
}

interface FrameMatch {
    frameKey: string;
    label: string;
}

/**
 * Lado de la shell: recibe lo que mandan los agentes de los iframes y lo guarda en el store,
 * cada cosa con su visita. Solo acepta orígenes que estén en `frames`.
 */
export class FrameHost {
    private connections = new Map<string, Connection>();
    private visitBySource = new Map<MessageEventSource, string>();
    private readonly onMessage = (e: MessageEvent) => this.handle(e);
    private unsubscribeMocks: (() => void) | null = null;

    constructor(
        private store: Store,
        private frames: FramesConfig,
        private maxLogs: number,
        private win: Window = window
    ) { }

    enable() {
        this.win.addEventListener('message', this.onMessage);
        this.unsubscribeMocks = this.store.onMocksChange(() => this.broadcastMocks());
    }

    disable() {
        this.win.removeEventListener('message', this.onMessage);
        this.unsubscribeMocks?.();
        this.unsubscribeMocks = null;
    }

    /** Qué alias le toca a una URL, o null si su origen no está permitido. */
    match(origin: string, href: string): FrameMatch | null {
        const host = hostOf(origin);
        if (this.frames === '*') return { frameKey: origin, label: host };

        let best: { key: string; value: string | true } | null = null;
        let originAllowed = false;
        for (const key of Object.keys(this.frames)) {
            let keyUrl: URL;
            try {
                keyUrl = new URL(key);
            } catch {
                continue;
            }
            if (keyUrl.origin !== origin) continue;
            originAllowed = true;
            const prefix = keyUrl.origin + keyUrl.pathname;
            if (href.startsWith(prefix) && (!best || key.length > best.key.length)) {
                best = { key, value: this.frames[key] };
            }
        }
        if (!originAllowed) return null;
        if (!best) return { frameKey: origin, label: host };
        const alias = typeof best.value === 'string' && best.value.trim() ? best.value.trim() : '';
        return { frameKey: best.key, label: alias || host };
    }

    private handle(e: MessageEvent) {
        const msg = unwrap(e.data);
        if (!msg || !e.source) return;

        if (msg.kind === 'hello') {
            this.hello(e, msg.href);
            return;
        }

        const visitId = typeof msg.visitId === 'string' ? msg.visitId : '';
        const conn = this.connections.get(visitId);
        // Solo la ventana que abrió la visita puede escribir en ella.
        if (!conn || conn.source !== e.source || conn.origin !== e.origin) return;

        switch (msg.kind) {
            case 'log':
                this.log(visitId, msg.log);
                break;
            case 'req':
                this.request(visitId, msg.req);
                break;
            case 'req:update':
                this.requestUpdate(visitId, msg.id, msg.updates);
                break;
            case 'bye':
                this.end(visitId);
                break;
        }
    }

    private hello(e: MessageEvent, rawHref: unknown) {
        const origin = e.origin;
        const href = normalizeHref(origin, rawHref);
        const m = this.match(origin, href);
        if (!m) return;

        const source = e.source as MessageEventSource;
        const previous = this.visitBySource.get(source);
        if (previous) this.end(previous);

        const now = Date.now();
        const visit: Visit = {
            id: newId(),
            frameKey: m.frameKey,
            label: m.label,
            origin,
            url: href,
            seq: this.store.state.visits.filter(v => v.frameKey === m.frameKey).length + 1,
            startedAt: now
        };
        this.connections.set(visit.id, { source, origin });
        this.visitBySource.set(source, visit.id);
        this.store.addVisit(visit);

        this.send({ source, origin }, { kind: 'ack', visitId: visit.id, mocks: this.store.state.mocks });
    }

    private log(visitId: string, raw: unknown) {
        if (!raw || typeof raw !== 'object') return;
        const l = raw as Record<string, unknown>;
        const type = LOG_TYPES.includes(l.type as LogType) ? (l.type as LogType) : 'log';
        const args = Array.isArray(l.args) ? l.args.map(a => deserialize(a)) : [];
        const time = typeof l.time === 'number' ? new Date(l.time) : new Date();
        this.store.addLog({ type, args, time, visitId }, this.maxLogs);
    }

    private request(visitId: string, raw: unknown) {
        if (!raw || typeof raw !== 'object') return;
        const r = raw as Partial<SerializedRequest>;
        if (typeof r.id !== 'string') return;
        const req: NetworkRequest = {
            id: scopedId(visitId, r.id),
            method: str(r.method, 'GET'),
            type: r.type === 'xhr' ? 'xhr' : 'fetch',
            url: str(r.url, ''),
            fullUrl: str(r.fullUrl, ''),
            params: strRecord(r.params),
            reqHeaders: strRecord(r.reqHeaders),
            resHeaders: strRecord(r.resHeaders),
            status: statusOf(r.status),
            _start: typeof r._start === 'number' ? r._start : Date.now(),
            duration: typeof r.duration === 'number' ? r.duration : 0,
            reqBody: deserialize(r.reqBody),
            resBody: deserialize(r.resBody),
            visitId
        };
        this.store.addRequest(req);
    }

    private requestUpdate(visitId: string, id: unknown, raw: unknown) {
        if (typeof id !== 'string' || !raw || typeof raw !== 'object') return;
        const u = raw as Partial<SerializedRequest>;
        const updates: Partial<NetworkRequest> = {};
        if ('status' in u) updates.status = statusOf(u.status);
        if (typeof u.duration === 'number') updates.duration = u.duration;
        if ('resHeaders' in u) updates.resHeaders = strRecord(u.resHeaders);
        if ('resBody' in u) updates.resBody = deserialize(u.resBody);
        this.store.updateRequest(scopedId(visitId, id), updates);
    }

    private end(visitId: string) {
        const conn = this.connections.get(visitId);
        if (conn && this.visitBySource.get(conn.source) === visitId) this.visitBySource.delete(conn.source);
        this.connections.delete(visitId);
        this.store.endVisit(visitId, Date.now());
    }

    private broadcastMocks() {
        this.connections.forEach(conn => this.send(conn, { kind: 'mocks', mocks: this.store.state.mocks }));
    }

    private send(conn: Connection, msg: ShellMessage) {
        try {
            (conn.source as Window).postMessage(wrap(msg), conn.origin);
        } catch {
            // La ventana ya no existe (el iframe cambió de sitio o se quitó).
        }
    }
}

function newId(): string {
    return Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
}

function scopedId(visitId: string, id: string): string {
    return `${visitId}:${id}`;
}

function hostOf(origin: string): string {
    try {
        return new URL(origin).host || origin;
    } catch {
        return origin;
    }
}

/** origen + ruta, sin query ni hash; si la URL no es del mismo origen, solo el origen. */
function normalizeHref(origin: string, raw: unknown): string {
    if (typeof raw !== 'string' || raw.length > MAX_HREF) return origin;
    try {
        const u = new URL(raw);
        if (u.origin !== origin) return origin;
        return u.origin + u.pathname;
    } catch {
        return origin;
    }
}

function str(v: unknown, fallback: string): string {
    return typeof v === 'string' ? v.slice(0, MAX_HREF) : fallback;
}

function statusOf(v: unknown): number | string {
    if (typeof v === 'number') return v;
    return typeof v === 'string' ? v.slice(0, 20) : '...';
}

function strRecord(v: unknown): Record<string, string> {
    const out: Record<string, string> = {};
    if (!v || typeof v !== 'object') return out;
    Object.keys(v).slice(0, 200).forEach(k => {
        const val = (v as Record<string, unknown>)[k];
        out[k] = typeof val === 'string' ? val.slice(0, MAX_HREF) : String(val);
    });
    return out;
}
