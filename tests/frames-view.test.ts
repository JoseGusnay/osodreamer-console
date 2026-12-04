import { Renderer } from '../src/ui/renderer';
import { Store } from '../src/store';
import { ConsoleConfig, LogEntry, Visit } from '../src/types';

function visit(id: string, label: string, frameKey: string, seq: number, startedAt: number, endedAt?: number): Visit {
    return { id, label, frameKey, origin: new URL(frameKey).origin, url: frameKey, seq, startedAt, endedAt };
}

function log(text: string, visitId?: string, type: LogEntry['type'] = 'log'): LogEntry {
    return { type, args: [text], time: new Date(2026, 0, 1, 10, 0, 0), visitId };
}

describe('Renderer with frames', () => {
    let store: Store;
    let renderer: Renderer;

    function setup(config: ConsoleConfig = { frames: '*' }) {
        document.body.innerHTML = '';
        store = new Store();
        renderer = new Renderer(store);
        renderer.setConfig(config);
        renderer.init();
    }

    function seed() {
        store.addVisit(visit('v1', 'Residencia fiscal', 'https://tramites.com/residencia', 1, 1000, 2000));
        store.addVisit(visit('v2', 'Tarjeta de débito', 'https://banco.com/debito', 1, 2000, 3000));
        store.addVisit(visit('v3', 'Residencia fiscal', 'https://tramites.com/residencia', 2, 3000));
        store.addLog(log('shell lista'), 300);
        store.addLog(log('cargando formulario', 'v1'), 300);
        store.addLog(log('provincia vacía', 'v1', 'warn'), 300);
        store.addLog(log('token vencido', 'v2', 'error'), 300);
        store.addLog(log('volví', 'v3'), 300);
        store.addRequest({
            id: 'v2:r', method: 'POST', type: 'fetch', url: '/api/cobro', fullUrl: 'https://banco.com/api/cobro', params: {},
            reqHeaders: {}, resHeaders: {}, status: 401, _start: 0, duration: 150, reqBody: null, resBody: null, visitId: 'v2'
        });
    }

    const content = () => renderer.dom.content as HTMLElement;
    const text = (sel: string) => Array.from(document.querySelectorAll(sel)).map(e => e.textContent);

    beforeEach(() => setup());

    test('without frames nothing new appears (same panel as before)', () => {
        setup({});
        expect(document.querySelector('[data-tab="steps"]')).toBeNull();
        expect(renderer.framesView).toBeNull();
        renderer.toggle();
        store.addLog(log('hola'), 300);
        expect(renderer.dom.subbar.hidden).toBe(true);
        expect(document.querySelector('.odc__src')).toBeNull();
        expect(content().textContent).toContain('hola');
    });

    test('adds the Steps tab and the source bar', () => {
        expect(document.querySelector('[data-tab="steps"]')?.textContent).toBe('Steps');
        renderer.toggle();
        expect(renderer.dom.subbar.hidden).toBe(false);
        expect(renderer.dom.subbar.querySelector('select')).toBeTruthy();
    });

    test('list view: each log carries its source and a line marks each new step', () => {
        seed();
        renderer.toggle();
        expect(text('.odc__row .odc__src')).toEqual(['Shell', 'Residencia fiscal', 'Residencia fiscal', 'Tarjeta de débito', 'Residencia fiscal']);
        const seps = text('.odc__sep');
        expect(seps).toHaveLength(3);
        expect(seps[2]).toContain('Residencia fiscal · visit 2');
    });

    test('list view appends new logs without repainting the old ones', () => {
        seed();
        renderer.toggle();
        const first = content().querySelector('.odc__row');
        store.addLog(log('nuevo', 'v3'), 300);
        expect(content().querySelector('.odc__row')).toBe(first);
        expect(content().textContent).toContain('nuevo');

        store.addLog(log('nuevo', 'v3'), 300);
        expect(content().querySelector('.odc__row:last-of-type .odc__badge')?.textContent).toBe('2');
    });

    test('source filter shows only that site', () => {
        seed();
        renderer.toggle();
        const sel = renderer.dom.subbar.querySelector('select') as HTMLSelectElement;
        expect(Array.from(sel.options).map(o => o.textContent)).toEqual(['All (3)', 'Shell', 'Residencia fiscal', 'Tarjeta de débito']);
        sel.value = 'site:https://tramites.com/residencia';
        sel.dispatchEvent(new Event('change'));
        expect(text('.odc__row .odc__src')).toEqual(['Residencia fiscal', 'Residencia fiscal', 'Residencia fiscal']);
    });

    test('by step: one block per visit, with summary; the one with errors opens by itself', () => {
        seed();
        renderer.toggle();
        (renderer.dom.subbar.querySelectorAll('.odc__seg-btn')[1] as HTMLButtonElement).click();

        const groups = Array.from(content().querySelectorAll('.odc__group'));
        expect(groups).toHaveLength(4);
        expect(groups.map(g => g.className)).toEqual([
            'odc__group odc__group--live', 'odc__group odc__group--warn', 'odc__group odc__group--err', 'odc__group odc__group--live'
        ]);
        const heads = groups.map(g => g.querySelector('.odc__group-head') as HTMLButtonElement);
        expect(heads.map(h => h.getAttribute('aria-expanded'))).toEqual(['false', 'false', 'true', 'false']);
        expect(groups[2].querySelector('.odc__sum')?.textContent).toBe('✖ 1 log · 1 error · 1 request · 1 failed');
        expect(groups[2].textContent).toContain('token vencido');
        expect(groups[3].textContent).toContain('visit 2');

        heads[1].click();
        const opened = content().querySelectorAll('.odc__group')[1];
        expect(opened.querySelector('.odc__group-head')?.getAttribute('aria-expanded')).toBe('true');
        expect(opened.textContent).toContain('provincia vacía');
    });

    test('a step link focuses that visit with its bar, level filters and navigation', () => {
        seed();
        renderer.toggle();
        (renderer.dom.subbar.querySelectorAll('.odc__seg-btn')[1] as HTMLButtonElement).click();
        const link = Array.from(content().querySelectorAll('.odc__link')).find(b => b.textContent?.startsWith('See this whole')) as HTMLButtonElement;
        link.click();

        expect(store.state.sourceFilter).toBe('visit:v2');
        const bar = renderer.dom.focus as HTMLElement;
        expect(bar.hidden).toBe(false);
        expect(bar.textContent).toContain('Tarjeta de débito');
        expect(text('.odc__row')).toHaveLength(1);

        const prev = bar.querySelectorAll('.odc__nav-btn')[0] as HTMLButtonElement;
        prev.click();
        expect(store.state.sourceFilter).toBe('visit:v1');
        expect(content().textContent).toContain('cargando formulario');

        (bar.querySelector('.odc__pill--warn') as HTMLButtonElement).click();
        expect(text('.odc__row')).toHaveLength(1);
        expect(content().textContent).toContain('provincia vacía');

        (bar.querySelector('.odc__icon-btn') as HTMLButtonElement).click();
        expect(store.state.sourceFilter).toBe('');
        expect(bar.hidden).toBe(true);
    });

    test('the requests link opens Network filtered by the step, with the source in the detail', () => {
        seed();
        renderer.toggle();
        (renderer.dom.subbar.querySelectorAll('.odc__seg-btn')[1] as HTMLButtonElement).click();
        const link = Array.from(content().querySelectorAll('.odc__link')).find(b => b.textContent?.startsWith('See 1 request')) as HTMLButtonElement;
        link.click();

        expect(store.state.activeTab).toBe('network');
        const row = content().querySelector('.odc__net--src') as HTMLElement;
        expect(row.querySelector('.odc__src')?.textContent).toBe('Tarjeta de débito');
        row.click();
        expect(renderer.dom.ovBody.textContent).toContain('Tarjeta de débito (https://banco.com/debito)');
    });

    test('Steps tab: empty state, then summary and a row per visit', () => {
        renderer.toggle();
        renderer.switchTab('steps');
        expect(content().textContent).toContain('No steps yet');

        seed();
        const rows = content().querySelectorAll('tbody tr');
        expect(rows).toHaveLength(3);
        expect(text('.odc__card-value')).toEqual(['3', expect.any(String), '✖ 1 in Tarjeta de débito', '1 of 1']);
        expect(text('tbody .odc__badge-st')).toEqual(['⚠ 1 warning', '✖ 1 error', '● In progress']);

        (rows[1].querySelectorAll('.odc__btn')[1] as HTMLButtonElement).click();
        expect(store.state.activeTab).toBe('network');
        expect(store.state.sourceFilter).toBe('visit:v2');
    });

    test('Steps tab does not repaint when nothing it shows changed', () => {
        seed();
        renderer.toggle();
        renderer.switchTab('steps');
        const table = content().querySelector('table');
        store.notify();
        expect(content().querySelector('table')).toBe(table);
        store.addLog(log('otro', 'v3'), 300);
        expect(content().querySelector('table')).not.toBe(table);
    });

    test('Spanish texts with locale es', () => {
        setup({ frames: '*', locale: 'es' });
        seed();
        renderer.toggle();
        expect(document.querySelector('[data-tab="steps"]')?.textContent).toBe('Pasos');
        expect(text('.odc__seg-btn')).toEqual(['Lista', 'Por paso']);
        expect(text('.odc__sep')[2]).toContain('Pasó a: Residencia fiscal · 2ª vez');
        renderer.switchTab('steps');
        expect(text('tbody .odc__badge-st')).toEqual(['⚠ 1 aviso', '✖ 1 error', '● En curso']);
    });

    test('text from iframes is never read as HTML', () => {
        store.addVisit(visit('vx', '<img src=x onerror=alert(1)>', 'https://x.com', 1, 0));
        store.addRequest({
            id: 'vx:1', method: '<b>GET</b>', type: 'fetch', url: '/<i>a</i>', fullUrl: '', params: {},
            reqHeaders: { '<h1>k</h1>': '<script>v</script>' }, resHeaders: {}, status: 200, _start: 0, duration: 1,
            reqBody: null, resBody: null, visitId: 'vx'
        });
        renderer.toggle();
        renderer.switchTab('network');
        expect(document.querySelector('.odc__content img, .odc__content b, .odc__content i')).toBeNull();
        (content().querySelector('.odc__net') as HTMLElement).click();
        expect(renderer.dom.ovBody.querySelector('h1, script')).toBeNull();
        expect(renderer.dom.ovBody.textContent).toContain('<script>v</script>');
    });
});
