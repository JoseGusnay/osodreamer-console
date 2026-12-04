import { Store } from '../store';
import { LogEntry, NetworkRequest, ConsoleConfig, Plugin } from '../types';
import { STYLES } from './styles';
import { Draggable } from './draggable';
import { messages, Messages } from '../i18n';
import { RemoteText } from '../bridge/protocol';
import { FramesView } from './frames-view';
import { MocksView, NO_BODY_STATUS } from './mocks-view';
import { StorageView } from './storage-view';
import { button, copyWithFeedback, el, icon, iconButton, toCopyText } from './dom';

export class Renderer {
    store: Store;
    dom: any = {};
    config: ConsoleConfig = {};
    plugins: Plugin[] = [];
    t: Messages = messages();
    /** Vista de sitios en iframes; solo existe si la configuración trae `frames`. */
    framesView: FramesView | null = null;
    mocksView = new MocksView(this);
    storageView = new StorageView(this);
    /** Panel agrandado a toda la altura (útil en el teléfono). */
    expanded = false;

    constructor(store: Store) {
        this.store = store;
    }

    setConfig(config: ConsoleConfig) {
        this.config = config;
        this.t = messages(config.locale);
        this.framesView = config.frames ? new FramesView(this) : null;
        this.applyTheme();
        this.applyTrigger();
    }

    addPlugin(plugin: Plugin) {
        this.plugins.push(plugin);
        const scroll = this.dom.root.querySelector('.odc__tabs-scroll');
        if (scroll) {
            const tab = document.createElement('div');
            tab.className = 'odc__tab';
            tab.dataset.tab = plugin.metadata.tabId;
            tab.textContent = plugin.metadata.name;
            tab.onclick = () => this.switchTab(plugin.metadata.tabId);
            scroll.appendChild(tab);
        }
    }

    init() {
        this.injectStyles();
        this.buildDOM();
        this.bindEvents();
        new Draggable(this.dom.btn, () => this.toggle());

        this.switchTab('console');

        this.store.subscribe(() => this.render());
    }

    injectStyles() {
        const ID = 'osodreamer-console-style';
        if (!document.getElementById(ID)) {
            const style = document.createElement('style');
            style.id = ID;
            style.textContent = STYLES;
            document.head.appendChild(style);
        }
    }

    buildDOM() {
        const root = document.createElement('div');
        root.className = 'odc';
        const t = this.t;
        const stepsTab = this.framesView ? `<div class="odc__tab" data-tab="steps">${t.tabSteps}</div>` : '';
        root.innerHTML = `
        <div class="odc__trigger" id="odc-btn"><div class="odc__dot"></div></div>
        <div class="odc__panel" id="odc-panel">
            <div class="odc__header">
                <div class="odc__tabs-scroll">
                    ${stepsTab}
                    <div class="odc__tab odc__tab--active" data-tab="console">${t.tabConsole}</div>
                    <div class="odc__tab" data-tab="network">${t.tabNetwork}</div>
                    <div class="odc__tab" data-tab="mocks">${t.tabMocks}</div>
                    <div class="odc__tab" data-tab="storage">${t.tabStorage}</div>
                    <div class="odc__tab" data-tab="system">${t.tabSystem}</div>
                </div>
                <div class="odc__spacer"></div>
                <input class="odc__search" id="odc-search" placeholder="${t.filter}" aria-label="${t.filter}" />
                <div class="odc__clear" id="odc-clear" role="button" tabindex="0" aria-label="${t.clear}" title="${t.clear}">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg>
                </div>
                <button type="button" class="odc__expand" id="odc-expand" aria-label="${t.expand}" title="${t.expand}" aria-pressed="false"></button>
                <div class="odc__close" id="odc-close" role="button" tabindex="0" aria-label="${t.close}" title="${t.close}">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
                </div>
            </div>
            <div class="odc__subbar" id="odc-subbar" hidden></div>
            <div class="odc__focus" id="odc-focus" hidden></div>
            <div class="odc__content" id="odc-content"></div>
            <div class="odc__input-box" id="odc-input-box">
                <input class="odc__input" id="odc-cmd" placeholder="${t.runJs}" aria-label="${t.runJs}" />
            </div>
            <div class="odc__overlay" id="odc-overlay" role="dialog" aria-modal="true" aria-labelledby="odc-ov-title">
                <div class="odc__ov-head">
                    <h2 class="odc__ov-title" id="odc-ov-title">${t.detail}</h2>
                    <button type="button" class="odc__btn odc__ov-close" id="odc-ov-close">${t.close}</button>
                </div>
                <div class="odc__ov-body" id="odc-ov-body"></div>
            </div>
        </div>
    `;
        document.body.appendChild(root);

        this.dom = {
            root,
            btn: root.querySelector('#odc-btn'),
            panel: root.querySelector('#odc-panel'),
            content: root.querySelector('#odc-content'),
            tabs: root.querySelectorAll('.odc__tab[data-tab]'),
            cmd: root.querySelector('#odc-cmd'),
            inputBox: root.querySelector('#odc-input-box'),
            overlay: root.querySelector('#odc-overlay'),
            ovTitle: root.querySelector('#odc-ov-title'),
            ovBody: root.querySelector('#odc-ov-body'),
            closeBtn: root.querySelector('#odc-close'),
            clearBtn: root.querySelector('#odc-clear'),
            ovCloseBtn: root.querySelector('#odc-ov-close'),
            search: root.querySelector('#odc-search'),
            subbar: root.querySelector('#odc-subbar'),
            focus: root.querySelector('#odc-focus'),
            expandBtn: root.querySelector('#odc-expand')
        };
        this.dom.expandBtn.appendChild(icon('expand'));
    }

    bindEvents() {
        this.dom.tabs.forEach((t: HTMLElement) => {
            t.onclick = () => this.switchTab(t.dataset.tab || 'console');
        });
        this.dom.closeBtn.onclick = () => this.toggle();
        // Borrar no pide confirmación: se borra al instante y se ofrece "Deshacer".
        // (En muchas webviews confirm() no se muestra y devuelve false, y el botón no haría nada.)
        this.dom.clearBtn.onclick = () => {
            const tab = this.store.state.activeTab;
            if (tab === 'console') {
                const saved = this.store.state.logs.slice();
                if (!saved.length) return;
                this.store.clearLogs();
                this.showUndo(this.t.consoleCleared, () => {
                    this.store.state.logs = saved.concat(this.store.state.logs);
                    this.repaint();
                });
            } else if (tab === 'network') {
                const saved = { ...this.store.state.reqs };
                if (!Object.keys(saved).length) return;
                this.store.clearRequests();
                this.showUndo(this.t.networkCleared, () => {
                    this.store.state.reqs = { ...saved, ...this.store.state.reqs };
                    this.repaint();
                });
            } else if (tab === 'mocks') {
                const saved = this.store.state.mocks.slice();
                if (!saved.length) return;
                this.store.clearMocks();
                this.showUndo(this.t.mocksCleared, () => {
                    saved.forEach(m => {
                        if (!this.store.state.mocks.some(x => x.id === m.id)) this.store.addMock(m);
                    });
                });
            }
        };

        this.dom.tabs = this.dom.root.querySelectorAll('.odc__tab[data-tab]');
        this.dom.ovCloseBtn.onclick = () => this.closeDetail();
        this.dom.overlay.addEventListener('keydown', (e: KeyboardEvent) => {
            if (e.key === 'Escape') {
                e.stopPropagation();
                this.closeDetail();
            }
        });
        this.dom.expandBtn.onclick = () => this.setExpanded(!this.expanded);

        this.dom.cmd.addEventListener('keypress', (e: KeyboardEvent) => {
            if (e.key === 'Enter') {
                const val = (e.target as HTMLInputElement).value;
                this.store.addLog({ type: 'log', args: [`> ${val}`], time: new Date() }, 9999);
                try {

                    const res = (window as any).eval(val);
                    console.log(res);
                } catch (err) {
                    console.error(err);
                }
                (e.target as HTMLInputElement).value = '';
            }
        });

        this.dom.search.addEventListener('input', (e: Event) => {
            const val = (e.target as HTMLInputElement).value;
            this.store.setSearchQuery(val);
        });

        [this.dom.closeBtn, this.dom.clearBtn].forEach((btn: HTMLElement) => {
            btn.addEventListener('keydown', (e: KeyboardEvent) => {
                if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    btn.click();
                }
            });
        });
    }

    toggle() {
        this.store.state.isOpen = !this.store.state.isOpen;
        this.dom.panel.classList.toggle('odc__panel--open', this.store.state.isOpen);
        // Con el panel abierto el botón flotante se esconde: tapaba filas y botones del panel.
        this.dom.root.classList.toggle('odc--open', this.store.state.isOpen);
        if (this.store.state.isOpen) this.render();
        else this.dom.btn?.focus?.();
    }

    setExpanded(on: boolean) {
        this.expanded = on;
        this.dom.panel.classList.toggle('odc__panel--expanded', on);
        const label = on ? this.t.shrink : this.t.expand;
        this.dom.expandBtn.setAttribute('aria-label', label);
        this.dom.expandBtn.title = label;
        this.dom.expandBtn.setAttribute('aria-pressed', String(on));
        this.dom.expandBtn.innerHTML = '';
        this.dom.expandBtn.appendChild(icon(on ? 'shrink' : 'expand'));
    }

    private detailOpener: HTMLElement | null = null;

    private openDetail(title: string) {
        this.detailOpener = document.activeElement as HTMLElement | null;
        this.dom.ovTitle.textContent = title;
        this.dom.ovBody.innerHTML = '';
        this.dom.ovBody.scrollTop = 0;
        this.dom.overlay.style.display = 'flex';
        setTimeout(() => this.dom.ovCloseBtn.focus(), 0);
    }

    /** Vuelve a dibujar la pestaña desde cero (tras deshacer un borrado). */
    repaint() {
        this.dom.content.innerHTML = '';
        delete this.dom.content.dataset.sig;
        this.renderedLogCount = 0;
        this.framesView?.reset();
        this.store.notify();
        this.render();
    }

    private undoTimer: ReturnType<typeof setTimeout> | null = null;

    /** Aviso breve abajo del panel con la acción "Deshacer". */
    showUndo(text: string, undo: () => void) {
        let toast = this.dom.toast as HTMLElement | undefined;
        if (!toast) {
            toast = el('div', 'odc__toast');
            toast.setAttribute('role', 'status');
            this.dom.panel.appendChild(toast);
            this.dom.toast = toast;
        }
        toast.innerHTML = '';
        toast.appendChild(el('span', 'odc__toast-text', text));
        const hide = () => {
            toast!.classList.remove('odc__toast--on');
            if (this.undoTimer) clearTimeout(this.undoTimer);
            this.undoTimer = null;
        };
        toast.appendChild(button(this.t.undo, 'odc__btn odc__btn--link', () => {
            hide();
            undo();
        }));
        toast.classList.add('odc__toast--on');
        if (this.undoTimer) clearTimeout(this.undoTimer);
        this.undoTimer = setTimeout(hide, 6000);
    }

    closeDetail() {
        this.dom.overlay.style.display = 'none';
        const back = this.detailOpener;
        this.detailOpener = null;
        if (back && back.isConnected) back.focus();
    }

    switchTab(tab: string) {
        this.store.state.activeTab = tab;
        this.dom.root.querySelectorAll('.odc__tab[data-tab]').forEach((t: HTMLElement) => {
            const active = t.dataset.tab === tab;
            t.classList.toggle('odc__tab--active', active);
            if (active) t.scrollIntoView?.({ block: 'nearest', inline: 'nearest' });
        });


        const showSearch = ['console', 'network'].includes(tab);
        if (this.dom.search) {
            this.dom.search.style.display = showSearch ? '' : 'none';
        }

        const showClear = ['console', 'network', 'mocks'].includes(tab);
        if (this.dom.clearBtn) {
            this.dom.clearBtn.style.display = showClear ? '' : 'none';
        }


        if (this.dom.inputBox) {
            this.dom.inputBox.style.display = tab === 'console' ? '' : 'none';
        }

        if (this.dom.content) {
            this.dom.content.innerHTML = '';
            delete this.dom.content.dataset.plugin;
            delete this.dom.content.dataset.sig;
        }
        if (tab !== 'mocks') this.mocksView.discard();
        this.framesView?.reset();
        this.render();
    }

    renderedLogCount: number = 0;
    renderedReqCount: number = 0;

    render() {
        if (!this.store.state.isOpen) return;

        const tab = this.store.state.activeTab;
        this.framesView?.renderBars();

        if (this.framesView && (tab === 'console' || tab === 'network' || tab === 'steps')) {
            this.framesView.render(tab);
        } else if (tab === 'console') {
            this.renderConsoleTab();
        } else if (tab === 'network') {
            const reqs = this.store.getFilteredRequests();
            this.dom.content.innerHTML = '';
            if (!reqs.length) this.dom.content.appendChild(this.emptyMessage(this.t.noTraffic));
            reqs.forEach(r => this.renderNetRow(r));
        } else if (tab === 'mocks') {
            this.mocksView.render(this.dom.content);
        } else if (tab === 'storage') {
            // Se dibuja al entrar y con "Actualizar": redibujarlo con cada log movería la lista.
            if (!this.dom.content.childElementCount) this.storageView.render(this.dom.content);
        } else if (tab === 'system') {
            this.dom.content.innerHTML = '';
            this.renderSystem();
        } else {
            // Un plugin se dibuja una sola vez al entrar a su pestaña y desde ahí maneja su propio contenido:
            // redibujarlo en cada actualización del panel le borraría el estado (scroll, foco, lo escrito).
            const plugin = this.plugins.find(p => p.metadata.tabId === tab);
            if (plugin && this.dom.content.dataset.plugin !== plugin.metadata.tabId) {
                this.dom.content.innerHTML = '';
                this.dom.content.dataset.plugin = plugin.metadata.tabId;
                plugin.render(this.dom.content);
            }
        }
    }

    renderConsoleTab() {
        const logs = this.store.getFilteredLogs();
        const searchQuery = this.store.state.searchQuery;

        const isNotConsoleContent = !this.dom.content.querySelector('.odc__row--log') && !this.dom.content.querySelector('.odc__row--info') && !this.dom.content.querySelector('.odc__row--warn') && !this.dom.content.querySelector('.odc__row--error') && this.dom.content.innerHTML !== '';

        const shouldFullRender = searchQuery || logs.length < this.renderedLogCount || this.dom.content.innerHTML === '' || isNotConsoleContent;

        if (shouldFullRender) {
            this.dom.content.innerHTML = '';
            this.renderedLogCount = 0;
            logs.forEach(l => this.renderLogRow(l));
            this.renderedLogCount = logs.length;
        } else {
            if (this.renderedLogCount > 0 && logs.length === this.renderedLogCount) {
                const lastLog = logs[logs.length - 1];
                if (lastLog.count && lastLog.count > 1) {
                    const lastRow = this.dom.content.lastElementChild;
                    if (lastRow) {
                        const badge = lastRow.querySelector('.odc__badge');
                        if (badge) badge.textContent = String(lastLog.count);
                        else {
                            this.dom.content.removeChild(lastRow);
                            this.renderLogRow(lastLog);
                        }
                    }
                }
            } else {
                for (let i = this.renderedLogCount; i < logs.length; i++) {
                    this.renderLogRow(logs[i]);
                }
                this.renderedLogCount = logs.length;
            }
        }

        try {
            this.dom.content.scrollTop = this.dom.content.scrollHeight;
        } catch (e) { }
    }



    renderLogRow(log: LogEntry) {
        this.dom.content.appendChild(this.buildLogRow(log));
    }

    /** Fila de un log; `chip` es la etiqueta del sitio de origen (solo con iframes). */
    buildLogRow(log: LogEntry, chip?: HTMLElement): HTMLElement {
        const row = document.createElement('div');
        row.className = `odc__row odc__row--${log.type} odc__row-anim`;
        const timeStr = log.time.toLocaleTimeString([], { hour12: false }).split(' ')[0];

        // Datos de la fila (repeticiones, hora, origen): en el teléfono van en su propia línea, arriba del mensaje.
        const meta = el('span', 'odc__meta');
        if (log.count && log.count > 1) meta.appendChild(el('span', 'odc__badge', String(log.count)));
        meta.appendChild(el('span', 'odc__time', timeStr));
        if (chip) meta.appendChild(chip);
        row.appendChild(meta);

        const body = el('span', 'odc__args');
        log.args.forEach(arg => body.appendChild(this.renderObject(arg)));
        row.appendChild(body);

        const copyBtn = iconButton('copy', this.t.copy, () => {
            copyWithFeedback(copyBtn, log.args.map(a => toCopyText(a)).join(' '), this.t.copied, this.t.copyFailed);
        }, 'odc__copy');
        row.appendChild(copyBtn);

        return row;
    }

    emptyMessage(text: string): HTMLElement {
        const div = document.createElement('div');
        div.className = 'odc__empty';
        div.textContent = text;
        return div;
    }

    /** `chip` es la etiqueta del sitio de origen (solo con iframes). */
    renderNetRow(req: NetworkRequest, chip?: HTMLElement) {
        const row = el('div', chip ? 'odc__net odc__net--src odc__row-anim' : 'odc__net odc__row-anim');
        row.setAttribute('role', 'button');
        row.tabIndex = 0;
        const pending = req.status === '...' || req.status === undefined;
        const stClass = pending ? 'odc__status odc__status--wait'
            : (Number(req.status) >= 200 && Number(req.status) < 400) ? 'odc__status odc__status--ok' : 'odc__status odc__status--err';

        if (chip) {
            chip.classList.add('odc__net-src');
            row.appendChild(chip);
        }
        row.appendChild(el('span', 'odc__method', req.method));
        row.appendChild(el('span', stClass, String(req.status)));
        const url = el('span', 'odc__url', req.url);
        url.title = req.fullUrl || req.url;
        row.appendChild(url);
        row.appendChild(el('span', 'odc__dur', req.duration > 0 ? `${req.duration} ms` : '…'));
        row.setAttribute('aria-label', `${req.method} ${req.url} ${req.status}`);
        row.onclick = () => this.showDetail(req);
        row.onkeydown = (e: KeyboardEvent) => {
            if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                this.showDetail(req);
            }
        };
        this.dom.content.appendChild(row);
    }

    /** Arma el comando cURL de una petición (para repetirla en una terminal). */
    curlOf(req: NetworkRequest): string {
        const q = (v: string) => "'" + v.replace(/'/g, "'\\''") + "'";
        const parts = ['curl', q(req.fullUrl || req.url)];
        if (req.method && req.method.toUpperCase() !== 'GET') parts.push('-X', req.method.toUpperCase());
        Object.entries(req.reqHeaders || {}).forEach(([k, v]) => parts.push('-H', q(`${k}: ${v}`)));
        if (req.reqBody !== null && req.reqBody !== undefined && req.reqBody !== '') {
            parts.push('--data-raw', q(toCopyText(req.reqBody)));
        }
        return parts.join(' ');
    }

    showDetail(data: any) {
        const t = this.t;
        this.openDetail(data.url ? data.method + ' ' + data.url : t.detail);
        const body = this.dom.ovBody as HTMLElement;

        const section = (label: string, copyValue?: string) => {
            const sec = el('section', 'odc__detail-sec');
            const head = el('div', 'odc__detail-head');
            head.appendChild(el('h3', 'odc__section odc__section--flat', label));
            if (copyValue !== undefined) {
                const b = button(t.copy, 'odc__btn odc__btn--sm');
                b.setAttribute('aria-label', `${t.copy}: ${label}`);
                b.onclick = () => copyWithFeedback(b, copyValue, t.copied, t.copyFailed);
                head.appendChild(b);
            }
            sec.appendChild(head);
            body.appendChild(sec);
            return sec;
        };
        const isEmpty = (v: any) => v === null || v === undefined || v === '' || (typeof v === 'object' && !(v instanceof RemoteText) && !Object.keys(v).length);
        const emptyNote = () => el('p', 'odc__empty-help', t.empty);
        const pairs = (sec: HTMLElement, obj: Record<string, unknown>) => {
            const dl = el('dl', 'odc__kvlist');
            Object.keys(obj).forEach(k => {
                const item = el('div', 'odc__kv');
                item.appendChild(el('dt', 'odc__k', k));
                item.appendChild(el('dd', 'odc__v', String(obj[k])));
                dl.appendChild(item);
            });
            sec.appendChild(dl);
        };
        const pairsSection = (label: string, obj: Record<string, unknown> | undefined) => {
            const sec = section(label);
            if (isEmpty(obj)) sec.appendChild(emptyNote());
            else pairs(sec, obj!);
        };
        const valueSection = (label: string, value: unknown) => {
            if (isEmpty(value)) {
                section(label).appendChild(emptyNote());
                return;
            }
            const sec = section(label, toCopyText(value));
            const view = this.renderObject(value);
            // En el detalle el primer nivel se ve abierto: es lo que se vino a mirar.
            if (view instanceof HTMLDetailsElement) {
                view.open = true;
                view.dispatchEvent(new Event('toggle'));
            }
            const box = el('div', 'odc__detail-value');
            box.appendChild(view);
            sec.appendChild(box);
        };

        if (data.type === 'fetch' || data.type === 'xhr') {
            const general: Record<string, string> = {};
            general[t.url] = data.fullUrl || data.url;
            const source = this.framesView?.sourceDescription(data.visitId);
            if (source) general[t.source] = source;
            general[t.method] = String(data.method).toUpperCase();
            general[t.status] = String(data.status);
            general[t.time] = data.duration > 0 ? `${data.duration} ms` : '…';
            general[t.type] = String(data.type).toUpperCase();
            if (data.resHeaders && data.resHeaders['x-mocked-by']) general[t.mocked] = '✓';
            pairsSection(t.secGeneral, general);

            const actions = el('div', 'odc__detail-actions');
            const copyUrl = button(t.copyUrl, 'odc__btn');
            copyUrl.onclick = () => copyWithFeedback(copyUrl, data.fullUrl || data.url, t.copied, t.copyFailed);
            const copyCurl = button(t.copyCurl, 'odc__btn');
            copyCurl.onclick = () => copyWithFeedback(copyCurl, this.curlOf(data), t.copied, t.copyFailed);
            actions.appendChild(copyUrl);
            actions.appendChild(copyCurl);
            actions.appendChild(button(t.mockThis, 'odc__btn', () => this.mockFromRequest(data)));
            body.insertBefore(actions, body.firstChild);

            pairsSection(t.secReqHeaders, data.reqHeaders);
            pairsSection(t.secParams, data.params);
            valueSection(t.secReqBody, data.reqBody);
            pairsSection(t.secResHeaders, data.resHeaders);
            valueSection(t.secResBody, data.resBody);
        }
    }

    /** Abre el formulario de mocks con los datos de una petición ya hecha. */
    mockFromRequest(req: NetworkRequest) {
        const status = Number(req.status);
        this.closeDetail();
        this.switchTab('mocks');
        this.mocksView.openForm({
            method: (req.method || '*').toUpperCase(),
            urlPattern: req.url,
            status: status >= 200 && status <= 599 ? status : 200,
            responseBody: NO_BODY_STATUS.includes(status) || req.resBody === null || req.resBody === undefined ? '' : toCopyText(req.resBody),
            delay: 0
        });
    }

    /** Detalle de un valor guardado (Almacenamiento): completo, con copiar y eliminar. */
    showValue(key: string, value: string, onDelete: () => void) {
        const t = this.t;
        this.openDetail(key);
        const body = this.dom.ovBody as HTMLElement;
        const actions = el('div', 'odc__detail-actions');
        const copy = button(t.copy, 'odc__btn');
        copy.onclick = () => copyWithFeedback(copy, value, t.copied, t.copyFailed);
        actions.appendChild(copy);
        actions.appendChild(el('span', 'odc__grow'));
        actions.appendChild(button(t.deleteNamed(key), 'odc__btn odc__btn--danger-text', () => {
            onDelete();
            this.closeDetail();
        }));
        body.appendChild(actions);
        let parsed: unknown = value;
        try { parsed = JSON.parse(value); } catch { /* texto plano */ }
        const box = el('div', 'odc__detail-value');
        const view = this.renderObject(parsed);
        if (view instanceof HTMLDetailsElement) {
            view.open = true;
            view.dispatchEvent(new Event('toggle'));
        }
        if (view.classList.contains('od-str-truncated')) view.className = 'od-str od-str-expanded';
        box.appendChild(view);
        body.appendChild(box);
    }

    renderSystem() {
        const t = this.t;
        const mem = (performance as any)?.memory
            ? Math.round((performance as any).memory.usedJSHeapSize / 1024 / 1024) + ' MB'
            : t.notAvailable;
        const content = this.dom.content as HTMLElement;
        content.innerHTML = '';
        const grid = el('dl', 'odc__cards odc__cards--sys');
        const card = (label: string, value: string) => {
            const c = el('div', 'odc__card');
            c.appendChild(el('dt', 'odc__card-label', label));
            c.appendChild(el('dd', 'odc__card-value', value));
            grid.appendChild(c);
        };
        card(t.sysFps, String(this.store.state.fps));
        card(t.sysMemory, mem);
        card(t.sysViewport, `${window.innerWidth} × ${window.innerHeight}`);
        content.appendChild(grid);
        const ua = el('div', 'odc__ua');
        ua.appendChild(el('div', 'odc__card-label', t.sysUserAgent));
        ua.appendChild(el('div', 'odc__ua-text', navigator.userAgent));
        content.appendChild(ua);
    }

    renderObject(obj: any): HTMLElement {
        if (obj === null) return this._sp('null', 'od-null');
        if (obj === undefined) return this._sp('undefined', 'od-null');
        if (typeof obj === 'number') return this._sp(String(obj), 'od-num');
        if (typeof obj === 'boolean') return this._sp(String(obj), 'od-bool'); // New class od-bool
        if (typeof obj === 'string') {
            const s = this._sp(`"${obj}"`, 'od-str od-str-truncated');
            s.onclick = () => {
                if (s.classList.contains('od-str-truncated')) {
                    s.classList.remove('od-str-truncated');
                    s.classList.add('od-str-expanded');
                } else {
                    s.classList.remove('od-str-expanded');
                    s.classList.add('od-str-truncated');
                }
            };
            return s;
        }


        if (typeof obj === 'function') return this._sp(`f ${obj.name || '()'}`, 'od-key');
        if (obj instanceof RemoteText) return this._sp(obj.text, 'od-key');


        if (obj instanceof Error) {
            const det = document.createElement('details');
            det.style.display = 'inline-block';
            det.style.verticalAlign = 'top';

            const sum = document.createElement('summary');
            sum.style.color = '#ef4444';
            sum.textContent = `${obj.name}: ${obj.message}`;
            det.appendChild(sum);

            const stack = document.createElement('div');
            stack.style.whiteSpace = 'pre-wrap';
            stack.style.fontSize = '10px';
            stack.style.color = '#fca5a5';
            stack.style.marginTop = '4px';
            stack.style.paddingLeft = '10px';
            stack.textContent = obj.stack || '(No stack trace)';

            det.appendChild(stack);
            return det;
        }

        const isArr = Array.isArray(obj);
        let label = '';
        let keys: string[] = [];
        try {
            keys = Object.keys(obj);
            label = isArr ? `Array(${obj.length})` : `Object {${keys.length}}`;
        } catch {
            label = 'Object (Error)';
        }

        const det = document.createElement('details');
        const sum = document.createElement('summary');
        sum.textContent = label;
        det.appendChild(sum);

        let loaded = false;
        det.ontoggle = () => {
            if (det.open && !loaded) {
                loaded = true;
                const wrap = document.createElement('div');
                wrap.style.paddingLeft = '12px';
                wrap.style.borderLeft = '1px solid rgba(255,255,255,0.1)';

                const renderChunk = (start: number, count: number) => {
                    const limit = Math.min(start + count, keys.length);
                    for (let i = start; i < limit; i++) {
                        const k = keys[i];
                        const line = document.createElement('div');
                        line.style.display = 'flex';
                        const key = document.createElement('span');
                        key.textContent = k + ': ';
                        key.className = 'od-key';
                        line.appendChild(key);
                        try {
                            line.appendChild(this.renderObject(obj[k]));
                        } catch {
                            line.appendChild(this._sp('[Error]', 'od-null'));
                        }
                        wrap.appendChild(line);
                    }

                    if (limit < keys.length) {
                        const moreBtn = document.createElement('div');
                        moreBtn.textContent = this.t.showMore(Math.min(50, keys.length - limit));
                        moreBtn.style.cursor = 'pointer';
                        moreBtn.style.color = '#60a5fa';
                        moreBtn.style.padding = '4px 0';
                        moreBtn.style.fontSize = '10px';
                        moreBtn.onclick = () => {
                            moreBtn.remove();
                            renderChunk(limit, 50);
                        };
                        wrap.appendChild(moreBtn);
                    }
                };


                renderChunk(0, 50);
                det.appendChild(wrap);
            }
        };
        return det;
    }

    applyTheme() {
        if (!this.config.theme) return;
        const root = document.documentElement;
        if (this.config.theme.primary) root.style.setProperty('--odc-primary', this.config.theme.primary);
        if (this.config.theme.background) root.style.setProperty('--odc-bg', this.config.theme.background);
        if (this.config.theme.text) root.style.setProperty('--odc-text', this.config.theme.text);
    }

    applyTrigger() {
        const btn = this.dom.btn;
        if (!btn) return;

        const trigger = this.config.trigger || {};

        if (trigger.text) {
            btn.textContent = trigger.text;
            btn.style.width = 'auto';
            btn.style.padding = '8px 12px';
            btn.style.borderRadius = '8px';
        } else {
            btn.innerHTML = '<div class="odc__dot"></div>';
            btn.style.width = '48px';
            btn.style.padding = '0';
            btn.style.borderRadius = '14px';
        }

        if (trigger.color) {
            btn.style.setProperty('--odc-trigger-bg', trigger.color);
        }
    }
    _sp(txt: string, cls: string) {
        const s = document.createElement('span');
        s.className = cls;
        s.textContent = txt;
        return s;
    }
}
