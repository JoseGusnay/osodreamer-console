export type LogType = 'log' | 'warn' | 'error' | 'info';

export interface LogEntry {
    type: LogType;
    args: any[];
    time: Date;
    count?: number;
    /** Visita (sitio dentro de un iframe) que produjo el log. Sin valor = la propia página. */
    visitId?: string;
}

export interface NetworkRequest {
    id: string;
    method: string;
    type: 'fetch' | 'xhr';
    url: string;
    fullUrl: string;
    params: Record<string, string>;
    reqHeaders: Record<string, string>;
    resHeaders: Record<string, string>;
    status: number | string;
    _start: number;
    duration: number;
    reqBody: any;
    resBody: any;
    /** Visita (sitio dentro de un iframe) que hizo la petición. Sin valor = la propia página. */
    visitId?: string;
}

export interface ThemeConfig {
    primary?: string;
    background?: string;
    text?: string;
}

export interface TriggerConfig {
    text?: string;
    color?: string;
    position?: 'bottom-right' | 'bottom-left' | 'top-right' | 'top-left';
}

export type Locale = 'en' | 'es';

/**
 * Sitios (iframes) cuyos logs acepta el panel.
 * - Clave: inicio de la URL del sitio ('https://banco.com/debito'). El origen debe coincidir exacto.
 * - Valor: el alias con que se muestra, o `true` para mostrar el dominio.
 * - `'*'`: acepta cualquier sitio y lo muestra con su dominio (solo para desarrollo).
 */
export type FramesConfig = Record<string, string | true> | '*';

export interface ConsoleConfig {
    maxLogs?: number;
    theme?: ThemeConfig;
    trigger?: TriggerConfig;
    /** Idioma de la interfaz. Por defecto 'en'. */
    locale?: Locale;
    /** Activa la escucha de sitios con `OsoDreamerConsole.agent()` dentro de iframes. */
    frames?: FramesConfig;
}

export interface AgentConfig extends ConsoleConfig {
    /**
     * Orígenes de shell a los que el agente puede mandar sus datos. Sin valor, acepta la
     * ventana padre que responda al saludo.
     */
    shellOrigins?: string[];
    /** Milisegundos que espera la respuesta de la shell. Por defecto 1500. */
    connectTimeout?: number;
    /**
     * Qué hace si no hay shell (página abierta sola o shell sin `frames`):
     * 'panel' muestra su propio panel (por defecto); 'silent' no muestra nada.
     */
    fallback?: 'panel' | 'silent';
}

/** Una carga de un sitio dentro de un iframe de la shell. */
export interface Visit {
    id: string;
    /** Clave de `frames` que coincidió, o el origen si no hubo alias. */
    frameKey: string;
    label: string;
    origin: string;
    /** origen + ruta, sin query ni hash. */
    url: string;
    /** 1 para la primera vez que se carga ese sitio, 2 para la segunda... */
    seq: number;
    startedAt: number;
    endedAt?: number;
}

export interface VisitStats {
    logs: number;
    warns: number;
    errors: number;
    requests: number;
    failedRequests: number;
}

export type ConsoleView = 'list' | 'steps';
export type LevelFilter = 'all' | LogType;

export interface PluginMetadata {
    id: string;
    name: string;
    tabId: string;
}

export interface Plugin {
    metadata: PluginMetadata;
    init(console: any): void;
    render(container: HTMLElement): void;
}

export interface MockRule {
    id: string;
    active: boolean;
    method: string;
    urlPattern: string;
    status: number;
    responseBody: string;
    delay?: number;
}

export interface StoreState {
    logs: LogEntry[];
    reqs: Record<string, NetworkRequest>;
    mocks: MockRule[];
    fps: number;
    isOpen: boolean;
    activeTab: string;
    searchQuery: string;
    visits: Visit[];
    consoleView: ConsoleView;
    /** '' = todo; 'site:<frameKey>' (o 'site:shell'); 'visit:<id>'. */
    sourceFilter: string;
    levelFilter: LevelFilter;
    expandedVisits: Record<string, boolean>;
}
