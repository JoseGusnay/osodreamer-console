/** Piezas de interfaz comunes. Todo texto entra con textContent: nunca como HTML. */
import { RemoteText } from '../bridge/protocol';

export function el<K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', text = ''): HTMLElementTagNameMap[K] {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text) e.textContent = text;
    return e;
}

/** Botón con texto visible. */
export function button(text: string, cls = 'odc__btn', onClick?: () => void): HTMLButtonElement {
    const b = el('button', cls, text);
    b.type = 'button';
    if (onClick) b.onclick = (e) => { e.stopPropagation(); onClick(); };
    return b;
}

const ICONS: Record<string, string> = {
    trash: '<polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>',
    close: '<line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line>',
    copy: '<rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path>',
    check: '<polyline points="20 6 9 17 4 12"></polyline>',
    expand: '<polyline points="15 3 21 3 21 9"></polyline><polyline points="9 21 3 21 3 15"></polyline><line x1="21" y1="3" x2="14" y2="10"></line><line x1="3" y1="21" x2="10" y2="14"></line>',
    shrink: '<polyline points="4 14 10 14 10 20"></polyline><polyline points="20 10 14 10 14 4"></polyline><line x1="14" y1="10" x2="21" y2="3"></line><line x1="3" y1="21" x2="10" y2="14"></line>',
    refresh: '<polyline points="23 4 23 10 17 10"></polyline><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"></path>',
    plus: '<line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line>'
};

/** SVG de un ícono propio (contenido fijo, no viene de datos). */
export function icon(name: keyof typeof ICONS | string, size = 16): SVGSVGElement {
    const holder = document.createElement('span');
    holder.innerHTML = `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name] || ''}</svg>`;
    return holder.firstElementChild as SVGSVGElement;
}

/** Botón de solo ícono: lleva nombre accesible y tooltip. */
export function iconButton(name: string, label: string, onClick: () => void, cls = 'odc__ibtn'): HTMLButtonElement {
    const b = el('button', cls);
    b.type = 'button';
    b.setAttribute('aria-label', label);
    b.title = label;
    b.appendChild(icon(name));
    b.onclick = (e) => { e.stopPropagation(); onClick(); };
    return b;
}

/**
 * Copia texto al portapapeles. En webviews y páginas sin HTTPS `navigator.clipboard` suele no existir
 * o estar bloqueado: ahí se usa un textarea temporal.
 */
export async function copyText(text: string): Promise<boolean> {
    try {
        if (navigator.clipboard && window.isSecureContext) {
            await navigator.clipboard.writeText(text);
            return true;
        }
    } catch {
        // Sigue con el plan B.
    }
    try {
        const area = document.createElement('textarea');
        area.value = text;
        area.setAttribute('readonly', '');
        area.style.cssText = 'position:fixed;top:0;left:0;opacity:0;pointer-events:none';
        document.body.appendChild(area);
        area.select();
        area.setSelectionRange(0, text.length);
        const ok = document.execCommand('copy');
        area.remove();
        return ok;
    } catch {
        return false;
    }
}

/** Copia y muestra el resultado en el mismo botón por un momento. */
export function copyWithFeedback(btn: HTMLElement, text: string, okLabel: string, failLabel: string) {
    const original = btn.innerHTML;
    const originalLabel = btn.getAttribute('aria-label');
    void copyText(text).then(ok => {
        btn.classList.add(ok ? 'odc--copied' : 'odc--copy-failed');
        if (btn.querySelector('svg') && !btn.textContent?.trim()) {
            btn.innerHTML = '';
            btn.appendChild(icon(ok ? 'check' : 'close'));
        } else {
            btn.textContent = ok ? okLabel : failLabel;
        }
        btn.setAttribute('aria-label', ok ? okLabel : failLabel);
        setTimeout(() => {
            btn.innerHTML = original;
            btn.classList.remove('odc--copied', 'odc--copy-failed');
            if (originalLabel) btn.setAttribute('aria-label', originalLabel);
        }, 1500);
    });
}

/** Texto para copiar de un valor capturado (objetos como JSON con sangría). */
export function toCopyText(value: unknown): string {
    if (typeof value === 'string') return value;
    if (value === undefined) return 'undefined';
    if (value instanceof RemoteText) return value.text;
    try {
        const seen = new WeakSet();
        return JSON.stringify(value, (_k, v) => {
            if (typeof v === 'object' && v !== null) {
                if (seen.has(v)) return '[Circular]';
                seen.add(v);
            }
            if (v instanceof RemoteText) return v.text;
            if (typeof v === 'function') return `f ${v.name || '()'}`;
            return v;
        }, 2) ?? String(value);
    } catch {
        return String(value);
    }
}
