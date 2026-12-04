export const STYLES = `
:root {
  --odc-primary: #3b82f6; 
  --odc-bg: rgba(22, 22, 24, 0.95);
  --odc-trigger-bg: rgba(22, 22, 24, 0.85);
  --odc-text: #d4d4d8;
  --odc-border: rgba(255, 255, 255, 0.1);
}

.odc { font-family: -apple-system, BlinkMacSystemFont, "JetBrains Mono", monospace; font-size: 11px; line-height: 1.4; text-align:left; }
.odc * { box-sizing: border-box; }


.odc__trigger { 
    position: fixed; width: 48px; height: 48px; 
    background: var(--odc-trigger-bg); backdrop-filter: blur(12px); -webkit-backdrop-filter: blur(12px);
    border: 1px solid rgba(255, 255, 255, 0.15); border-radius: 14px; 
    box-shadow: 0 8px 32px rgba(0, 0, 0, 0.2); 
    display: flex; align-items: center; justify-content: center; 
    z-index: 2147483647; cursor: pointer; transition: transform 0.1s;
    touch-action: none;
    bottom: 30px; right: 30px;
    color: #fff; font-weight: bold; font-size: 10px; overflow: hidden;
}
.odc__trigger:active { transform: scale(0.95); }
.odc__dot { width: 10px; height: 10px; background: var(--odc-primary); border-radius: 50%; box-shadow: 0 0 10px var(--odc-primary); }


.odc__panel { 
    display: flex; position: fixed; bottom: 0; left: 0; width: 100%; height: 60dvh; max-height: 80dvh;
    background: var(--odc-bg); backdrop-filter: blur(20px); -webkit-backdrop-filter: blur(20px);
    border-top: 1px solid var(--odc-border); border-top-left-radius: 18px; border-top-right-radius: 18px;
    flex-direction: column; z-index: 2147483646; color: var(--odc-text); box-shadow: 0 -10px 40px rgba(0,0,0,0.3);
    overflow: hidden;
    
    transform: translateY(120%) scale(0.96);
    opacity: 0;
    pointer-events: none;
    transition: opacity 0.3s cubic-bezier(0.32, 0.72, 0, 1), transform 0.3s cubic-bezier(0.32, 0.72, 0, 1);
}
.odc__panel--open {
    transform: translateY(0) scale(1);
    opacity: 1;
    pointer-events: auto;
}

@keyframes odc-fade-in {
    from { opacity: 0; transform: translateY(4px); }
    to { opacity: 1; transform: translateY(0); }
}
.odc__row-anim {
    animation: odc-fade-in 0.2s ease-out forwards;
}


.odc__header { 
    display: flex; padding: 6px 10px; border-bottom: 1px solid rgba(255,255,255,0.06); align-items: center; user-select: none; gap: 8px; 
}
.odc__tabs-scroll {
    display: flex; gap: 8px; overflow-x: auto; -ms-overflow-style: none; scrollbar-width: none;
}
.odc__tabs-scroll::-webkit-scrollbar { display: none; }

.odc__tab { flex: 0 0 auto; padding: 8px 12px; text-align: center; color: #71717a; cursor: pointer; border-radius: 8px; font-weight: 500; transition: 0.2s; white-space: nowrap; }
.odc__tab--active { color: #fff; background: rgba(255,255,255,0.08); }
.odc__section-title { color: var(--odc-primary); font-size: 10px; text-transform: uppercase; letter-spacing: 0.1em; font-weight: 700; margin: 20px 0 8px 0; border-bottom: 1px solid #3f3f46; padding-bottom: 4px; }
.odc__spacer { flex: 1; min-width: 10px; }
.odc__search { display: block; background: rgba(0,0,0,0.3); border: 1px solid rgba(255,255,255,0.1); border-radius: 6px; padding: 4px 8px; color: #fff; outline: none; width: 140px; font-size: 10px; flex-shrink: 0; }

.odc__clear {
    width: 28px; height: 28px; display: flex; align-items: center; justify-content: center; color: #a1a1aa; cursor: pointer; flex-shrink: 0;
    border-radius: 6px; transition: 0.2s; margin-left: 4px;
}
.odc__clear:hover { color: #f87171; background: rgba(255,255,255,0.05); }
.odc__clear:active { transform: scale(0.95); }

.odc__close { 
    width: 28px; height: 28px; display: flex; align-items: center; justify-content: center; color: #ef4444; cursor: pointer; flex-shrink: 0; 
    border-radius: 6px; background: rgba(255,255,255,0.05); border: 1px solid rgba(255,255,255,0.1); transition: 0.2s;
    margin-left: 4px;
}
.odc__close:hover { background: rgba(239, 68, 68, 0.15); border-color: rgba(239, 68, 68, 0.3); }
.odc__close:active { transform: scale(0.95); }


.odc__content { flex: 1; overflow-y: auto; padding: 0; scroll-behavior: smooth; -webkit-overflow-scrolling: touch; display: flex; flex-direction: column; }


.odc__row { padding: 6px 12px; border-bottom: 1px solid rgba(255,255,255,0.04); display: flex; gap: 8px; position: relative; }
.odc__row:hover .odc__copy { opacity: 1; pointer-events: auto; }
.odc__copy {
    position: absolute; right: 10px; top: 50%; transform: translateY(-50%);
    background: rgba(255,255,255,0.1); border-radius: 4px; padding: 4px;
    cursor: pointer; opacity: 0; pointer-events: none; transition: opacity 0.2s;
    color: #a1a1aa; display: flex; align-items: center; justify-content: center;
}
.odc__copy:hover { background: rgba(255,255,255,0.2); color: #fff; }
.odc__copy:active { transform: translateY(-50%) scale(0.95); }

.odc__row--warn { background: rgba(251, 191, 36, 0.08); border-left: 2px solid #f59e0b; }
.odc__row--error { background: rgba(239, 68, 68, 0.08); border-left: 2px solid #ef4444; }
.odc__time { color: #52525b; min-width: 45px; font-size: 10px; margin-top: 1px; }


.odc__net { display: grid; grid-template-columns: 40px 35px 1fr 45px; gap: 10px; padding: 10px 12px; border-bottom: 1px solid rgba(255,255,255,0.04); align-items: center; cursor: pointer; }
.odc__net:active { background: rgba(255,255,255,0.03); }
.odc__method { font-weight: 700; color: #e4e4e7; font-size: 10px; }
.odc__status--ok { color: #34d399; } .odc__status--err { color: #f87171; }
.odc__url { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; color: #a1a1aa; }


.odc__overlay { 
    position: absolute; top: 0; left: 0; width: 100%; height: 100%; 
    background-color: #18181b;
    background-image: linear-gradient(var(--odc-bg), var(--odc-bg));
    z-index: 20; display: none; flex-direction: column; 
    animation: odc-slide-up 0.2s cubic-bezier(0.16, 1, 0.3, 1);
}
@keyframes odc-slide-up { from { transform: translateY(100%); } to { transform: translateY(0); } }

.odc__ov-head { padding: 12px; border-bottom: 1px solid rgba(255,255,255,0.1); display: flex; justify-content: space-between; align-items: center; background: rgba(255,255,255,0.02); }
.odc__ov-body { flex: 1; padding: 15px; overflow-y: auto; }


.odc__section { color: var(--odc-primary); font-size: 10px; text-transform: uppercase; letter-spacing: 0.1em; font-weight: 700; margin: 20px 0 8px 0; border-bottom: 1px solid #3f3f46; padding-bottom: 4px; }
.odc__kv { display: flex; margin-bottom: 4px; border-bottom: 1px solid rgba(255,255,255,0.03); padding-bottom: 2px; }
.odc__k { color: #a1a1aa; min-width: 90px; font-weight: 600; } .odc__v { color: #e4e4e7; word-break: break-all; }
.odc__input-box { border-top: 1px solid rgba(255,255,255,0.1); padding: 8px; background: #000; }
.odc__input { width: 100%; background: transparent; border: none; color: #fff; font-family: monospace; outline: none; }


details > summary { list-style: none; cursor: pointer; color: #71717a; outline: none; }
details[open] > summary { color: #fff; margin-bottom: 4px; }
.od-null { color: #f472b6; } .od-num { color: #60a5fa; } .od-str { color: #a78bfa; } .od-key { color: #94a3b8; margin-right: 5px; } .od-bool { color: #34d399; font-weight: bold; }

.od-str-truncated {
    display: inline-block;
    max-width: 100%;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    vertical-align: bottom;
    cursor: pointer;
}
.od-str-expanded {
    white-space: pre-wrap;
    word-break: break-all;
    display: inline-block;
    cursor: pointer;
}


@media (max-width: 600px) {
  .odc__panel { height: 80dvh; }
  .odc__tab { padding: 8px 12px; font-size: 10px; }
  .odc__row { padding-right: 36px; }
  
  .odc__header { 
    display: grid; 
    grid-template-columns: 1fr auto; 
    grid-template-rows: auto auto;
    gap: 8px; 
    padding-bottom: 8px;
  }
  
  /* Row 1: Tabs | Close */
  .odc__tabs-scroll { 
    grid-column: 1; grid-row: 1;
    width: 100%; margin-bottom: 0;
    /* Ensure tabs don't overflow the grid cell layout and cause scrolling issues on parent */
    min-width: 0; 
  }
  .odc__close {
    grid-column: 2; grid-row: 1;
    position: static; margin: 0;
  }
  
  .odc__spacer { display: none; }
  
  /* Row 2: Search | Clear */
  .odc__search { 
    grid-column: 1; grid-row: 2;
    width: 100%; margin: 0;
    font-size: 11px; padding: 6px 8px; height: 32px;
  }
  
  .odc__clear { 
    grid-column: 2; grid-row: 2;
    margin: 0;
    /* Center in grid cell */
    justify-self: center; align-self: center;
  }
}

/* Iframes: origen, vista por paso y pestaña Pasos */
.odc button { font-family: inherit; }
.odc [hidden] { display: none !important; }
.odc button:focus-visible, .odc select:focus-visible, .odc input:focus-visible, .odc [role="button"]:focus-visible, .odc__tab:focus-visible {
    outline: 2px solid var(--odc-primary); outline-offset: 1px;
}
.odc__empty { padding: 24px 16px; text-align: center; color: #a1a1aa; }
.odc__empty strong { display: block; color: #e4e4e7; margin-bottom: 6px; font-size: 12px; }
.odc__empty p { margin: 0 auto; max-width: 360px; }
.odc__muted { color: #a1a1aa; }
.odc__spacer { flex: 1; min-width: 8px; }

.odc__subbar { display: flex; align-items: center; gap: 12px; padding: 6px 12px; border-bottom: 1px solid rgba(255,255,255,0.06); flex-wrap: wrap; }
.odc__field { display: flex; align-items: center; gap: 6px; color: #a1a1aa; }
.odc__select { background: rgba(0,0,0,0.3); color: #fff; border: 1px solid rgba(255,255,255,0.15); border-radius: 6px; padding: 4px 8px; font: inherit; max-width: 220px; min-height: 28px; }
.odc__select option { background: #18181b; color: #fff; }
.odc__seg { display: flex; border: 1px solid rgba(255,255,255,0.15); border-radius: 8px; overflow: hidden; margin-left: auto; }
.odc__seg-btn { background: none; border: none; color: #a1a1aa; padding: 5px 12px; cursor: pointer; font-size: 11px; min-height: 28px; transition: background 0.15s, color 0.15s; }
.odc__seg-btn:hover { color: #fff; background: rgba(255,255,255,0.06); }
.odc__seg-btn[aria-pressed="true"] { background: var(--odc-primary); color: #fff; font-weight: 600; }
/* El contenedor recorta lo que sobresale: el anillo de foco va por dentro. */
.odc .odc__seg-btn:focus-visible { outline: 2px solid #fff; outline-offset: -4px; }
.odc .odc__group-head:focus-visible, .odc .odc__link:focus-visible { outline-offset: -2px; }

.odc__focus { display: flex; align-items: center; gap: 10px; padding: 6px 12px; border-bottom: 1px solid rgba(255,255,255,0.06); background: rgba(255,255,255,0.02); flex-wrap: wrap; }
.odc__icon-btn, .odc__nav-btn { width: 32px; height: 32px; border-radius: 8px; background: rgba(255,255,255,0.06); border: 1px solid rgba(255,255,255,0.1); color: #e4e4e7; cursor: pointer; font-size: 14px; display: inline-flex; align-items: center; justify-content: center; transition: background 0.15s; }
.odc__icon-btn:hover, .odc__nav-btn:hover:not(:disabled) { background: rgba(255,255,255,0.12); }
.odc__nav-btn:disabled { opacity: 0.4; cursor: default; }
.odc__focus-info { display: flex; align-items: center; gap: 8px; min-width: 0; flex: 1 1 260px; flex-wrap: wrap; }
.odc__levels { display: flex; gap: 6px; flex-wrap: wrap; }
.odc__pill { border: 1px solid rgba(255,255,255,0.12); background: rgba(255,255,255,0.04); color: #e4e4e7; border-radius: 999px; padding: 4px 10px; cursor: pointer; font-size: 11px; min-height: 26px; transition: background 0.15s; }
.odc__pill:hover { background: rgba(255,255,255,0.1); }
.odc__pill--warn { color: #fcd34d; }
.odc__pill--error { color: #fca5a5; }
.odc__pill[aria-pressed="true"] { background: var(--odc-primary); border-color: var(--odc-primary); color: #fff; font-weight: 600; }
.odc__step-nav { display: flex; gap: 6px; }

.odc__src { flex: 0 0 auto; align-self: flex-start; padding: 1px 8px; border-radius: 6px; font-size: 10px; font-weight: 600; white-space: nowrap; max-width: 160px; overflow: hidden; text-overflow: ellipsis; }
.odc__src--0 { background: rgba(161,161,170,0.18); color: #e4e4e7; }
.odc__src--1 { background: rgba(52,211,153,0.16); color: #6ee7b7; }
.odc__src--2 { background: rgba(96,165,250,0.18); color: #93c5fd; }
.odc__src--3 { background: rgba(192,132,252,0.18); color: #d8b4fe; }
.odc__src--4 { background: rgba(251,146,60,0.18); color: #fdba74; }
.odc__src--5 { background: rgba(244,114,182,0.18); color: #f9a8d4; }
.odc__src--6 { background: rgba(45,212,191,0.16); color: #5eead4; }

.odc__sep { display: flex; align-items: center; gap: 10px; padding: 6px 12px; color: #93c5fd; font-size: 10px; }
.odc__sep::before, .odc__sep::after { content: ''; flex: 1; height: 1px; background: rgba(147,197,253,0.3); }
.odc__sep span { max-width: 70%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }

.odc__group { margin: 8px 10px 0; border-radius: 10px; border: 1px solid rgba(255,255,255,0.08); background: rgba(255,255,255,0.02); overflow: hidden; flex-shrink: 0; }
.odc__group:last-child { margin-bottom: 10px; }
.odc__group--warn { border-color: rgba(245,158,11,0.45); }
.odc__group--err { border-color: rgba(239,68,68,0.55); }
.odc__group-head { width: 100%; display: flex; align-items: center; gap: 10px; padding: 9px 12px; background: none; border: none; color: inherit; text-align: left; cursor: pointer; flex-wrap: wrap; min-height: 40px; transition: background 0.15s; font-size: 11px; }
.odc__group-head:hover { background: rgba(255,255,255,0.04); }
.odc__group-head .odc__src { align-self: center; }
.odc__chev { color: #a1a1aa; width: 10px; }
.odc__group-url { max-width: 260px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.odc__group-time { min-width: 90px; text-align: right; }
.odc__sum--ok, .odc__sum--live { color: #6ee7b7; }
.odc__sum--warn { color: #fcd34d; }
.odc__sum--err { color: #fca5a5; font-weight: 600; }
.odc__group-body { border-top: 1px solid rgba(255,255,255,0.06); }
.odc__group-body .odc__row { padding-left: 28px; }
.odc__group-foot { display: flex; gap: 16px; flex-wrap: wrap; padding: 6px 12px 8px 28px; }
.odc__group-foot:empty { display: none; }
.odc__link { background: none; border: none; color: #93c5fd; padding: 4px 0; cursor: pointer; font-size: 11px; min-height: 24px; }
.odc__link:hover { color: #bfdbfe; text-decoration: underline; }

.odc__net--src { grid-template-columns: minmax(70px, 120px) 40px 35px 1fr 45px; }
.odc__net--src .odc__src { align-self: center; }

.odc__cards { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 10px; padding: 12px; }
.odc__card { background: rgba(255,255,255,0.04); border: 1px solid rgba(255,255,255,0.08); border-radius: 10px; padding: 10px 12px; }
.odc__card-label { color: #a1a1aa; font-size: 10px; }
.odc__card-value { color: #fff; font-size: 18px; font-weight: 600; margin-top: 2px; }
.odc__card-value--bad { color: #fca5a5; }
.odc__card-extra { font-size: 11px; font-weight: 400; color: #d4d4d8; }

.odc__steps { width: calc(100% - 24px); margin: 0 12px 12px; border-collapse: separate; border-spacing: 0; border: 1px solid rgba(255,255,255,0.08); border-radius: 10px; overflow: hidden; }
.odc__steps th { text-align: left; font-weight: 600; color: #a1a1aa; font-size: 10px; text-transform: uppercase; letter-spacing: 0.05em; padding: 8px 10px; background: rgba(255,255,255,0.03); white-space: nowrap; }
.odc__steps td { padding: 8px 10px; border-top: 1px solid rgba(255,255,255,0.05); vertical-align: middle; }
.odc__step { cursor: pointer; transition: background 0.15s; }
.odc__step:hover { background: rgba(255,255,255,0.04); }
.odc__step--err { background: rgba(239,68,68,0.05); }
.odc__step-name { display: inline-flex; align-items: center; gap: 6px; }
.odc__step-url { max-width: 240px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.odc__num { text-align: right; font-variant-numeric: tabular-nums; }
.odc__bad { color: #fca5a5; font-weight: 600; }
.odc__badge-st { display: inline-block; padding: 2px 8px; border-radius: 999px; font-size: 10px; white-space: nowrap; }
.odc__badge-st--ok { background: rgba(52,211,153,0.14); color: #6ee7b7; }
.odc__badge-st--warn { background: rgba(245,158,11,0.16); color: #fcd34d; }
.odc__badge-st--err { background: rgba(239,68,68,0.18); color: #fca5a5; font-weight: 600; }
.odc__badge-st--live { background: rgba(96,165,250,0.16); color: #93c5fd; }
.odc__step-actions { display: inline-flex; gap: 6px; }
.odc__step-actions-cell { text-align: right; }
.odc__btn { padding: 4px 8px; min-height: 26px; border: 1px solid rgba(255,255,255,0.15); border-radius: 6px; background: none; color: #e4e4e7; cursor: pointer; font-size: 11px; transition: background 0.15s; }
.odc__btn:hover { background: rgba(255,255,255,0.08); }

@media (max-width: 600px) {
  .odc__subbar { padding: 8px 10px; }
  .odc__select { min-height: 40px; max-width: none; flex: 1; }
  .odc__field { flex: 1; }
  .odc__seg-btn { min-height: 40px; }
  .odc__focus { padding: 8px 10px; }
  .odc__icon-btn, .odc__nav-btn { width: 44px; height: 44px; }
  .odc__focus-info { order: -1; flex-basis: 100%; }
  .odc__levels { order: 2; flex-basis: 100%; }
  .odc__pill { white-space: nowrap; }
  .odc__step-nav { margin-left: auto; }
  .odc__pill { min-height: 36px; }
  .odc__group-head { min-height: 48px; }
  .odc__group-url, .odc__group-time { display: none; }
  .odc__sum { flex-basis: 100%; padding-left: 20px; }
  .odc__link { min-height: 40px; }
  .odc__net--src { grid-template-columns: minmax(60px, 90px) 36px 32px 1fr 40px; gap: 6px; }
  .odc__cards { grid-template-columns: repeat(2, minmax(0, 1fr)); padding: 10px; }
  .odc__steps, .odc__steps tbody, .odc__steps tr, .odc__steps td { display: block; }
  .odc__steps { border: none; width: auto; margin: 0 10px 10px; }
  .odc__steps thead { display: none; }
  .odc__step { border: 1px solid rgba(255,255,255,0.08); border-radius: 10px; margin-bottom: 8px; padding: 8px 10px; display: grid !important; grid-template-columns: auto 1fr auto; gap: 4px 8px; }
  .odc__step--warn { border-color: rgba(245,158,11,0.45); }
  .odc__step--err { border-color: rgba(239,68,68,0.55); }
  .odc__steps td { border: none; padding: 0; text-align: left; }
  .odc__steps td[data-label] { grid-column: 2 / 4; color: #a1a1aa; font-size: 10px; }
  .odc__steps td[data-label]::before { content: attr(data-label) ': '; color: #8b8b94; }
  .odc__step-actions-cell { grid-column: 1 / 4; }
  .odc__step-actions { width: 100%; }
  .odc__btn { flex: 1; min-height: 44px; }
}

@media (prefers-reduced-motion: reduce) {
  .odc__panel, .odc__row-anim, .odc__overlay, .odc__trigger { transition: none !important; animation: none !important; }
  .odc button, .odc__step, .odc__group-head { transition: none !important; }
}
`;
