import type { Renderer } from './renderer';
import { button, el, iconButton } from './dom';

/** Pestaña Almacenamiento: claves de localStorage y sessionStorage, con ver, borrar y borrar todo. */
export class StorageView {
    constructor(private r: Renderer) { }

    render(container: HTMLElement) {
        container.innerHTML = '';
        const bar = el('div', 'odc__toolbar');
        bar.appendChild(el('span', 'odc__grow'));
        const refresh = button(this.r.t.storageRefresh, 'odc__btn', () => this.render(container));
        bar.appendChild(refresh);
        container.appendChild(bar);
        this.section(container, 'Local Storage', () => window.localStorage);
        this.section(container, 'Session Storage', () => window.sessionStorage);
    }

    private section(container: HTMLElement, title: string, get: () => Storage) {
        const t = this.r.t;
        const sec = el('section', 'odc__store');
        const head = el('div', 'odc__store-head');
        head.appendChild(el('h2', 'odc__section odc__section--flat', title));
        sec.appendChild(head);
        container.appendChild(sec);

        let store: Storage;
        try {
            store = get();
            void store.length;
        } catch {
            sec.appendChild(el('p', 'odc__empty-help', t.storageNoAccess));
            return;
        }

        const keys: string[] = [];
        for (let i = 0; i < store.length; i++) {
            const k = store.key(i);
            if (k !== null) keys.push(k);
        }
        keys.sort((a, b) => a.localeCompare(b));

        if (keys.length) {
            head.appendChild(button(t.storageClear(title), 'odc__btn odc__btn--danger-text', () => {
                const saved = keys.map(k => [k, store.getItem(k) ?? ''] as const);
                store.clear();
                this.render(container);
                this.r.showUndo(t.storageCleared(title), () => {
                    saved.forEach(([k, v]) => { try { store.setItem(k, v); } catch { /* cuota llena */ } });
                    this.render(container);
                });
            }));
        } else {
            sec.appendChild(el('p', 'odc__empty-help', t.storageEmpty));
            return;
        }

        const list = el('ul', 'odc__list');
        keys.forEach(k => {
            const value = store.getItem(k) ?? '';
            const item = el('li', 'odc__kvrow');
            const open = el('button', 'odc__kvrow-main');
            open.type = 'button';
            open.setAttribute('aria-label', `${k}: ${t.detail}`);
            open.appendChild(el('span', 'odc__kvrow-key', k));
            open.appendChild(el('span', 'odc__kvrow-val', value));
            open.onclick = () => this.r.showValue(k, value, () => {
                store.removeItem(k);
                this.render(container);
            });
            item.appendChild(open);
            item.appendChild(iconButton('trash', t.deleteNamed(k), () => {
                store.removeItem(k);
                this.render(container);
            }, 'odc__ibtn odc__ibtn--danger'));
            list.appendChild(item);
        });
        sec.appendChild(list);
    }
}
