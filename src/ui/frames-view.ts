import type { Renderer } from './renderer';
import { SHELL_KEY } from '../store';
import { formatDuration } from '../i18n';
import { LevelFilter, LogEntry, Visit, VisitStats } from '../types';

type StepState = 'ok' | 'warn' | 'err' | 'live';

/** Filas ya pintadas de una lista de logs, para agregar solo las nuevas. */
interface RowsState {
    logs: LogEntry[];
    counts: number[];
    rows: HTMLElement[];
    separators: Set<string>;
    empty: HTMLElement | null;
}

interface GroupEls {
    key: string;
    root: HTMLElement;
    header: HTMLButtonElement;
    body: HTMLElement;
    list: HTMLElement;
    footer: HTMLElement;
    rows: RowsState;
    footerSig: string;
}

function newRows(): RowsState {
    return { logs: [], counts: [], rows: [], separators: new Set(), empty: null };
}

function el<K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', text = ''): HTMLElementTagNameMap[K] {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text) e.textContent = text;
    return e;
}

/**
 * Rehace un bloque solo si cambió lo que muestra, y devuelve el foco del teclado
 * al mismo control (los controles llevan `data-odc-key`).
 */
function rebuild(container: HTMLElement, sig: string, build: () => void) {
    if (container.dataset.sig === sig) return;
    const active = document.activeElement as HTMLElement | null;
    const key = active && container.contains(active) ? active.dataset.odcKey : undefined;
    container.innerHTML = '';
    build();
    container.dataset.sig = sig;
    if (key) {
        const again = container.querySelector<HTMLElement>(`[data-odc-key="${key}"]`);
        again?.focus();
    }
}

function timeOf(ms: number): string {
    return new Date(ms).toLocaleTimeString([], { hour12: false }).split(' ')[0];
}

/**
 * Todo lo que el panel muestra cuando recibe datos de sitios dentro de iframes:
 * etiqueta de origen, vista "Por paso", barra del paso enfocado y pestaña "Pasos".
 */
export class FramesView {
    private listRows: RowsState = newRows();
    private groups: GroupEls[] = [];
    private mode = '';

    constructor(private r: Renderer) { }

    private get store() {
        return this.r.store;
    }

    private get t() {
        return this.r.t;
    }

    /** Olvida lo pintado (al cambiar de pestaña se vacía el contenido). */
    reset() {
        [this.r.dom.content, this.r.dom.subbar, this.r.dom.focus].forEach((e: HTMLElement | undefined) => {
            if (e) delete e.dataset.sig;
        });
        this.listRows = newRows();
        this.groups = [];
        this.mode = '';
    }

    // ---- Etiquetas ----

    private siteIndex(frameKey: string): number {
        return this.store.getSites().findIndex(s => s.key === frameKey);
    }

    labelOf(visitId: string | undefined): string {
        return this.store.getVisit(visitId)?.label ?? this.t.shell;
    }

    /** "Tarjeta de débito (2ª vez)" si el sitio se cargó más de una vez. */
    fullLabel(v: Visit): string {
        return this.visitCount(v.frameKey) > 1 ? `${v.label} · ${this.t.visitN(v.seq)}` : v.label;
    }

    private visitCount(frameKey: string): number {
        return this.store.state.visits.filter(v => v.frameKey === frameKey).length;
    }

    chip(visitId: string | undefined): HTMLElement {
        const visit = this.store.getVisit(visitId);
        const idx = visit ? this.siteIndex(visit.frameKey) : 0;
        const c = el('span', `odc__src odc__src--${visit ? ((idx - 1) % 6 + 6) % 6 + 1 : 0}`, visit ? visit.label : this.t.shell);
        if (visit) c.title = visit.url;
        return c;
    }

    sourceDescription(visitId: string | undefined): string {
        if (!this.store.hasVisits()) return '';
        const v = this.store.getVisit(visitId);
        return v ? `${this.fullLabel(v)} (${v.url})` : this.t.shell;
    }

    private stateOf(s: VisitStats, live: boolean): StepState {
        if (s.errors || s.failedRequests) return 'err';
        if (s.warns) return 'warn';
        return live ? 'live' : 'ok';
    }

    private summary(s: VisitStats, state: StepState): string {
        const t = this.t;
        const parts = [t.statsLogs(s.logs)];
        if (s.warns) parts.push(t.statsWarns(s.warns));
        if (s.errors) parts.push(t.statsErrors(s.errors));
        if (s.requests) parts.push(t.statsReqs(s.requests));
        if (s.failedRequests) parts.push(t.statsFailed(s.failedRequests));
        if (state === 'ok' || state === 'live') parts.push(t.allGood);
        const icon = state === 'err' ? '✖' : state === 'warn' ? '⚠' : '✓';
        return `${icon} ${parts.join(' · ')}`;
    }

    private range(v: Visit): string {
        return v.endedAt ? `${timeOf(v.startedAt)}–${timeOf(v.endedAt)}` : `${timeOf(v.startedAt)} →`;
    }

    private focusedVisitId(): string | null {
        const f = this.store.state.sourceFilter;
        return f.startsWith('visit:') ? f.slice(6) : null;
    }

    // ---- Barras ----

    renderBars() {
        const tab = this.store.state.activeTab;
        const onData = tab === 'console' || tab === 'network';
        const focused = onData ? this.focusedVisitId() : null;

        const st = this.store.state;
        const sub: HTMLElement = this.r.dom.subbar;
        sub.hidden = !onData;
        if (onData) {
            const sites = this.store.getSites().map(s => s.key + '=' + s.label).join('|');
            rebuild(sub, [tab, st.sourceFilter, st.consoleView, sites].join('#'), () => this.renderSubbar(sub, tab, !!focused));
        }

        const focus: HTMLElement = this.r.dom.focus;
        const visit = focused && focused !== SHELL_KEY ? this.store.getVisit(focused) : undefined;
        focus.hidden = !focused;
        if (focused) {
            const stats = this.store.visitStats(visit?.id);
            const sig = [tab, focused, st.levelFilter, stats.logs, stats.warns, stats.errors, visit?.endedAt,
                this.store.state.visits.length].join('#');
            rebuild(focus, sig, () => this.renderFocus(focus, tab, focused, visit));
        }
    }

    private renderSubbar(sub: HTMLElement, tab: string, focused: boolean) {
        const t = this.t;

        const label = el('label', 'odc__field');
        label.appendChild(el('span', '', t.source));
        const sel = el('select', 'odc__select');
        sel.dataset.odcKey = 'source';
        const sites = this.store.getSites();
        const add = (value: string, text: string) => {
            const o = el('option', '', text);
            o.value = value;
            sel.appendChild(o);
        };
        add('', t.allSources(sites.length));
        sites.forEach(s => add(`site:${s.key}`, s.key === SHELL_KEY ? t.shell : s.label));
        const current = this.store.state.sourceFilter;
        if (focused) {
            const v = this.store.getVisit(current.slice(6));
            add(current, v ? this.fullLabel(v) : t.shell);
        }
        sel.value = current;
        sel.onchange = () => this.store.setSourceFilter(sel.value);
        label.appendChild(sel);
        sub.appendChild(label);

        if (tab === 'console' && !focused) {
            const group = el('div', 'odc__seg');
            group.setAttribute('role', 'group');
            group.setAttribute('aria-label', t.viewAs);
            ([['list', t.viewList], ['steps', t.viewSteps]] as const).forEach(([view, text]) => {
                const b = el('button', 'odc__seg-btn', text);
                b.type = 'button';
                b.dataset.odcKey = `view-${view}`;
                const on = this.store.state.consoleView === view;
                b.setAttribute('aria-pressed', String(on));
                b.onclick = () => {
                    if (this.store.state.consoleView === view) return;
                    this.r.dom.content.innerHTML = '';
                    this.reset();
                    this.store.setConsoleView(view);
                };
                group.appendChild(b);
            });
            sub.appendChild(group);
        }
    }

    private renderFocus(bar: HTMLElement, tab: string, focusedId: string, visit: Visit | undefined) {
        const t = this.t;

        const back = el('button', 'odc__icon-btn', '←');
        back.type = 'button';
        back.dataset.odcKey = 'back';
        back.setAttribute('aria-label', t.backToAll);
        back.title = t.backToAll;
        back.onclick = () => this.unfocus();
        bar.appendChild(back);

        const info = el('div', 'odc__focus-info');
        info.appendChild(this.chip(visit?.id));
        if (visit) {
            if (this.visitCount(visit.frameKey) > 1) info.appendChild(el('span', 'odc__muted', t.visitN(visit.seq)));
            const end = visit.endedAt ?? Date.now();
            info.appendChild(el('span', 'odc__muted', `${visit.url} · ${this.range(visit)} · ${formatDuration(end - visit.startedAt, t)}`));
        }
        bar.appendChild(info);

        if (tab === 'console') {
            const stats = this.store.visitStats(visit?.id);
            const levels = el('div', 'odc__levels');
            levels.setAttribute('role', 'group');
            levels.setAttribute('aria-label', t.levelAll);
            const opts: [LevelFilter, string][] = [
                ['all', `${t.levelAll} ${stats.logs}`],
                ['log', t.levelLog],
                ['warn', `⚠ ${t.levelWarn} ${stats.warns}`],
                ['error', `✖ ${t.levelError} ${stats.errors}`]
            ];
            opts.forEach(([level, text]) => {
                const b = el('button', `odc__pill odc__pill--${level}`, text);
                b.type = 'button';
                b.dataset.odcKey = `level-${level}`;
                b.setAttribute('aria-pressed', String(this.store.state.levelFilter === level));
                b.onclick = () => this.store.setLevelFilter(level);
                levels.appendChild(b);
            });
            bar.appendChild(levels);
        }

        if (visit) {
            const visits = this.store.state.visits;
            const idx = visits.findIndex(v => v.id === focusedId);
            const nav = el('div', 'odc__step-nav');
            const mk = (text: string, aria: string, target: Visit | undefined) => {
                const b = el('button', 'odc__nav-btn', text);
                b.type = 'button';
                b.dataset.odcKey = `nav-${text}`;
                b.setAttribute('aria-label', target ? `${aria}: ${this.fullLabel(target)}` : aria);
                b.title = target ? this.fullLabel(target) : aria;
                b.disabled = !target;
                if (target) b.onclick = () => this.focus(target.id);
                return b;
            };
            nav.appendChild(mk('‹', t.prevStep, visits[idx - 1]));
            nav.appendChild(mk('›', t.nextStep, visits[idx + 1]));
            bar.appendChild(nav);
        }
    }

    focus(visitId: string, tab?: 'console' | 'network') {
        this.r.dom.content.innerHTML = '';
        this.reset();
        this.store.state.levelFilter = 'all';
        this.store.state.sourceFilter = `visit:${visitId}`;
        if (tab && tab !== this.store.state.activeTab) {
            this.r.switchTab(tab);
        } else {
            this.store.notify();
        }
    }

    private unfocus() {
        this.r.dom.content.innerHTML = '';
        this.reset();
        this.store.setSourceFilter('');
    }

    // ---- Contenido ----

    render(tab: string) {
        if (tab === 'steps') {
            this.renderSteps();
            return;
        }
        if (tab === 'network') {
            this.renderNetwork();
            return;
        }
        const grouped = this.store.state.consoleView === 'steps' && !this.focusedVisitId();
        const mode = grouped ? 'steps' : 'list';
        if (mode !== this.mode) {
            this.r.dom.content.innerHTML = '';
            this.reset();
            this.mode = mode;
        }
        if (grouped) this.renderGroups();
        else this.renderList();
    }

    private renderNetwork() {
        const content: HTMLElement = this.r.dom.content;
        content.innerHTML = '';
        const reqs = this.store.getFilteredRequests();
        if (!reqs.length) content.appendChild(this.r.emptyMessage(this.t.noTraffic));
        reqs.forEach(req => this.r.renderNetRow(req, this.chip(req.visitId)));
    }

    private renderList() {
        const content: HTMLElement = this.r.dom.content;
        const atBottom = content.scrollTop + content.clientHeight >= content.scrollHeight - 24;
        const focused = !!this.focusedVisitId();
        this.syncRows(content, this.store.getFilteredLogs(), this.listRows, !focused, !focused);
        if (atBottom) {
            try {
                content.scrollTop = content.scrollHeight;
            } catch { /* jsdom */ }
        }
    }

    /**
     * Pinta solo lo nuevo de una lista de logs. Si la lista cambió de otra forma
     * (filtro, se recortó por el máximo), la vuelve a pintar entera.
     */
    private syncRows(container: HTMLElement, logs: LogEntry[], st: RowsState, withChips: boolean, withSeparators: boolean, emptyText = this.t.noLogs) {
        const n = st.logs.length;
        const sameStart = n === 0 ? container.childElementCount === 0 || !!st.empty
            : logs.length >= n && logs[0] === st.logs[0] && logs[n - 1] === st.logs[n - 1];
        if (!sameStart) {
            container.innerHTML = '';
            Object.assign(st, newRows());
        }

        if (!logs.length) {
            if (!st.empty) {
                container.innerHTML = '';
                Object.assign(st, newRows());
                st.empty = this.r.emptyMessage(emptyText);
                container.appendChild(st.empty);
            }
            return;
        }
        if (st.empty) {
            st.empty.remove();
            st.empty = null;
        }

        const last = st.logs.length - 1;
        if (last >= 0 && st.counts[last] !== (st.logs[last].count || 1)) {
            const fresh = this.r.buildLogRow(st.logs[last], withChips ? this.chip(st.logs[last].visitId) : undefined);
            st.rows[last].replaceWith(fresh);
            st.rows[last] = fresh;
            st.counts[last] = st.logs[last].count || 1;
        }

        for (let i = st.logs.length; i < logs.length; i++) {
            const log = logs[i];
            if (withSeparators && log.visitId && !st.separators.has(log.visitId)) {
                const v = this.store.getVisit(log.visitId);
                if (v) {
                    st.separators.add(log.visitId);
                    const sep = el('div', 'odc__sep');
                    sep.appendChild(el('span', '', `${this.t.entered}: ${this.fullLabel(v)} · ${v.url}`));
                    container.appendChild(sep);
                }
            }
            const row = this.r.buildLogRow(log, withChips ? this.chip(log.visitId) : undefined);
            container.appendChild(row);
            st.logs.push(log);
            st.counts.push(log.count || 1);
            st.rows.push(row);
        }
    }

    private renderGroups() {
        const content: HTMLElement = this.r.dom.content;
        const scroll = content.scrollTop;
        const keys = [SHELL_KEY, ...this.store.state.visits.map(v => v.id)];
        const same = this.groups.length === keys.length && this.groups.every((g, i) => g.key === keys[i]);
        if (!same) {
            content.innerHTML = '';
            this.groups = keys.map(k => this.buildGroup(k));
            this.groups.forEach(g => content.appendChild(g.root));
        }
        const logs = this.store.getFilteredLogs();
        this.groups.forEach(g => this.updateGroup(g, logs));
        try {
            content.scrollTop = scroll;
        } catch { /* jsdom */ }
    }

    private buildGroup(key: string): GroupEls {
        const root = el('section', 'odc__group');
        const header = el('button', 'odc__group-head');
        header.type = 'button';
        const body = el('div', 'odc__group-body');
        const list = el('div');
        const footer = el('div', 'odc__group-foot');
        body.appendChild(list);
        body.appendChild(footer);
        root.appendChild(header);
        root.appendChild(body);
        const g: GroupEls = { key, root, header, body, list, footer, rows: newRows(), footerSig: '' };
        header.onclick = () => this.store.setVisitExpanded(key, !this.isOpen(g));
        return g;
    }

    private visitIdOfKey(key: string): string | undefined {
        return key === SHELL_KEY ? undefined : key;
    }

    private isOpen(g: GroupEls): boolean {
        const saved = this.store.state.expandedVisits[g.key];
        if (saved !== undefined) return saved;
        const stats = this.store.visitStats(this.visitIdOfKey(g.key));
        return stats.errors > 0 || stats.failedRequests > 0;
    }

    private updateGroup(g: GroupEls, allLogs: LogEntry[]) {
        const t = this.t;
        const visitId = this.visitIdOfKey(g.key);
        const visit = this.store.getVisit(visitId);
        const stats = this.store.visitStats(visitId);
        const live = !visit || visit.endedAt === undefined;
        const state = this.stateOf(stats, live);
        const open = this.isOpen(g);

        g.root.className = `odc__group odc__group--${state}`;
        g.header.setAttribute('aria-expanded', String(open));
        g.header.innerHTML = '';
        g.header.appendChild(el('span', 'odc__chev', open ? '▾' : '▸'));
        g.header.appendChild(this.chip(visitId));
        if (visit && this.visitCount(visit.frameKey) > 1) g.header.appendChild(el('span', 'odc__muted', t.visitN(visit.seq)));
        if (visit) g.header.appendChild(el('span', 'odc__muted odc__group-url', visit.url));
        g.header.appendChild(el('span', 'odc__spacer'));
        g.header.appendChild(el('span', `odc__sum odc__sum--${state}`, this.summary(stats, state)));
        g.header.appendChild(el('span', 'odc__muted odc__group-time', visit ? this.range(visit) : ''));

        g.body.hidden = !open;
        if (!open) return;

        const logs = allLogs.filter(l => (l.visitId || undefined) === visitId);
        this.syncRows(g.list, logs, g.rows, false, false, t.noStepLogs);

        const footerSig = `${stats.requests}`;
        if (g.footerSig === footerSig) return;
        g.footerSig = footerSig;
        g.footer.innerHTML = '';
        if (visit) {
            const all = el('button', 'odc__link', t.seeStep);
            all.type = 'button';
            all.onclick = () => this.focus(visit.id, 'console');
            g.footer.appendChild(all);
        }
        if (stats.requests) {
            const net = el('button', 'odc__link', t.seeRequests(stats.requests));
            net.type = 'button';
            net.onclick = () => this.focus(visitId ?? SHELL_KEY, 'network');
            g.footer.appendChild(net);
        }
    }

    // ---- Pestaña Pasos ----

    private renderSteps() {
        const content: HTMLElement = this.r.dom.content;
        const visits = this.store.state.visits;
        const sig = visits.map(v => {
            const s = this.store.visitStats(v.id);
            return [v.id, v.endedAt, s.logs, s.warns, s.errors, s.requests, s.failedRequests].join(',');
        }).join('|');
        rebuild(content, 'steps:' + sig, () => this.buildSteps(content));
    }

    private buildSteps(content: HTMLElement) {
        const t = this.t;
        const visits = this.store.state.visits;

        if (!visits.length) {
            const empty = el('div', 'odc__empty');
            empty.appendChild(el('strong', '', t.noSteps));
            empty.appendChild(el('p', '', t.noStepsHelp));
            content.appendChild(empty);
            return;
        }

        const now = Date.now();
        const rows = visits.map(v => {
            const stats = this.store.visitStats(v.id);
            return { v, stats, state: this.stateOf(stats, v.endedAt === undefined) };
        });
        const first = visits[0].startedAt;
        const lastEnd = Math.max(...visits.map(v => v.endedAt ?? now));
        const errors = rows.reduce((a, r) => a + r.stats.errors, 0);
        const failed = rows.reduce((a, r) => a + r.stats.failedRequests, 0);
        const reqs = rows.reduce((a, r) => a + r.stats.requests, 0);
        const worst = rows.filter(r => r.stats.errors).sort((a, b) => b.stats.errors - a.stats.errors)[0];

        const cards = el('div', 'odc__cards');
        const card = (label: string, value: string, extra = '', bad = false) => {
            const c = el('div', 'odc__card');
            c.appendChild(el('div', 'odc__card-label', label));
            const val = el('div', bad ? 'odc__card-value odc__card-value--bad' : 'odc__card-value', value);
            if (extra) val.appendChild(el('span', 'odc__card-extra', ` ${extra}`));
            c.appendChild(val);
            cards.appendChild(c);
        };
        card(t.stepsRecorded, String(visits.length));
        card(t.totalTime, formatDuration(lastEnd - first, t));
        card(t.errors, errors ? `✖ ${errors}` : '0', worst ? t.inLabel(this.fullLabel(worst.v)) : '', errors > 0);
        card(t.failedRequests, String(failed), t.ofN(reqs), failed > 0);
        content.appendChild(cards);

        const table = el('table', 'odc__steps');
        const head = el('thead');
        const hr = el('tr');
        ['#', t.colStep, t.colSite, t.colTime, t.colDuration, t.colLogs, t.colNet, t.colStatus, t.actions].forEach(h => hr.appendChild(el('th', '', h)));
        head.appendChild(hr);
        table.appendChild(head);
        const body = el('tbody');
        rows.forEach(({ v, stats, state }, i) => {
            const tr = el('tr', `odc__step odc__step--${state}`);
            const td = (child: HTMLElement | string, cls = '', label = '') => {
                const c = el('td', cls);
                if (label) c.dataset.label = label;
                if (typeof child === 'string') c.textContent = child;
                else c.appendChild(child);
                tr.appendChild(c);
                return c;
            };
            td(String(i + 1), 'odc__muted odc__step-num');
            const name = el('span', 'odc__step-name');
            name.appendChild(this.chip(v.id));
            if (this.visitCount(v.frameKey) > 1) name.appendChild(el('span', 'odc__muted', t.visitN(v.seq)));
            td(name, 'odc__step-namecell');
            td(v.url, 'odc__muted odc__step-url', t.colSite);
            td(this.range(v), 'odc__step-time', t.colTime);
            td(formatDuration((v.endedAt ?? now) - v.startedAt, t), 'odc__num', t.colDuration);
            td(String(stats.logs), 'odc__num', t.colLogs);
            td(stats.failedRequests ? `${stats.failedRequests} ${t.ofN(stats.requests)}` : String(stats.requests),
                stats.failedRequests ? 'odc__num odc__bad' : 'odc__num', t.colNet);
            const badgeText = state === 'err'
                ? `✖ ${stats.errors ? t.statusErr(stats.errors) : t.statsFailed(stats.failedRequests)}`
                : state === 'warn' ? `⚠ ${t.statusWarn(stats.warns)}` : state === 'live' ? `● ${t.statusLive}` : `✓ ${t.statusOk}`;
            td(el('span', `odc__badge-st odc__badge-st--${state}`, badgeText), 'odc__step-state');
            const actions = el('span', 'odc__step-actions');
            ([['console', t.tabConsole], ['network', t.tabNetwork]] as const).forEach(([tab, text]) => {
                const b = el('button', 'odc__btn', text);
                b.type = 'button';
                b.dataset.odcKey = `${v.id}-${tab}`;
                b.setAttribute('aria-label', `${text}: ${this.fullLabel(v)}`);
                b.onclick = (e) => {
                    e.stopPropagation();
                    this.focus(v.id, tab);
                };
                actions.appendChild(b);
            });
            td(actions, 'odc__step-actions-cell');
            tr.onclick = () => this.focus(v.id, 'console');
            body.appendChild(tr);
        });
        table.appendChild(body);
        content.appendChild(table);
    }
}
