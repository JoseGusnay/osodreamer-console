import { Store } from '../store';
import { LogType } from '../types';

/**
 * Quita los estilos de console.log('%cTexto', 'color:red'): el panel muestra el texto,
 * no la directiva %c ni el CSS que la acompaña.
 */
export function stripStyles(args: any[]): any[] {
    const first = args[0];
    if (typeof first !== 'string' || !first.includes('%c')) return args;
    const rest = args.slice(1);
    // Cuenta los %c en orden respetando otras directivas (%s, %d, %o…) que también consumen argumentos.
    const consumed: number[] = [];
    let argIndex = 0;
    first.replace(/%([csdifoO%])/g, (_m, d) => {
        if (d === '%') return '';
        if (d === 'c') consumed.push(argIndex);
        argIndex++;
        return '';
    });
    const text = first.replace(/%c/g, '');
    const kept = rest.filter((_v, i) => !consumed.includes(i));
    return text.trim() === '' && kept.length ? kept : [text, ...kept];
}

export class ConsoleHook {
    store: Store;
    originalConsole: Record<string, Function> = {};

    constructor(store: Store) {
        this.store = store;
    }

    enable() {
        ['log', 'warn', 'error', 'info'].forEach(m => {
            (this.originalConsole as any)[m] = (console as any)[m];
            (console as any)[m] = (...args: any[]) => {
                this.originalConsole[m].apply(console, args);
                this.store.addLog({
                    type: m as LogType,
                    args: stripStyles(args),
                    time: new Date()
                }, 300);
            };
        });
    }

    disable() {
        Object.keys(this.originalConsole).forEach(m => {
            (console as any)[m] = this.originalConsole[m];
        });
    }
}
