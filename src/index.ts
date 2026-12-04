import { Store } from './store';
import { Renderer } from './ui/renderer';
import { ConsoleHook } from './hooks/console';
import { ErrorHook } from './hooks/error';
import { NetworkHook } from './hooks/network';
import { FrameHost } from './bridge/frame-host';
import { startSystemMonitor } from './ui/system-monitor';
import { OsoDreamerAgent } from './agent';
import { AgentConfig, ConsoleConfig, Plugin } from './types';

export * from './types';
// Solo tipos: un export con valor cambiaría lo que reciben quienes usan el UMD o require().
export type { OsoDreamerAgent, AgentStatus } from './agent';

export default class OsoDreamerConsole {
    store: Store;
    renderer: Renderer;
    consoleHook: ConsoleHook;
    errorHook: ErrorHook;
    networkHook: NetworkHook;
    config: ConsoleConfig;
    plugins: Plugin[] = [];
    /** Escucha de los iframes; solo existe si se pasó `frames`. */
    frameHost: FrameHost | null = null;

    static init(config?: ConsoleConfig): OsoDreamerConsole {
        return new OsoDreamerConsole(config);
    }

    /**
     * Para los sitios que se muestran dentro de un iframe de una shell con `frames`:
     * captura todo y lo manda al panel de la shell, sin dibujar nada propio.
     * Abierto sin shell, muestra su propio panel (salvo `fallback: 'silent'`).
     */
    static agent(config?: AgentConfig): OsoDreamerAgent {
        return new OsoDreamerAgent(config);
    }

    constructor(config: ConsoleConfig = {}) {
        this.config = { maxLogs: 300, ...config };

        this.store = new Store(this.config.maxLogs);

        this.renderer = new Renderer(this.store);
        this.renderer.setConfig(this.config);

        this.consoleHook = new ConsoleHook(this.store);
        this.errorHook = new ErrorHook(this.store);
        this.networkHook = new NetworkHook(this.store);

        if (this.config.frames) {
            this.frameHost = new FrameHost(this.store, this.config.frames, this.config.maxLogs!);
        }

        this.init();
    }

    use(plugin: Plugin) {
        this.plugins.push(plugin);
        plugin.init(this);
        if (this.renderer) {
            this.renderer.addPlugin(plugin);
        }
    }

    private init() {
        this.renderer.init();

        this.consoleHook.enable();
        this.errorHook.enable();
        this.networkHook.enable();
        this.frameHost?.enable();

        startSystemMonitor(this.store, this.renderer);

        console.log("%c OsoDreamer Console Active ", "background:#1d1d1f;color:#fff;border-radius:4px;padding:3px;font-weight:bold;");
    }
}


if (typeof window !== 'undefined') {

    (window as any).OsoDreamerConsole = OsoDreamerConsole;
}
