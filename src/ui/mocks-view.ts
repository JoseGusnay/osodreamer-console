import type { Renderer } from './renderer';
import { MockRule } from '../types';
import { button, el, iconButton } from './dom';

const METHODS = ['*', 'GET', 'POST', 'PUT', 'PATCH', 'DELETE'];
/** Códigos cuya respuesta no puede llevar cuerpo (el navegador lo rechaza). */
export const NO_BODY_STATUS = [204, 205, 304];

interface Draft {
    id: string | null;
    method: string;
    urlPattern: string;
    status: string;
    responseBody: string;
    delay: string;
}

type Field = 'urlPattern' | 'status' | 'delay';

function newId(): string {
    return Math.random().toString(36).slice(2) + Date.now().toString(36);
}

/** Pestaña Mocks: lista con activar, editar y eliminar, y un formulario dentro del panel. */
export class MocksView {
    private draft: Draft | null = null;
    /** Campos que la persona ya dejó (se validan desde ahí). */
    private touched = new Set<Field>();

    constructor(private r: Renderer) { }

    get isEditing(): boolean {
        return this.draft !== null;
    }

    /** Abre el formulario, vacío o con datos (por ejemplo, desde una petición de Red). */
    openForm(prefill: Partial<MockRule> = {}) {
        this.draft = {
            id: prefill.id ?? null,
            method: prefill.method ?? '*',
            urlPattern: prefill.urlPattern ?? '',
            status: String(prefill.status ?? 200),
            responseBody: prefill.responseBody ?? '',
            delay: String(prefill.delay ?? 0)
        };
        this.touched.clear();
        this.r.dom.content.dataset.sig = '';
        this.r.render();
    }

    /** Descarta el formulario sin redibujar (al salir de la pestaña). */
    discard() {
        this.draft = null;
        this.touched.clear();
    }

    closeForm() {
        this.draft = null;
        this.touched.clear();
        this.r.dom.content.dataset.sig = '';
        this.r.render();
    }

    render(container: HTMLElement) {
        const mocks = this.r.store.state.mocks;
        // Con el formulario abierto no se rehace nada: se perdería lo escrito.
        const sig = this.draft ? `form:${this.draft.id ?? 'new'}` : 'list:' + JSON.stringify(mocks);
        if (container.dataset.sig === sig) return;
        container.dataset.sig = sig;
        container.innerHTML = '';
        if (this.draft) this.renderForm(container, this.draft);
        else this.renderList(container, mocks);
    }

    private renderList(container: HTMLElement, mocks: MockRule[]) {
        const t = this.r.t;
        const bar = el('div', 'odc__toolbar');
        bar.appendChild(el('h2', 'odc__toolbar-title', `${t.mocksTitle} (${mocks.length})`));
        const add = button(t.newMock, 'odc__btn odc__btn--primary', () => this.openForm());
        add.id = 'odc-add-mock';
        bar.appendChild(add);
        container.appendChild(bar);

        if (!mocks.length) {
            const empty = el('div', 'odc__empty');
            empty.appendChild(el('strong', '', t.mocksEmpty));
            empty.appendChild(el('p', 'odc__empty-help', t.mocksHelp));
            container.appendChild(empty);
            return;
        }

        const list = el('ul', 'odc__list');
        mocks.forEach(m => {
            const name = `${m.method === '*' ? t.mockMethodAll : m.method.toUpperCase()} ${m.urlPattern}`;
            const item = el('li', 'odc__mock' + (m.active ? '' : ' odc__mock--off'));

            const open = el('button', 'odc__mock-main');
            open.type = 'button';
            open.setAttribute('aria-label', `${t.editMock}: ${name}`);
            const line1 = el('span', 'odc__mock-name');
            line1.appendChild(el('span', 'odc__method', m.method === '*' ? '*' : m.method.toUpperCase()));
            line1.appendChild(el('span', 'odc__mock-url', m.urlPattern));
            open.appendChild(line1);
            open.appendChild(el('span', 'odc__muted', `${m.status} · ${m.delay || 0} ms`));
            open.onclick = () => this.openForm(m);
            item.appendChild(open);

            const sw = el('button', 'odc__switch');
            sw.type = 'button';
            sw.setAttribute('role', 'switch');
            sw.setAttribute('aria-checked', String(m.active));
            sw.setAttribute('aria-label', m.active ? t.mockOff(name) : t.mockOn(name));
            sw.title = t.mockActive;
            sw.appendChild(el('span', 'odc__switch-knob'));
            sw.onclick = () => this.r.store.toggleMock(m.id);
            item.appendChild(sw);

            item.appendChild(iconButton('trash', t.deleteNamed(name), () => this.r.store.removeMock(m.id), 'odc__ibtn odc__ibtn--danger'));
            list.appendChild(item);
        });
        container.appendChild(list);
    }

    private renderForm(container: HTMLElement, draft: Draft) {
        const t = this.r.t;
        const form = el('form', 'odc__form');
        form.noValidate = true;
        form.setAttribute('aria-label', draft.id ? t.editMock : t.newMock);
        form.appendChild(el('h2', 'odc__toolbar-title', draft.id ? t.editMock : t.newMock));

        const errors: Partial<Record<Field, HTMLElement>> = {};
        const inputs: Partial<Record<Field, HTMLInputElement>> = {};

        const field = (id: string, label: string, control: HTMLElement, help?: string) => {
            const wrap = el('div', 'odc__field-row');
            const lab = el('label', 'odc__label', label);
            lab.htmlFor = id;
            control.id = id;
            wrap.appendChild(lab);
            wrap.appendChild(control);
            if (help) {
                const h = el('div', 'odc__help', help);
                h.id = id + '-help';
                control.setAttribute('aria-describedby', h.id);
                wrap.appendChild(h);
            }
            const msg = el('div', 'odc__msg');
            msg.id = id + '-msg';
            msg.setAttribute('aria-live', 'polite');
            wrap.appendChild(msg);
            form.appendChild(wrap);
            return msg;
        };

        const method = el('select', 'odc__input-field');
        METHODS.forEach(m => {
            const o = el('option', '', m === '*' ? t.mockMethodAll : m);
            o.value = m;
            o.selected = draft.method === m;
            method.appendChild(o);
        });
        method.onchange = () => { draft.method = method.value; };
        field('odc-mock-method', t.method, method);

        const text = (key: Field, value: string, attrs: Record<string, string>) => {
            const input = el('input', 'odc__input-field');
            Object.entries(attrs).forEach(([k, v]) => input.setAttribute(k, v));
            input.value = value;
            inputs[key] = input;
            return input;
        };

        const url = text('urlPattern', draft.urlPattern, { type: 'text', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', maxlength: '500', placeholder: '/api/login' });
        errors.urlPattern = field('odc-mock-url', t.mockUrl, url, t.mockUrlHelp);

        const status = text('status', draft.status, { type: 'number', inputmode: 'numeric', min: '200', max: '599' });
        errors.status = field('odc-mock-status', t.mockStatus, status);

        const body = el('textarea', 'odc__input-field odc__textarea');
        body.value = draft.responseBody;
        body.rows = 5;
        body.spellcheck = false;
        body.setAttribute('autocapitalize', 'off');
        const bodyMsg = field('odc-mock-body', t.mockBody, body, t.mockBodyHelp);

        const delay = text('delay', draft.delay, { type: 'number', inputmode: 'numeric', min: '0', max: '60000', step: '100' });
        errors.delay = field('odc-mock-delay', t.mockDelay, delay);

        const problems = (): Partial<Record<Field, string>> => {
            const out: Partial<Record<Field, string>> = {};
            if (!draft.urlPattern.trim()) out.urlPattern = t.errUrl;
            const st = Number(draft.status);
            if (!/^\d+$/.test(draft.status.trim()) || st < 200 || st > 599) out.status = t.errStatus;
            const d = Number(draft.delay);
            if (draft.delay.trim() !== '' && (!/^\d+$/.test(draft.delay.trim()) || d > 60000)) out.delay = t.errDelay;
            return out;
        };

        const show = (all = false) => {
            const found = problems();
            (Object.keys(errors) as Field[]).forEach(k => {
                const msg = errors[k]!;
                const input = inputs[k]!;
                const text = (all || this.touched.has(k)) ? found[k] : undefined;
                msg.textContent = text ? '✖ ' + text : '';
                msg.className = 'odc__msg' + (text ? ' odc__msg--err' : '');
                input.setAttribute('aria-invalid', String(!!text));
            });
            // El aviso del cuerpo solo informa; no impide guardar.
            const st = Number(draft.status);
            let warn = '';
            if (NO_BODY_STATUS.includes(st) && draft.responseBody.trim()) warn = t.noBodyStatus(st);
            else if (draft.responseBody.trim() && (all || body.dataset.touched)) {
                try { JSON.parse(draft.responseBody); } catch { warn = t.warnJson; }
            }
            bodyMsg.textContent = warn ? '⚠ ' + warn : '';
            bodyMsg.className = 'odc__msg' + (warn ? ' odc__msg--warn' : '');
            return found;
        };

        const bind = (key: Field, input: HTMLInputElement) => {
            input.oninput = () => {
                draft[key] = input.value;
                if (this.touched.has(key)) show();
            };
            input.onblur = () => { this.touched.add(key); show(); };
        };
        bind('urlPattern', url);
        bind('status', status);
        bind('delay', delay);
        body.oninput = () => { draft.responseBody = body.value; if (body.dataset.touched) show(); };
        body.onblur = () => { body.dataset.touched = '1'; show(); };

        const actions = el('div', 'odc__form-actions');
        if (draft.id) {
            const id = draft.id;
            const del = button(t.deleteMock, 'odc__btn odc__btn--danger-text', () => {
                this.r.store.removeMock(id);
                this.closeForm();
            });
            actions.appendChild(del);
        }
        actions.appendChild(el('span', 'odc__grow'));
        actions.appendChild(button(t.cancel, 'odc__btn', () => this.closeForm()));
        const save = el('button', 'odc__btn odc__btn--primary', t.saveMock);
        save.type = 'submit';
        actions.appendChild(save);
        form.appendChild(actions);

        form.onsubmit = (e) => {
            e.preventDefault();
            const found = show(true);
            const first = (['urlPattern', 'status', 'delay'] as Field[]).find(k => found[k]);
            if (first) {
                inputs[first]!.focus();
                return;
            }
            const rule: MockRule = {
                id: draft.id ?? newId(),
                active: true,
                method: draft.method,
                urlPattern: draft.urlPattern.trim(),
                status: Number(draft.status),
                responseBody: draft.responseBody,
                delay: draft.delay.trim() === '' ? 0 : Number(draft.delay)
            };
            if (draft.id) {
                const { id, ...rest } = rule;
                const current = this.r.store.state.mocks.find(m => m.id === id);
                this.r.store.updateMock(id, { ...rest, active: current ? current.active : true });
            } else {
                this.r.store.addMock(rule);
            }
            this.closeForm();
        };
        form.onkeydown = (e) => {
            if (e.key === 'Escape') {
                e.preventDefault();
                this.closeForm();
            }
        };

        container.appendChild(form);
        show();
        // En un formulario nuevo el foco va al primer dato que hay que escribir.
        if (!draft.id && !draft.urlPattern) setTimeout(() => url.focus(), 0);
    }
}
