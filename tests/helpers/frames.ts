/** Utilidades para simular mensajes entre ventanas en jsdom. */

export function messageEvent(data: unknown, origin: string, source: unknown): Event {
    const ev = new Event('message');
    Object.defineProperty(ev, 'data', { value: data });
    Object.defineProperty(ev, 'origin', { value: origin });
    Object.defineProperty(ev, 'source', { value: source });
    return ev;
}

export function envelope(msg: unknown) {
    return { __odc: 'osodreamer-console', v: 1, msg };
}

/** Una ventana falsa: recibe eventos y registra lo que se le manda. */
export function fakeWindow(origin: string, path = '/') {
    const target = new EventTarget() as any;
    target.sent = [] as { data: any; origin: string }[];
    target.location = { origin, pathname: path };
    target.postMessage = (data: any, targetOrigin: string) => target.sent.push({ data, origin: targetOrigin });
    return target;
}

/** Guarda y restaura todo lo que los hooks reemplazan de forma global. */
export function snapshotGlobals() {
    const saved = {
        log: console.log, warn: console.warn, error: console.error, info: console.info,
        fetch: window.fetch,
        open: XMLHttpRequest.prototype.open,
        send: XMLHttpRequest.prototype.send,
        setRequestHeader: XMLHttpRequest.prototype.setRequestHeader,
        onerror: window.onerror,
        onunhandledrejection: window.onunhandledrejection
    };
    return () => {
        console.log = saved.log; console.warn = saved.warn; console.error = saved.error; console.info = saved.info;
        window.fetch = saved.fetch;
        XMLHttpRequest.prototype.open = saved.open;
        XMLHttpRequest.prototype.send = saved.send;
        XMLHttpRequest.prototype.setRequestHeader = saved.setRequestHeader;
        window.onerror = saved.onerror;
        window.onunhandledrejection = saved.onunhandledrejection;
    };
}
