import { Store } from './store';
import { Renderer } from './ui/renderer';
import { ConsoleHook } from './hooks/console';
import { ErrorHook } from './hooks/error';
import { NetworkHook } from './hooks/network';
import { startSystemMonitor } from './ui/system-monitor';
import { AgentConfig, LogEntry, NetworkRequest } from './types';
import { AgentMessage, sanitizeMocks, serialize, SerializedRequest, unwrap, wrap } from './bridge/protocol';

export type AgentStatus = 'connecting' | 'connected' | 'panel' | 'silent';

const DEFAULT_TIMEOUT = 1500;

/**
 * Store del agente: guarda como siempre y además avisa de cada log y petición,
 * para mandarlos a la shell.
 */
class ForwardingStore extends Store {
    constructor(maxLogs: number, private sink: (msg: AgentMessage | ((visitId: string) => AgentMessage)) => void) {
        super(maxLogs);
    }

    addLog(log: LogEntry, maxLogs: number) {
        const message = { type: log.type, args: log.args.map(a => serialize(a)), time: log.time.getTime() };
        super.addLog(log, maxLogs);
        this.sink(visitId => ({ kind: 'log', visitId, log: message }));
    }

    addRequest(req: NetworkRequest) {
        super.addRequest(req);
        const copy = serializeRequest(req);
        this.sink(visitId => ({ kind: 'req', visitId, req: copy }));
    }

    updateRequest(id: string, updates: Partial<NetworkRequest>) {
        super.updateRequest(id, updates);
        const copy: Partial<SerializedRequest> = {};
        if ('status' in updates) copy.status = updates.status;
        if ('duration' in updates) copy.duration = updates.duration;
        if ('resHeaders' in updates) copy.resHeaders = updates.resHeaders;
        if ('resBody' in updates) copy.resBody = serialize(updates.resBody);
        this.sink(visitId => ({ kind: 'req:update', visitId, id, updates: copy }));
    }
}

function serializeRequest(req: NetworkRequest): SerializedRequest {
    return {
        id: req.id,
        method: req.method,
        type: req.type,
        url: req.url,
        fullUrl: req.fullUrl,
        params: { ...req.params },
        reqHeaders: { ...req.reqHeaders },
        resHeaders: { ...req.resHeaders },
        status: req.status,
        _start: req._start,
        duration: req.duration,
        reqBody: serialize(req.reqBody),
        resBody: serialize(req.resBody)
    };
}

/**
 * Agente para los sitios que se muestran dentro de un iframe: captura consola, errores y red
 * igual que el panel, pero en vez de dibujarlo se lo manda a la shell.
 * Si no hay una shell que conteste, muestra su propio panel (o nada, con fallback 'silent').
 */
export class OsoDreamerAgent {
    store: Store;
    status: AgentStatus = 'connecting';
    renderer: Renderer | null = null;
    config: AgentConfig;

    private visitId = '';
    private shellOrigin = '';
    private parentWin: Window | null;
    private buffer: ((visitId: string) => AgentMessage)[] = [];
    private timer: ReturnType<typeof setTimeout> | null = null;
    private readonly onMessage = (e: MessageEvent) => this.handle(e);
    private readonly onPageHide = () => this.post({ kind: 'bye', visitId: this.visitId });

    constructor(config: AgentConfig = {}, private win: Window = window) {
        this.config = { maxLogs: 300, ...config };
        const maxLogs = this.config.maxLogs!;
        this.store = new ForwardingStore(maxLogs, msg => this.forward(msg));

        new ConsoleHook(this.store).enable();
        new ErrorHook(this.store).enable();
        new NetworkHook(this.store).enable();

        this.parentWin = win.parent && win.parent !== win ? win.parent : null;
        if (!this.parentWin) {
            this.giveUp();
            return;
        }

        win.addEventListener('message', this.onMessage);
        this.timer = setTimeout(() => this.giveUp(), this.config.connectTimeout ?? DEFAULT_TIMEOUT);
        this.post({ kind: 'hello', href: win.location.origin + win.location.pathname }, '*');
    }

    private forward(msg: AgentMessage | ((visitId: string) => AgentMessage)) {
        const build = typeof msg === 'function' ? msg : () => msg;
        if (this.status === 'connected') {
            this.post(build(this.visitId));
        } else if (this.status === 'connecting') {
            this.buffer.push(build);
            const max = this.config.maxLogs! * 2;
            if (this.buffer.length > max) this.buffer.splice(0, this.buffer.length - max);
        }
    }

    private handle(e: MessageEvent) {
        if (e.source !== this.parentWin) return;
        const msg = unwrap(e.data);
        if (!msg) return;
        const allowed = this.config.shellOrigins;
        if (allowed && !allowed.includes(e.origin)) return;

        if (msg.kind === 'ack' && this.status === 'connecting' && typeof msg.visitId === 'string') {
            if (this.timer) clearTimeout(this.timer);
            this.visitId = msg.visitId;
            this.shellOrigin = e.origin;
            this.status = 'connected';
            const mocks = sanitizeMocks(msg.mocks);
            if (mocks) this.store.setMocks(mocks);
            const pending = this.buffer;
            this.buffer = [];
            pending.forEach(build => this.post(build(this.visitId)));
            this.win.addEventListener('pagehide', this.onPageHide);
            return;
        }

        if (msg.kind === 'mocks' && this.status === 'connected' && e.origin === this.shellOrigin) {
            const mocks = sanitizeMocks(msg.mocks);
            if (mocks) this.store.setMocks(mocks);
        }
    }

    private giveUp() {
        if (this.status !== 'connecting') return;
        this.win.removeEventListener('message', this.onMessage);
        this.buffer = [];
        if (this.config.fallback === 'silent') {
            this.status = 'silent';
            return;
        }
        this.status = 'panel';
        this.renderer = new Renderer(this.store);
        this.renderer.setConfig(this.config);
        this.renderer.init();
        startSystemMonitor(this.store, this.renderer);
    }

    private post(msg: AgentMessage, targetOrigin = this.shellOrigin) {
        if (!this.parentWin || !targetOrigin) return;
        try {
            this.parentWin.postMessage(wrap(msg), targetOrigin);
        } catch {
            // La shell ya no está disponible.
        }
    }
}
