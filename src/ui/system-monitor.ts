import { Store } from '../store';
import { Renderer } from './renderer';

/** Cuenta los cuadros por segundo y repinta la pestaña System si está a la vista. */
export function startSystemMonitor(store: Store, renderer: Renderer) {
    let last = Date.now(), frames = 0;
    const loop = () => {
        frames++;
        const now = Date.now();
        if (now >= last + 1000) {
            store.state.fps = frames;
            frames = 0;
            last = now;
            if (store.state.isOpen && store.state.activeTab === 'system') {
                renderer.render();
            }
        }
        requestAnimationFrame(loop);
    };
    loop();
}
