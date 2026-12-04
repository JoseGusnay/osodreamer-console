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
    width: 28px; height: 28px; display: flex; align-items: center; justify-content: center; color: #d4d4d8; cursor: pointer; flex-shrink: 0; 
    border-radius: 6px; background: rgba(255,255,255,0.05); border: 1px solid rgba(255,255,255,0.1); transition: 0.2s;
    margin-left: 4px;
}
.odc__close:hover { background: rgba(255,255,255,0.12); color: #fff; }
.odc__close:active { transform: scale(0.95); }


.odc__content { flex: 1; overflow-y: auto; padding: 0; scroll-behavior: smooth; -webkit-overflow-scrolling: touch; display: flex; flex-direction: column; }
/* Ningún bloque se encoge: si el contenido no cabe, el contenedor hace scroll (no recorta). */
.odc__content > * { flex-shrink: 0; }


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
  .odc__steps { border: none; width: auto; margin: 0 10px 10px; }
  .odc__steps thead { display: none; }
  .odc__step--warn { border-color: rgba(245,158,11,0.45); }
  .odc__step--err { border-color: rgba(239,68,68,0.55); }
  .odc__steps td[data-label]::before { content: attr(data-label) ': '; color: #8b8b94; }
  .odc__step-actions { width: 100%; }
}

/* Panel: botón flotante, agrandar, filas, red, detalle, mocks, almacenamiento, sistema y avisos */
.odc__trigger { transition: transform 0.1s, opacity 0.2s; }
.odc--open .odc__trigger { opacity: 0; pointer-events: none; transform: scale(0.9); }
.odc__panel--expanded { height: 100dvh; max-height: 100dvh; border-radius: 0; }
.odc__expand {
    width: 28px; height: 28px; display: flex; align-items: center; justify-content: center; color: #a1a1aa; cursor: pointer; flex-shrink: 0;
    border-radius: 6px; background: none; border: none; transition: background 0.15s, color 0.15s; padding: 0;
}
.odc__expand:hover { color: #fff; background: rgba(255,255,255,0.06); }
.odc__expand[aria-pressed="true"] { color: #fff; }

.odc__meta { display: inline-flex; align-items: flex-start; gap: 8px; flex: 0 0 auto; }
.odc__args { flex: 1; min-width: 0; display: flex; flex-wrap: wrap; align-items: flex-start; gap: 2px 6px; }
.odc__badge { background: #ef4444; color: #fff; border-radius: 10px; padding: 1px 6px; font-size: 9px; font-weight: 700; }
.odc button.odc__copy { border: none; }
@media (hover: none) {
  .odc__copy { opacity: 1; pointer-events: auto; background: transparent; }
}

.odc__net { color: inherit; }
.odc__net:hover { background: rgba(255,255,255,0.03); }
.odc__status { font-weight: 600; font-size: 10px; text-align: center; }
.odc__status--wait { color: #a1a1aa; }
.odc__dur { font-size: 10px; text-align: right; color: #a1a1aa; font-variant-numeric: tabular-nums; }
.odc .odc__net:focus-visible { outline: 2px solid var(--odc-primary); outline-offset: -2px; }

.odc__ov-title { margin: 0; font-size: 12px; font-weight: 700; color: #fff; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.odc__ov-head { gap: 12px; }
.odc__ov-close { flex: 0 0 auto; }
.odc__detail-actions { display: flex; flex-wrap: wrap; gap: 8px; }
.odc__detail-sec { margin-top: 16px; }
.odc__detail-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; border-bottom: 1px solid #3f3f46; padding-bottom: 4px; margin-bottom: 8px; }
.odc__section--flat { margin: 0; border: none; padding: 0; }
.odc__kvlist { margin: 0; }
.odc__kv dt, .odc__kv dd { margin: 0; }
.odc__detail-value { background: rgba(0,0,0,0.25); border-radius: 8px; padding: 8px 10px; overflow-x: auto; }

.odc__grow { flex: 1; }
.odc__toolbar { display: flex; align-items: center; gap: 8px; padding: 10px 12px; border-bottom: 1px solid rgba(255,255,255,0.06); }
.odc__toolbar-title { margin: 0; flex: 1; font-size: 12px; font-weight: 600; color: #e4e4e7; }
.odc__btn { display: inline-flex; align-items: center; justify-content: center; gap: 6px; font-family: inherit; }
.odc__btn--primary { background: var(--odc-primary); border-color: var(--odc-primary); color: #fff; font-weight: 600; }
.odc__btn--primary:hover { filter: brightness(1.1); background: var(--odc-primary); }
.odc__btn--danger-text { color: #fca5a5; border-color: rgba(239,68,68,0.45); }
.odc__btn--danger-text:hover { background: rgba(239,68,68,0.12); }
.odc__btn--link { border: none; color: #93c5fd; font-weight: 600; }
.odc__btn--sm { min-height: 24px; padding: 2px 8px; font-size: 10px; }
.odc__ibtn { width: 32px; height: 32px; display: inline-flex; align-items: center; justify-content: center; flex: 0 0 auto; background: none; border: none; color: #a1a1aa; border-radius: 6px; cursor: pointer; transition: background 0.15s, color 0.15s; }
.odc__ibtn:hover { background: rgba(255,255,255,0.08); color: #fff; }
.odc__ibtn--danger:hover { color: #f87171; }
.odc--copied { color: #4ade80 !important; }
.odc--copy-failed { color: #f87171 !important; }

.odc__list { list-style: none; margin: 0; padding: 0; }
.odc__mock { display: flex; align-items: center; gap: 8px; padding: 4px 8px 4px 12px; border-bottom: 1px solid rgba(255,255,255,0.05); }
.odc__mock-main { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 2px; padding: 8px 0; background: none; border: none; color: inherit; text-align: left; cursor: pointer; font: inherit; }
.odc__mock-name { display: flex; align-items: baseline; gap: 8px; min-width: 0; }
.odc__mock-url { color: #e4e4e7; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.odc__mock--off .odc__mock-name { opacity: 0.55; }
.odc .odc__mock-main:focus-visible { outline-offset: -2px; }
.odc__switch { position: relative; width: 40px; height: 24px; flex: 0 0 auto; border-radius: 999px; border: 1px solid rgba(255,255,255,0.2); background: #3f3f46; cursor: pointer; padding: 0; transition: background 0.15s; }
.odc__switch-knob { position: absolute; top: 2px; left: 2px; width: 18px; height: 18px; border-radius: 50%; background: #fff; transition: transform 0.15s; }
.odc__switch[aria-checked="true"] { background: #059669; border-color: #059669; }
.odc__switch[aria-checked="true"] .odc__switch-knob { transform: translateX(16px); }

.odc__form { display: flex; flex-direction: column; gap: 12px; padding: 12px; max-width: 560px; }
.odc__form .odc__toolbar-title { flex: none; }
.odc__label { display: block; margin-bottom: 4px; color: #d4d4d8; font-weight: 600; }
.odc__input-field { width: 100%; min-height: 32px; padding: 6px 10px; border-radius: 8px; border: 1px solid rgba(255,255,255,0.18); background: rgba(0,0,0,0.3); color: #fff; font: inherit; }
.odc__input-field:focus { border-color: var(--odc-primary); }
.odc__input-field[aria-invalid="true"] { border-color: #f87171; }
.odc__input-field option { background: #18181b; color: #fff; }
.odc__textarea { min-height: 96px; resize: vertical; font-family: "JetBrains Mono", ui-monospace, monospace; }
.odc__help { margin-top: 4px; color: #a1a1aa; font-size: 10px; }
.odc__msg { margin-top: 4px; font-size: 11px; }
.odc__msg:empty { display: none; }
.odc__msg--err { color: #fca5a5; }
.odc__msg--warn { color: #fcd34d; }
.odc__form-actions { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }

.odc__store-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 12px 12px 6px; }
.odc__empty-help { margin: 0; padding: 0 12px 8px; color: #a1a1aa; }
.odc__empty .odc__empty-help { padding: 0; }
.odc__kvrow { display: flex; align-items: center; gap: 4px; padding-right: 6px; border-bottom: 1px solid rgba(255,255,255,0.05); }
.odc__kvrow-main { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 2px; padding: 8px 12px; background: none; border: none; color: inherit; text-align: left; cursor: pointer; font: inherit; }
.odc__kvrow-main:hover { background: rgba(255,255,255,0.03); }
.odc .odc__kvrow-main:focus-visible { outline-offset: -2px; }
.odc__kvrow-key { color: #e4e4e7; font-weight: 600; word-break: break-all; }
.odc__kvrow-val { color: #a1a1aa; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }

.odc__cards--sys { grid-template-columns: repeat(3, minmax(0, 1fr)); margin: 0; }
.odc__cards dt, .odc__cards dd { margin: 0; }
.odc__ua { padding: 0 12px 12px; }
.odc__ua-text { margin-top: 4px; color: #a1a1aa; word-break: break-all; }

.odc__toast {
    position: absolute; left: 12px; right: 12px; bottom: 56px; z-index: 30;
    display: flex; align-items: center; justify-content: space-between; gap: 12px;
    padding: 6px 6px 6px 14px; border-radius: 10px; background: #27272a; border: 1px solid rgba(255,255,255,0.14);
    box-shadow: 0 8px 24px rgba(0,0,0,0.4); color: #f4f4f5;
    opacity: 0; transform: translateY(12px); pointer-events: none; transition: opacity 0.2s, transform 0.2s;
}
.odc__toast--on { opacity: 1; transform: none; pointer-events: auto; }

.odc__step-num { color: #a1a1aa; }

/* Teléfono: textos legibles, objetivos de 44 px, una cosa por línea y nada que dependa del mouse */
@media (max-width: 600px) {
  .odc { font-size: 12px; }
  .odc__panel { height: 85dvh; max-height: none; }
  .odc__panel--expanded { height: 100dvh; }

  .odc__header { display: grid; grid-template-columns: minmax(0, 1fr) auto auto; gap: 6px 4px; padding: 6px 8px 8px; }
  .odc__tabs-scroll { grid-column: 1; grid-row: 1; min-width: 0; gap: 2px; -webkit-mask-image: linear-gradient(to right, #000 calc(100% - 24px), transparent); mask-image: linear-gradient(to right, #000 calc(100% - 24px), transparent); padding-right: 24px; }
  .odc__tab { display: flex; align-items: center; min-height: 44px; padding: 0 12px; font-size: 13px; }
  .odc__expand { grid-column: 2; grid-row: 1; width: 44px; height: 44px; }
  .odc__close { grid-column: 3; grid-row: 1; width: 44px; height: 44px; margin: 0; }
  .odc__spacer { display: none; }
  .odc__search { grid-column: 1 / 3; grid-row: 2; width: 100%; height: 40px; padding: 0 10px; font-size: 16px; }
  .odc__clear { grid-column: 3; grid-row: 2; width: 44px; height: 44px; margin: 0; }

  .odc__subbar { gap: 8px; }
  .odc__field > span { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
  .odc__select { font-size: 16px; }

  .odc__row { flex-direction: column; gap: 4px; padding: 8px 48px 8px 12px; font-size: 12px; }
  .odc__group-body .odc__row { padding-left: 16px; }
  .odc__meta { align-items: center; }
  .odc__time { font-size: 11px; min-width: 0; margin: 0; }
  .odc__copy { top: 2px; right: 2px; transform: none; width: 44px; height: 44px; }
  .odc__copy:active { transform: scale(0.95); }
  .od-str-truncated { display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; white-space: normal; word-break: break-word; }
  .od-str-expanded { word-break: break-word; }
  .odc__args details > summary, .odc__detail-value details > summary { display: inline-block; padding: 6px 12px 6px 0; }

  .odc__net { grid-template-columns: auto auto minmax(0, 1fr) auto; grid-template-areas: "m s u d"; gap: 4px 10px; padding: 12px; min-height: 48px; font-size: 12px; }
  .odc__net--src { grid-template-areas: "m s u d" "c c c c"; }
  .odc__method { grid-area: m; font-size: 11px; }
  .odc__status { grid-area: s; font-size: 12px; }
  .odc__url { grid-area: u; color: #e4e4e7; }
  .odc__dur { grid-area: d; font-size: 11px; }
  .odc__net-src { grid-area: c; justify-self: start; max-width: 100%; }

  .odc__ov-head { padding: 6px 6px 6px 12px; }
  .odc__ov-title { font-size: 13px; white-space: normal; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; word-break: break-all; }
  .odc__ov-body { padding: 12px 12px calc(16px + env(safe-area-inset-bottom)); }
  .odc__kv { flex-direction: column; gap: 2px; padding: 6px 0; margin: 0; }
  .odc__k { min-width: 0; font-size: 11px; }
  .odc__v { font-size: 12px; }
  .odc__detail-actions .odc__btn { flex: 1 1 auto; }

  .odc__btn { min-height: 44px; padding: 0 14px; font-size: 13px; }
  .odc__btn--sm { min-height: 36px; padding: 0 12px; font-size: 12px; }
  .odc__ibtn { width: 44px; height: 44px; }
  .odc__toolbar-title { font-size: 13px; }
  .odc__switch { width: 48px; height: 28px; margin: 8px 0; }
  .odc__switch-knob { width: 22px; height: 22px; }
  .odc__switch[aria-checked="true"] .odc__switch-knob { transform: translateX(20px); }
  .odc__mock-main, .odc__kvrow-main { min-height: 48px; justify-content: center; }

  .odc__form { max-width: none; padding-bottom: calc(16px + env(safe-area-inset-bottom)); }
  .odc__input-field { min-height: 44px; font-size: 16px; }
  .odc__help { font-size: 11px; }
  .odc__form-actions .odc__btn { flex: 1 1 0; }
  .odc__form-actions .odc__btn--danger-text { order: 3; flex-basis: 100%; }
  .odc__form-actions .odc__grow { display: none; }

  .odc__cards { grid-template-columns: repeat(2, minmax(0, 1fr)); padding: 10px; }
  .odc__cards--sys { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .odc__card-label { font-size: 11px; }

  .odc__group-foot { padding: 4px 12px 8px 16px; gap: 0 16px; }
  .odc__link { min-height: 44px; font-size: 12px; }

  /* Pestaña Pasos como tarjetas: número, nombre y estado arriba; los datos debajo */
  .odc__steps, .odc__steps tbody { display: block; }
  .odc__steps { border: none; width: auto; margin: 0 10px 10px; }
  .odc__step { display: flex !important; flex-wrap: wrap; align-items: center; gap: 4px 12px; margin-bottom: 8px; padding: 10px 12px; border: 1px solid rgba(255,255,255,0.08); border-radius: 10px; }
  .odc__steps td { display: block; border: none; padding: 0; text-align: left; }
  .odc__step-namecell { flex: 1; min-width: 0; }
  .odc__step-state { margin-left: auto; }
  .odc__step-url, .odc__step-time { flex-basis: 100%; max-width: none; }
  .odc__steps td[data-label] { color: #a1a1aa; font-size: 11px; }
  .odc__step-actions-cell { flex-basis: 100%; margin-top: 4px; }
  .odc__step-actions { display: flex; width: 100%; }
  .odc__step-actions .odc__btn { flex: 1; }

  .odc__input-box { padding: 10px 12px calc(10px + env(safe-area-inset-bottom)); }
  .odc__input { font-size: 16px; }
  .odc__toast { bottom: calc(72px + env(safe-area-inset-bottom)); }
  .odc__search { height: 44px; }
  .odc__select, .odc__seg-btn { min-height: 44px; }
  .odc__input { min-height: 44px; }
  .odc__src, .odc__badge-st, .odc__section, .odc__sep, .odc__status, .odc__dur { font-size: 11px; }
}

@media (prefers-reduced-motion: reduce) {
  .odc__panel, .odc__row-anim, .odc__overlay, .odc__trigger { transition: none !important; animation: none !important; }
  .odc button, .odc__step, .odc__group-head, .odc__toast, .odc__switch-knob { transition: none !important; }
}
`;
