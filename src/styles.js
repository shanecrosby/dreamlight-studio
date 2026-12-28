export const styles = `
:host { display:block; color:var(--primary-text-color,#222); }
ha-card { overflow:hidden; }
h2 { font-size:var(--ha-card-header-font-size,22px); font-weight:500; margin:0; padding:16px 16px 0; color:var(--ha-card-header-color,var(--primary-text-color)); }
h3 { font-size:15px; margin:4px 0 0; }
.body { display:grid; gap:12px; padding:16px; }
.controls { display:grid; grid-template-columns:repeat(auto-fit,minmax(min(100%,190px),1fr)); gap:12px; }
.field { display:grid; gap:5px; min-width:0; font-size:14px; }
.actions { display:flex; flex-wrap:wrap; align-items:end; gap:8px; }
.actions .field { flex:1 1 160px; }
button,select,input { font:inherit; box-sizing:border-box; color:var(--primary-text-color,#222); }
button,select,input[type=text] { padding:8px 10px; min-height:40px; border:1px solid var(--divider-color,#888); border-radius:var(--ha-card-border-radius,8px); background:var(--card-background-color,#fff); }
select,input[type=text] { width:100%; }
button { cursor:pointer; }
button:disabled { opacity:.45; cursor:default; }
button:focus-visible,select:focus-visible,input:focus-visible { outline:2px solid var(--primary-color,#03a9f4); outline-offset:2px; }
.primary { background:var(--primary-color,#03a9f4); color:var(--text-primary-color,#fff); border:0; font-weight:600; }
.range { display:flex; align-items:center; gap:8px; }
.range input { flex:1; min-width:0; accent-color:var(--primary-color,#03a9f4); }
output { min-width:3ch; text-align:right; font-variant-numeric:tabular-nums; }
.swatches { display:flex; flex-wrap:wrap; gap:8px; }
.swatch { width:44px; height:44px; color:#fff; text-shadow:0 1px 3px #000,0 0 3px #000; font-weight:bold; }
.swatch[aria-pressed=true] { outline:2px solid var(--primary-text-color,#222); outline-offset:2px; }
.preview { height:28px; border-radius:6px; border:1px solid var(--divider-color,#888); }
.muted,.status { font-size:12px; color:var(--secondary-text-color,#666); overflow-wrap:anywhere; }
.payload { display:block; font-size:12px; overflow-wrap:anywhere; user-select:all; }
`;
