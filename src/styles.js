export const styles = `
:host { display:block; color:var(--primary-text-color,#222); }
ha-card { overflow:hidden; color:var(--primary-text-color,#222); }
:host([viewport-scroll]) ha-card { max-height:var(--studio-available-height,calc(100vh - 100px)); overflow-y:auto; overscroll-behavior:contain; -webkit-overflow-scrolling:touch; }
:host([dialog-mode]) { font-family:var(--studio-dialog-font,inherit); color-scheme:inherit; }
:host([dialog-mode]) ha-card { background:transparent; border:0; box-shadow:none; font-family:inherit; }
:host([dialog-mode]) select option { background:var(--card-background-color,var(--secondary-background-color,Canvas)); color:var(--primary-text-color,CanvasText); }
:host([dialog-mode]) h2[hidden] { display:none; }
h2 { font-size:var(--ha-card-header-font-size,22px); font-weight:500; margin:0; padding:16px 16px 0; color:var(--ha-card-header-color,var(--primary-text-color)); }
h3 { overflow-wrap:anywhere; font-size:16px; margin:0; font-weight:600; }
.body { display:grid; gap:16px; padding:16px; max-width:760px; margin:0 auto; box-sizing:border-box; }
.device-header { display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:8px; }
.section { display:grid; gap:12px; min-width:0; padding-top:14px; border-top:1px solid var(--secondary-text-color,#888); }
.controls { display:grid; grid-template-columns:repeat(auto-fit,minmax(min(100%,240px),1fr)); gap:12px 16px; }
.field { display:grid; gap:6px; min-width:0; font-size:14px; }
.actions { display:flex; flex-wrap:wrap; align-items:end; gap:8px; }
.actions .field { flex:1 1 180px; }
button,select,input { font:inherit; box-sizing:border-box; color:inherit; color-scheme:inherit; }
button,select,input[type=text] { padding:8px 12px; min-height:40px; border:1px solid var(--secondary-text-color,#888); border-radius:6px; background:var(--secondary-background-color,var(--card-background-color,#fff)); }
select,input[type=text] { width:100%; }
button { cursor:pointer; }
button:not(:disabled):hover { box-shadow:inset 0 0 0 1px currentColor; }
button:disabled { opacity:.45; cursor:default; }
button:focus-visible,select:focus-visible,input:focus-visible,summary:focus-visible { outline:2px solid var(--primary-color,#03a9f4); outline-offset:2px; }
.primary { background:var(--primary-color,#03a9f4); color:var(--text-primary-color,#fff); border:1px solid currentColor; font-weight:600; justify-self:start; min-width:min(100%,220px); }
.range { display:flex; align-items:center; gap:8px; min-height:40px; }
.range input { flex:1; width:0; min-width:0; accent-color:var(--primary-color,#03a9f4); }
.range .colour-range { -webkit-appearance:none; appearance:none; background:transparent; height:28px; margin:0; cursor:pointer; }
.hue { --track:linear-gradient(to right,red,yellow,lime,cyan,blue,magenta,red); }
.saturation { --track:linear-gradient(to right,#fff,var(--selected-hue,red)); }
.colour-range::-webkit-slider-runnable-track { height:10px; border-radius:8px; background:var(--track); border:1px solid #888; }
.colour-range::-moz-range-track { height:10px; border-radius:8px; background:var(--track); border:1px solid #888; }
.colour-range::-webkit-slider-thumb { -webkit-appearance:none; width:20px; height:20px; margin-top:-6px; border-radius:50%; background:#fff; border:2px solid #555; box-shadow:0 0 2px #000; }
.colour-range::-moz-range-thumb { width:17px; height:17px; border-radius:50%; background:#fff; border:2px solid #555; box-shadow:0 0 2px #000; }
output { min-width:3ch; text-align:right; font-variant-numeric:tabular-nums; }
.swatches { display:flex; flex-wrap:wrap; gap:8px; padding:2px; }
.swatch { width:44px; height:44px; color:#fff; text-shadow:0 1px 3px #000,0 0 3px #000; font-weight:bold; }
.swatch[aria-pressed=true] { outline:2px solid var(--primary-text-color,#222); outline-offset:2px; }
.preview { height:28px; border-radius:6px; border:1px solid var(--secondary-text-color,#888); }
.muted,.status { font-size:12px; color:var(--secondary-text-color,#666); overflow-wrap:anywhere; }
.debug { font-size:12px; color:var(--secondary-text-color,#666); }
.debug summary { cursor:pointer; padding:5px 0; }
.payload { display:block; margin-top:8px; font-family:monospace; font-size:12px; overflow-wrap:anywhere; user-select:all; }
@media (max-width:480px) { .body { padding:12px; } .primary { justify-self:stretch; } }
`;
