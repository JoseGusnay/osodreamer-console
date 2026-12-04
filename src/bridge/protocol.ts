import { LogType, MockRule } from '../types';

/**
 * Mensajes entre el agente (dentro de un iframe) y la shell (la página con el panel).
 * Viajan por postMessage, así que todo es JSON simple: los valores se pasan por `serialize`.
 */
export const PROTOCOL = 'osodreamer-console';
export const PROTOCOL_VERSION = 1;

export interface SerializedLog {
    type: LogType;
    args: unknown[];
    time: number;
}

export interface SerializedRequest {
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
    reqBody: unknown;
    resBody: unknown;
}

export type AgentMessage =
    | { kind: 'hello'; href: string }
    | { kind: 'log'; visitId: string; log: SerializedLog }
    | { kind: 'req'; visitId: string; req: SerializedRequest }
    | { kind: 'req:update'; visitId: string; id: string; updates: Partial<SerializedRequest> }
    | { kind: 'bye'; visitId: string };

export type ShellMessage =
    | { kind: 'ack'; visitId: string; mocks: MockRule[] }
    | { kind: 'mocks'; mocks: MockRule[] };

export interface Envelope<T> {
    __odc: typeof PROTOCOL;
    v: number;
    msg: T;
}

export function wrap<T>(msg: T): Envelope<T> {
    return { __odc: PROTOCOL, v: PROTOCOL_VERSION, msg };
}

/** Devuelve el mensaje si `data` es un sobre válido de esta librería; si no, null. */
export function unwrap(data: unknown): { kind: string;[k: string]: unknown } | null {
    if (!data || typeof data !== 'object') return null;
    const env = data as Partial<Envelope<unknown>>;
    if (env.__odc !== PROTOCOL || env.v !== PROTOCOL_VERSION) return null;
    const msg = env.msg as { kind?: unknown } | undefined;
    if (!msg || typeof msg !== 'object' || typeof msg.kind !== 'string') return null;
    return msg as { kind: string };
}

// ---- Valores que no son JSON ----

const TAG = '__odcv';
const MAX_DEPTH = 6;
const MAX_KEYS = 100;
const MAX_STRING = 10000;

type Tagged =
    | { [TAG]: 'undefined' }
    | { [TAG]: 'fn'; name: string }
    | { [TAG]: 'error'; name: string; message: string; stack: string }
    | { [TAG]: 'text'; text: string };

/** Texto que se muestra tal cual (sin comillas): funciones, nodos, fechas, referencias cíclicas. */
export class RemoteText {
    constructor(public text: string) { }
}

function tagged(t: Tagged) {
    return t;
}

function cut(s: string): string {
    return s.length > MAX_STRING ? s.slice(0, MAX_STRING) + '…' : s;
}

/** Convierte cualquier valor en algo que postMessage puede copiar sin fallar. */
export function serialize(value: unknown, depth = 0, seen: WeakSet<object> = new WeakSet()): unknown {
    if (value === undefined) return tagged({ [TAG]: 'undefined' });
    if (value === null || typeof value === 'boolean') return value;
    if (typeof value === 'number') return Number.isFinite(value) ? value : tagged({ [TAG]: 'text', text: String(value) });
    if (typeof value === 'string') return cut(value);
    if (typeof value === 'bigint') return tagged({ [TAG]: 'text', text: `${value}n` });
    if (typeof value === 'symbol') return tagged({ [TAG]: 'text', text: value.toString() });
    if (typeof value === 'function') return tagged({ [TAG]: 'fn', name: value.name || '' });

    const obj = value as object;
    if (obj instanceof Error) {
        return tagged({ [TAG]: 'error', name: obj.name, message: cut(obj.message), stack: cut(obj.stack || '') });
    }
    if (obj instanceof Date) {
        return tagged({ [TAG]: 'text', text: isNaN(obj.getTime()) ? 'Invalid Date' : obj.toISOString() });
    }
    if (typeof Node !== 'undefined' && obj instanceof Node) {
        return tagged({ [TAG]: 'text', text: describeNode(obj) });
    }
    if (seen.has(obj)) return tagged({ [TAG]: 'text', text: '[Circular]' });
    if (depth >= MAX_DEPTH) return tagged({ [TAG]: 'text', text: Array.isArray(obj) ? `Array(${obj.length})` : '{…}' });

    seen.add(obj);
    try {
        if (obj instanceof Map) {
            const out: Record<string, unknown> = {};
            let i = 0;
            obj.forEach((v, k) => {
                if (i++ < MAX_KEYS) out[String(k)] = serialize(v, depth + 1, seen);
            });
            return out;
        }
        if (obj instanceof Set) {
            return Array.from(obj).slice(0, MAX_KEYS).map(v => serialize(v, depth + 1, seen));
        }
        if (Array.isArray(obj)) {
            const out = obj.slice(0, MAX_KEYS).map(v => serialize(v, depth + 1, seen));
            if (obj.length > MAX_KEYS) out.push(tagged({ [TAG]: 'text', text: `… ${obj.length - MAX_KEYS} more` }));
            return out;
        }
        const out: Record<string, unknown> = {};
        let keys: string[];
        try {
            keys = Object.keys(obj);
        } catch {
            return tagged({ [TAG]: 'text', text: '[Object]' });
        }
        keys.slice(0, MAX_KEYS).forEach(k => {
            try {
                out[k] = serialize((obj as Record<string, unknown>)[k], depth + 1, seen);
            } catch {
                out[k] = tagged({ [TAG]: 'text', text: '[Error]' });
            }
        });
        if (keys.length > MAX_KEYS) out['…'] = tagged({ [TAG]: 'text', text: `${keys.length - MAX_KEYS} more` });
        return out;
    } finally {
        seen.delete(obj);
    }
}

/** Reconstruye en la shell lo que `serialize` mandó. */
export function deserialize(value: unknown, depth = 0): unknown {
    if (value === null || typeof value !== 'object') return value;
    if (depth > MAX_DEPTH + 1) return new RemoteText('{…}');
    if (Array.isArray(value)) return value.map(v => deserialize(v, depth + 1));

    const t = (value as Record<string, unknown>)[TAG];
    if (typeof t === 'string') {
        const v = value as Record<string, unknown>;
        if (t === 'undefined') return undefined;
        if (t === 'fn') return new RemoteText(`f ${String(v.name || '()')}`);
        if (t === 'text') return new RemoteText(String(v.text ?? ''));
        if (t === 'error') {
            const err = new Error(String(v.message ?? ''));
            err.name = String(v.name ?? 'Error');
            err.stack = String(v.stack ?? '');
            return err;
        }
    }
    const out: Record<string, unknown> = {};
    Object.keys(value).forEach(k => {
        out[k] = deserialize((value as Record<string, unknown>)[k], depth + 1);
    });
    return out;
}

function describeNode(node: Node): string {
    if (typeof Element !== 'undefined' && node instanceof Element) {
        const id = node.id ? `#${node.id}` : '';
        const cls = typeof node.className === 'string' && node.className.trim()
            ? '.' + node.className.trim().split(/\s+/).join('.')
            : '';
        return `<${node.tagName.toLowerCase()}${id}${cls}>`;
    }
    return node.nodeName;
}

/** Valida y limpia los mocks que llegan por mensaje. */
export function sanitizeMocks(input: unknown): MockRule[] | null {
    if (!Array.isArray(input)) return null;
    const out: MockRule[] = [];
    for (const m of input) {
        if (!m || typeof m !== 'object') return null;
        const r = m as Record<string, unknown>;
        if (typeof r.id !== 'string' || typeof r.method !== 'string' || typeof r.urlPattern !== 'string' ||
            typeof r.responseBody !== 'string' || typeof r.status !== 'number' || typeof r.active !== 'boolean') {
            return null;
        }
        out.push({
            id: r.id,
            active: r.active,
            method: r.method,
            urlPattern: r.urlPattern,
            status: r.status,
            responseBody: r.responseBody,
            delay: typeof r.delay === 'number' ? r.delay : undefined
        });
    }
    return out;
}
