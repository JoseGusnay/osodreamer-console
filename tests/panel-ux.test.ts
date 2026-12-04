import { Renderer } from '../src/ui/renderer';
import { Store } from '../src/store';
import { stripStyles } from '../src/hooks/console';
import { ErrorHook } from '../src/hooks/error';
import { NetworkHook } from '../src/hooks/network';
import { copyText, toCopyText } from '../src/ui/dom';
import { NetworkRequest } from '../src/types';

function request(over: Partial<NetworkRequest> = {}): NetworkRequest {
    return {
        id: 'r1', method: 'POST', type: 'fetch', url: '/api/cobro', fullUrl: 'https://banco.com/api/cobro?x=1', params: { x: '1' },
        reqHeaders: { 'Content-Type': 'application/json' }, resHeaders: { 'content-type': 'application/json' },
        status: 401, _start: 0, duration: 12, reqBody: { monto: 25.5 }, resBody: { error: 'token vencido' }, ...over
    };
}

describe('Panel: mobile-friendly screens', () => {
    let store: Store;
    let renderer: Renderer;
    const content = () => renderer.dom.content as HTMLElement;
    const byText = (root: ParentNode, sel: string, text: string) =>
        Array.from(root.querySelectorAll(sel)).find(e => e.textContent === text) as HTMLElement;

    beforeEach(() => {
        document.body.innerHTML = '';
        store = new Store();
        renderer = new Renderer(store);
        renderer.setConfig({ locale: 'es' });
        renderer.init();
    });

    describe('mock form', () => {
        const field = (id: string) => document.getElementById(id) as HTMLInputElement;
        const type = (id: string, value: string) => {
            const input = field(id);
            input.value = value;
            input.dispatchEvent(new Event('input'));
            input.dispatchEvent(new Event('blur'));
        };
        const submit = () => (content().querySelector('form') as HTMLFormElement).dispatchEvent(new Event('submit', { cancelable: true }));

        beforeEach(() => {
            renderer.toggle();
            renderer.switchTab('mocks');
        });

        test('empty state explains what a mock is and offers to create one', () => {
            expect(content().textContent).toContain('Sin mocks');
            expect(content().textContent).toContain('sin llamar al servidor');
            expect(byText(content(), 'button', 'Nuevo mock')).toBeTruthy();
        });

        test('does not save with errors: shows them under each field and focuses the first', () => {
            byText(content(), 'button', 'Nuevo mock').click();
            type('odc-mock-status', '99');
            submit();
            expect(store.state.mocks).toHaveLength(0);
            expect(content().textContent).toContain('Escribe parte de la dirección');
            expect(content().textContent).toContain('entre 200 y 599');
            expect(field('odc-mock-url').getAttribute('aria-invalid')).toBe('true');
            expect(document.activeElement).toBe(field('odc-mock-url'));
        });

        test('creates a mock and keeps what was typed while the panel refreshes', () => {
            byText(content(), 'button', 'Nuevo mock').click();
            type('odc-mock-url', '/api/login');
            store.notify(); // un log o una visita no deben borrar el formulario
            expect(field('odc-mock-url').value).toBe('/api/login');
            const method = document.getElementById('odc-mock-method') as HTMLSelectElement;
            method.value = 'POST';
            method.dispatchEvent(new Event('change'));
            type('odc-mock-status', '500');
            const body = document.getElementById('odc-mock-body') as HTMLTextAreaElement;
            body.value = 'no es json';
            body.dispatchEvent(new Event('input'));
            body.dispatchEvent(new Event('blur'));
            expect(content().textContent).toContain('se enviará como texto');
            submit();
            expect(store.state.mocks).toEqual([expect.objectContaining({ method: 'POST', urlPattern: '/api/login', status: 500, responseBody: 'no es json', delay: 0, active: true })]);
            expect(content().querySelector('form')).toBeNull();
            expect(content().textContent).toContain('/api/login');
        });

        test('editing keeps the on/off state; delete is inside the form; Escape cancels', () => {
            store.addMock({ id: 'm1', active: false, method: 'GET', urlPattern: '/a', status: 200, responseBody: '' });
            (content().querySelector('.odc__mock-main') as HTMLButtonElement).click();
            expect(field('odc-mock-url').value).toBe('/a');
            type('odc-mock-url', '/b');
            submit();
            expect(store.state.mocks[0]).toEqual(expect.objectContaining({ urlPattern: '/b', active: false }));

            (content().querySelector('.odc__mock-main') as HTMLButtonElement).click();
            (content().querySelector('form') as HTMLFormElement).dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
            expect(content().querySelector('form')).toBeNull();

            (content().querySelector('.odc__mock-main') as HTMLButtonElement).click();
            byText(content(), 'button', 'Eliminar mock').click();
            expect(store.state.mocks).toHaveLength(0);
        });

        test('warns that 204 carries no body', () => {
            byText(content(), 'button', 'Nuevo mock').click();
            const body = document.getElementById('odc-mock-body') as HTMLTextAreaElement;
            body.value = '{}';
            body.dispatchEvent(new Event('input'));
            type('odc-mock-status', '204');
            expect(content().textContent).toContain('no lleva cuerpo');
        });

        test('leaving the tab drops the half-filled form', () => {
            byText(content(), 'button', 'Nuevo mock').click();
            renderer.switchTab('console');
            renderer.switchTab('mocks');
            expect(content().querySelector('form')).toBeNull();
        });
    });

    describe('request detail', () => {
        beforeEach(() => {
            renderer.toggle();
            renderer.switchTab('network');
            store.addRequest(request());
        });

        test('shows the full URL, method and both bodies opened, with copy actions', () => {
            (content().querySelector('.odc__net') as HTMLElement).click();
            const body = renderer.dom.ovBody as HTMLElement;
            expect(body.textContent).toContain('https://banco.com/api/cobro?x=1');
            expect(body.textContent).toContain('Método');
            expect(body.textContent).toContain('token vencido');
            expect(body.textContent).toContain('25.5');
            expect(byText(body, 'button', 'Copiar como cURL')).toBeTruthy();
            expect(byText(body, 'button', 'Simular esta respuesta')).toBeTruthy();
        });

        test('rows open with the keyboard too, and closing returns the focus', () => {
            const row = content().querySelector('.odc__net') as HTMLElement;
            row.focus();
            row.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));
            expect(renderer.dom.overlay.style.display).toBe('flex');
            renderer.dom.overlay.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
            expect(renderer.dom.overlay.style.display).toBe('none');
            expect(document.activeElement).toBe(row);
        });

        test('"mock this response" opens the mock form filled with the request', () => {
            (content().querySelector('.odc__net') as HTMLElement).click();
            byText(renderer.dom.ovBody, 'button', 'Simular esta respuesta').click();
            expect(store.state.activeTab).toBe('mocks');
            expect((document.getElementById('odc-mock-url') as HTMLInputElement).value).toBe('/api/cobro');
            expect((document.getElementById('odc-mock-status') as HTMLInputElement).value).toBe('401');
            expect((document.getElementById('odc-mock-method') as HTMLSelectElement).value).toBe('POST');
            expect((document.getElementById('odc-mock-body') as HTMLTextAreaElement).value).toContain('"token vencido"');
        });

        test('cURL repeats the request, quoting safely', () => {
            const curl = renderer.curlOf(request({ reqBody: "it's", method: 'POST' }));
            expect(curl).toBe("curl 'https://banco.com/api/cobro?x=1' -X POST -H 'Content-Type: application/json' --data-raw 'it'\\''s'");
            expect(renderer.curlOf(request({ method: 'GET', reqBody: null, reqHeaders: {} }))).toBe("curl 'https://banco.com/api/cobro?x=1'");
        });
    });

    describe('clear with undo (no confirm dialogs: webviews may never show them)', () => {
        test('console and network clear at once and come back with Undo', () => {
            const confirmSpy = jest.spyOn(window, 'confirm');
            store.addLog({ type: 'log', args: ['uno'], time: new Date() }, 100);
            renderer.toggle();
            (document.getElementById('odc-clear') as HTMLElement).click();
            expect(store.state.logs).toHaveLength(0);
            expect(confirmSpy).not.toHaveBeenCalled();
            const toast = renderer.dom.panel.querySelector('.odc__toast') as HTMLElement;
            expect(toast.textContent).toContain('Se borró la consola');
            store.addLog({ type: 'log', args: ['dos'], time: new Date() }, 100);
            (toast.querySelector('button') as HTMLButtonElement).click();
            expect(store.state.logs.map(l => l.args[0])).toEqual(['uno', 'dos']);
            expect(content().querySelectorAll('.odc__row')).toHaveLength(2);

            renderer.switchTab('network');
            store.addRequest(request());
            (document.getElementById('odc-clear') as HTMLElement).click();
            expect(Object.keys(store.state.reqs)).toHaveLength(0);
            (renderer.dom.panel.querySelector('.odc__toast button') as HTMLButtonElement).click();
            expect(Object.keys(store.state.reqs)).toEqual(['r1']);
            confirmSpy.mockRestore();
        });
    });

    describe('storage', () => {
        afterEach(() => localStorage.clear());

        test('values are shown as text, never as HTML, and open in a detail with copy and delete', () => {
            localStorage.setItem('<b>k</b>', '<img src=x onerror="window.__xss=1">');
            localStorage.setItem('user', '{"name":"Ana"}');
            renderer.toggle();
            renderer.switchTab('storage');
            expect(content().querySelector('img, b')).toBeNull();
            expect(content().textContent).toContain('<img src=x');

            byText(content(), '.odc__kvrow-key', 'user').closest('button')!.click();
            const body = renderer.dom.ovBody as HTMLElement;
            expect(renderer.dom.ovTitle.textContent).toBe('user');
            expect(body.textContent).toContain('"Ana"');
            byText(body, 'button', 'Eliminar user').click();
            expect(localStorage.getItem('user')).toBeNull();
            expect(renderer.dom.overlay.style.display).toBe('none');
        });
    });

    describe('panel frame', () => {
        test('the floating button hides while the panel is open', () => {
            renderer.toggle();
            expect(renderer.dom.root.classList.contains('odc--open')).toBe(true);
            renderer.toggle();
            expect(renderer.dom.root.classList.contains('odc--open')).toBe(false);
        });

        test('the panel can be expanded and shrunk, and says so to screen readers', () => {
            const btn = renderer.dom.expandBtn as HTMLButtonElement;
            expect(btn.getAttribute('aria-label')).toBe('Agrandar panel');
            btn.click();
            expect(renderer.dom.panel.classList.contains('odc__panel--expanded')).toBe(true);
            expect(btn.getAttribute('aria-pressed')).toBe('true');
            expect(btn.getAttribute('aria-label')).toBe('Achicar panel');
        });

        test('log rows keep their data in a meta line and offer copy as a real button', () => {
            store.addLog({ type: 'log', args: ['hola'], time: new Date(), count: 1 }, 100);
            store.addLog({ type: 'log', args: ['hola'], time: new Date() }, 100);
            renderer.toggle();
            const row = content().querySelector('.odc__row') as HTMLElement;
            expect(row.querySelector('.odc__meta .odc__time')).toBeTruthy();
            expect(row.querySelector('.odc__meta .odc__badge')?.textContent).toBe('2');
            const copy = row.querySelector('button.odc__copy') as HTMLButtonElement;
            expect(copy.getAttribute('aria-label')).toBe('Copiar');
        });
    });

    describe('cleaner console data', () => {
        test('%c styles are removed, other arguments stay', () => {
            expect(stripStyles(['%c OsoDreamer Console Active ', 'background:#000'])).toEqual([' OsoDreamer Console Active ']);
            expect(stripStyles(['%cA%c B', 'color:red', 'color:blue', { x: 1 }])).toEqual(['A B', { x: 1 }]);
            expect(stripStyles(['%s y %c', 'uno', 'color:red', 2])).toEqual(['%s y ', 'uno', 2]);
            expect(stripStyles(['sin estilos', 1])).toEqual(['sin estilos', 1]);
        });

        test('uncaught errors do not say "Uncaught" twice', () => {
            const spy = jest.spyOn(console, 'error').mockImplementation(() => { });
            new ErrorHook(store).enable();
            (window.onerror as any)('Uncaught TypeError: x is null', '', 0, 0, null);
            (window.onerror as any)('Script error.', '', 0, 0, null);
            expect(spy.mock.calls[0][0]).toBe('Uncaught TypeError: x is null');
            expect(spy.mock.calls[1][0]).toBe('Uncaught: Script error.');
            spy.mockRestore();
        });
    });

    describe('copy helpers', () => {
        test('falls back to execCommand when the clipboard API is missing (webviews)', async () => {
            const exec = jest.fn(() => true);
            (document as any).execCommand = exec;
            const original = (navigator as any).clipboard;
            Object.defineProperty(navigator, 'clipboard', { value: undefined, configurable: true });
            await expect(copyText('hola')).resolves.toBe(true);
            expect(exec).toHaveBeenCalledWith('copy');
            Object.defineProperty(navigator, 'clipboard', { value: original, configurable: true });
        });

        test('objects copy as indented JSON, cycles included', () => {
            const a: any = { n: 1 };
            a.self = a;
            expect(toCopyText(a)).toBe('{\n  "n": 1,\n  "self": "[Circular]"\n}');
            expect(toCopyText('texto')).toBe('texto');
        });
    });

    describe('mocks with no-body status codes', () => {
        test('a 204 mock answers without a body instead of failing', async () => {
            const realFetch = window.fetch;
            (window as any).fetch = jest.fn();
            if (typeof (window as any).Response === 'undefined') {
                (window as any).Response = class {
                    status: number; body: unknown; headers: Record<string, string>;
                    constructor(body: unknown, init: any) {
                        if (body !== null && [204, 205, 304].includes(init.status)) throw new TypeError('Response with null body status cannot have body');
                        this.body = body; this.status = init.status; this.headers = init.headers;
                    }
                };
            }
            const hook = new NetworkHook(store);
            hook.enable();
            store.addMock({ id: 'm', active: true, method: '*', urlPattern: '/vacio', status: 204, responseBody: '{"a":1}' });
            const res: any = await window.fetch('/vacio');
            expect(res.status).toBe(204);
            hook.disable?.();
            (window as any).fetch = realFetch;
        });
    });
});
