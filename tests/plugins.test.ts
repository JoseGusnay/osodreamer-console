import OsoDreamerConsole from '../src/index';
import { Plugin } from '../src/types';

describe('Plugins', () => {
    let consola: OsoDreamerConsole;
    let renders: number;
    let received: unknown;

    function plugin(): Plugin {
        return {
            metadata: { id: 'demo', name: 'Demo', tabId: 'demo' },
            init(c) { received = c; },
            render(container) {
                renders++;
                const input = document.createElement('input');
                input.id = 'demo-input';
                container.appendChild(input);
            }
        };
    }

    beforeEach(() => {
        document.body.innerHTML = '';
        renders = 0;
        received = null;
        consola = OsoDreamerConsole.init();
        consola.use(plugin());
    });

    test('use() gives the plugin the console and adds its tab', () => {
        expect(received).toBe(consola);
        const tab = document.querySelector('.odc__tab[data-tab="demo"]') as HTMLElement;
        expect(tab.textContent).toBe('Demo');
    });

    test('its tab draws the plugin once and panel updates do not wipe it', () => {
        consola.renderer.toggle();
        (document.querySelector('.odc__tab[data-tab="demo"]') as HTMLElement).click();
        expect(consola.store.state.activeTab).toBe('demo');
        expect(document.querySelector('.odc__tab[data-tab="demo"]')?.classList.contains('odc__tab--active')).toBe(true);
        expect(renders).toBe(1);

        const input = document.getElementById('demo-input') as HTMLInputElement;
        input.value = 'escrito';
        consola.store.notify();
        consola.renderer.render();
        expect(renders).toBe(1);
        expect((document.getElementById('demo-input') as HTMLInputElement).value).toBe('escrito');
    });

    test('leaving and coming back draws it again; other tabs are not affected', () => {
        consola.renderer.toggle();
        consola.renderer.switchTab('demo');
        consola.renderer.switchTab('console');
        expect(document.getElementById('demo-input')).toBeNull();
        consola.renderer.switchTab('demo');
        expect(renders).toBe(2);
        expect(document.getElementById('demo-input')).not.toBeNull();
    });
});
