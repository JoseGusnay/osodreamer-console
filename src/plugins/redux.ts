import { Plugin, PluginMetadata } from '../types';

export interface ReduxActionRecord {
    id: number;
    action: any;
    state: any;
    diff?: any;
    time: Date;
}

export class ReduxPlugin implements Plugin {
    metadata: PluginMetadata = {
        id: 'redux',
        name: 'Redux',
        tabId: 'redux'
    };

    private console: any;
    private actions: ReduxActionRecord[] = [];
    private selectedActionId: number | null = null;
    private activeSubTab: 'action' | 'state' | 'diff' = 'diff';
    private container: HTMLElement | null = null;
    private filterQuery: string = '';
    private appStore: any = null;

    // Persistent DOM elements to maintain focus and state
    private rootEl: HTMLElement | null = null;
    private listContainer: HTMLElement | null = null;
    private detailContainer: HTMLElement | null = null;

    constructor(store?: any) {
        if (store) this.appStore = store;
    }

    init(console: any) {
        this.console = console;
    }

    getMiddleware() {
        return (store: any) => {
            this.appStore = store;
            return (next: any) => (action: any) => {
                const result = next(action);
                const nextState = store.getState();
                this.addAction(action, nextState);
                return result;
            };
        };
    }

    private addAction(action: any, state: any) {
        const record: ReduxActionRecord = {
            id: Date.now() + Math.random(),
            action,
            state: JSON.parse(JSON.stringify(state)),
            time: new Date()
        };
        this.actions.push(record);
        if (this.actions.length > 200) this.actions.shift();

        // If we are already rendered, just update the list/details
        if (this.console?.store?.state?.activeTab === 'redux' && this.container) {
            this.render(this.container);
        }
    }

    private getObjectDiff(oldObj: any, newObj: any, path: string = ''): any[] {
        const diffs: any[] = [];
        const allKeys = new Set([...Object.keys(oldObj || {}), ...Object.keys(newObj || {})]);

        for (const key of allKeys) {
            const currentPath = path ? `${path}.${key}` : key;
            const valOld = oldObj ? oldObj[key] : undefined;
            const valNew = newObj ? newObj[key] : undefined;

            if (valOld === valNew) continue;

            if (typeof valOld === 'object' && typeof valNew === 'object' && valOld !== null && valNew !== null) {
                const nestedDiffs = this.getObjectDiff(valOld, valNew, currentPath);
                diffs.push(...nestedDiffs);
            } else {
                diffs.push({
                    path: currentPath,
                    oldValue: valOld,
                    newValue: valNew,
                    type: valOld === undefined ? 'add' : (valNew === undefined ? 'remove' : 'change')
                });
            }
        }
        return diffs;
    }

    render(container: HTMLElement) {
        this.container = container;

        // If the root element doesn't exist or was removed, create the skeleton
        if (!this.rootEl || !container.contains(this.rootEl)) {
            container.innerHTML = '';
            this.rootEl = document.createElement('div');
            this.rootEl.className = 'odc-redux';

            // --- SIDEBAR ---
            const sidebar = document.createElement('div');
            sidebar.className = 'odc-redux__sidebar';

            // Search Input (PERSISTENT)
            const searchBox = document.createElement('div');
            searchBox.style.padding = '8px';
            searchBox.style.borderBottom = '1px solid var(--odc-border)';
            const searchInput = document.createElement('input');
            searchInput.className = 'odc__search';
            searchInput.placeholder = 'Filter actions...';
            searchInput.style.width = '100%';
            searchInput.oninput = (e) => {
                this.filterQuery = (e.target as HTMLInputElement).value.toLowerCase();
                this.updateList(); // Only update the list part
            };
            searchBox.appendChild(searchInput);
            sidebar.appendChild(searchBox);

            // Actions List Container
            this.listContainer = document.createElement('div');
            this.listContainer.style.flex = '1';
            this.listContainer.style.overflowY = 'auto';
            sidebar.appendChild(this.listContainer);
            this.rootEl.appendChild(sidebar);

            // --- MAIN VIEW ---
            this.detailContainer = document.createElement('div');
            this.detailContainer.className = 'odc-redux__main';
            this.rootEl.appendChild(this.detailContainer);

            container.appendChild(this.rootEl);
        }

        // Always update the content
        this.updateList();
        this.updateDetails();
    }

    private updateList() {
        if (!this.listContainer) return;
        this.listContainer.innerHTML = '';

        const filteredActions = this.actions.filter(a =>
            a.action.type.toLowerCase().includes(this.filterQuery)
        );

        filteredActions.slice().reverse().forEach(record => {
            const row = document.createElement('div');
            row.className = `odc-redux__action ${this.selectedActionId === record.id ? 'odc-redux__action--active' : ''}`;

            const info = document.createElement('div');
            info.style.flex = '1';
            info.style.overflow = 'hidden';
            info.innerHTML = `
                <div class="odc-redux__action-name" style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${record.action.type}</div>
                <div class="odc-redux__action-time">${record.time.toLocaleTimeString([], { hour12: false })}</div>
            `;

            const jumpBtn = document.createElement('button');
            jumpBtn.textContent = 'Jump';
            jumpBtn.style.fontSize = '8px';
            jumpBtn.style.padding = '2px 4px';
            jumpBtn.style.background = 'rgba(255,255,255,0.1)';
            jumpBtn.style.color = '#fff';
            jumpBtn.style.border = 'none';
            jumpBtn.style.borderRadius = '3px';
            jumpBtn.style.marginLeft = '4px';
            jumpBtn.style.cursor = 'pointer';
            jumpBtn.onclick = (e) => {
                e.stopPropagation();
                if (this.appStore) {
                    this.appStore.dispatch({ type: '@@ODC_JUMP', state: record.state });
                }
            };

            row.onclick = () => {
                this.selectedActionId = record.id;
                this.updateList();
                this.updateDetails();
            };

            row.appendChild(info);
            row.appendChild(jumpBtn);
            this.listContainer!.appendChild(row);
        });
    }

    private updateDetails() {
        if (!this.detailContainer) return;
        this.detailContainer.innerHTML = '';

        if (!this.selectedActionId) {
            this.detailContainer.innerHTML = '<div style="display:flex;align-items:center;justify-content:center;height:100%;color:#52525b">Select an action</div>';
            return;
        }

        const recordIdx = this.actions.findIndex(r => r.id === this.selectedActionId);
        const record = this.actions[recordIdx];
        if (!record) return;

        // Tabs
        const tabs = document.createElement('div');
        tabs.className = 'odc-redux__detail-tabs';
        ['action', 'state', 'diff'].forEach(tab => {
            const t = document.createElement('div');
            t.className = `odc-redux__detail-tab ${this.activeSubTab === tab ? 'odc-redux__detail-tab--active' : ''}`;
            t.textContent = tab.toUpperCase();
            t.onclick = () => {
                this.activeSubTab = tab as any;
                this.updateDetails();
            };
            tabs.appendChild(t);
        });

        const copyBtn = document.createElement('button');
        copyBtn.innerHTML = 'Copy Content';
        copyBtn.style.marginLeft = 'auto';
        copyBtn.style.fontSize = '9px';
        copyBtn.style.background = '#27272a';
        copyBtn.style.color = '#fff';
        copyBtn.style.border = '1px solid #3f3f46';
        copyBtn.style.padding = '2px 8px';
        copyBtn.style.borderRadius = '4px';
        copyBtn.style.cursor = 'pointer';
        copyBtn.onclick = () => {
            const content = this.activeSubTab === 'action' ? record.action : record.state;
            navigator.clipboard.writeText(JSON.stringify(content, null, 2));
            copyBtn.textContent = 'Copied!';
            setTimeout(() => copyBtn.textContent = 'Copy Content', 1000);
        };
        tabs.appendChild(copyBtn);
        this.detailContainer.appendChild(tabs);

        // Body
        const body = document.createElement('div');
        body.className = 'odc-redux__detail-body';

        const renderer = this.console.renderer;
        if (this.activeSubTab === 'action') {
            const header = document.createElement('div');
            header.style.marginBottom = '12px';
            header.innerHTML = `<div style="font-size:12px;font-weight:bold;color:#fff">${record.action.type}</div>`;
            body.appendChild(header);

            const payload = { ...record.action };
            delete payload.type;
            if (Object.keys(payload).length > 0) {
                body.appendChild(renderer.renderObject(payload));
            } else {
                body.innerHTML += '<div style="color:#71717a;font-style:italic">No payload</div>';
            }
        } else if (this.activeSubTab === 'state') {
            body.appendChild(renderer.renderObject(record.state));
        } else if (this.activeSubTab === 'diff') {
            const prevRecord = recordIdx > 0 ? this.actions[recordIdx - 1] : null;
            if (prevRecord) {
                const diffs = this.getObjectDiff(prevRecord.state, record.state);
                if (diffs.length === 0) {
                    body.innerHTML = '<div style="color:#71717a">No changes in state</div>';
                } else {
                    diffs.forEach(d => {
                        const item = document.createElement('div');
                        item.className = 'odc-redux__diff-item';
                        item.style.marginBottom = '8px';
                        item.style.fontSize = '11px';

                        const color = d.type === 'add' ? '#10b981' : (d.type === 'remove' ? '#ef4444' : '#60a5fa');
                        const sign = d.type === 'add' ? '+' : (d.type === 'remove' ? '-' : '•');

                        item.innerHTML = `
                            <div style="color:${color};font-weight:bold;margin-bottom:2px">${sign} ${d.path}</div>
                            <div style="padding-left:12px;display:flex;flex-wrap:wrap;gap:8px;align-items:center">
                                ${d.type !== 'add' ? `<span style="color:#ef4444;text-decoration:line-through;opacity:0.6">${JSON.stringify(d.oldValue)}</span>` : ''}
                                ${d.type === 'change' ? '<span style="color:#71717a">→</span>' : ''}
                                ${d.type !== 'remove' ? `<span style="color:#10b981">${JSON.stringify(d.newValue)}</span>` : ''}
                            </div>
                        `;
                        body.appendChild(item);
                    });
                }
            } else {
                body.innerHTML = '<div style="color:#71717a">Initial State (No Diff)</div>';
                body.appendChild(renderer.renderObject(record.state));
            }
        }
        this.detailContainer.appendChild(body);
    }
}
