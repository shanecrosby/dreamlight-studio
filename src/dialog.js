import { validateConfig } from './studio-state.js';

export function popupConfig(detail) {
  if (!detail || !Object.prototype.hasOwnProperty.call(detail,'dreamlight_studio')) return null;
  const input=detail.dreamlight_studio;
  if (!input || typeof input !== 'object' || Array.isArray(input)) throw new Error('Dreamlight Studio action requires a configuration object');
  const config={type:'custom:dreamlight-studio-card',light_entity:input.light_entity,scene_entity:input.scene_entity};
  if(input.preset_entity) config.preset_entity=input.preset_entity;
  if(input.name) config.name=input.name;
  validateConfig(config);
  return config;
}

function popupNotice(message) {
  const root=document.querySelector('home-assistant');
  if(root) root.dispatchEvent(new CustomEvent('hass-notification',{detail:{message},bubbles:true,composed:true}));
  else console.error(message);
}

let activePopup=null;
export function openStudioDialog(config,trigger) {
  validateConfig(config);
  const root=document.querySelector('home-assistant');
  if(!root?.hass) throw new Error('Home Assistant is not ready');
  // Use the browser's modal top layer, so dashboard clipping and z-index do not hide the editor.
  const dialog=document.createElement('dialog');
  if(typeof dialog.showModal!=='function') throw new Error('This browser does not support native modal dialogs. Use the standalone Dreamlight Studio card instead.');
  if(activePopup) activePopup.close();
  const origin=trigger instanceof Element ? trigger : root;
  const theme=getComputedStyle(origin);
  // The modal is mounted outside Lovelace's shadow tree. Preserve typography
  // as well as custom properties rather than inheriting the document body.
  const rootTheme=getComputedStyle(root);
  const family=theme.getPropertyValue('--primary-font-family').trim() ||
    rootTheme.getPropertyValue('--primary-font-family').trim() || theme.fontFamily || rootTheme.fontFamily;
  dialog.style.setProperty('--studio-dialog-font',family || 'sans-serif');
  dialog.style.fontFamily=family || 'sans-serif';
  // Use the browser's native control palette appropriate to the active HA theme.
  if(typeof root.hass.themes?.darkMode==='boolean')
    dialog.style.colorScheme=root.hass.themes.darkMode ? 'dark' : 'light';
  for(let i=0;i<theme.length;i++){
    const key=theme[i];
    if(key.startsWith('--')) dialog.style.setProperty(key,theme.getPropertyValue(key));
  }
  // Explicitly copy essential variables on browsers that do not enumerate custom properties.
  for(const key of ['--primary-text-color','--secondary-text-color','--primary-color','--text-primary-color','--card-background-color','--secondary-background-color','--ha-card-background','--ha-card-border-radius','--ha-card-header-color','--ha-card-header-font-size','--divider-color','--primary-font-family','--ha-font-family-body','--ha-font-family-heading','--paper-font-common-base_-_font-family','--ha-card-header-font-family','--ha-card-header-font-weight','--dialog-background-color','--disabled-text-color','--ha-card-border-color','--ha-card-border-width','--ha-card-box-shadow']){
    const value=theme.getPropertyValue(key) || rootTheme.getPropertyValue(key);
    if(value.trim()) dialog.style.setProperty(key,value);
  }
  const style=document.createElement('style');
  style.textContent=`
    dialog.dreamlight-studio-modal { box-sizing:border-box; border:var(--ha-card-border-width,1px) solid var(--ha-card-border-color,var(--divider-color,#888)); border-radius:var(--ha-card-border-radius,12px); padding:0; width:min(780px,calc(100vw - 24px)); max-width:calc(100vw - 24px); max-height:calc(100vh - 24px); max-height:calc(100dvh - 24px); color:var(--primary-text-color,#222); background:var(--dialog-background-color,var(--ha-card-background,var(--card-background-color,#fff))); font-family:var(--studio-dialog-font,sans-serif); font-size:14px; line-height:1.5; box-shadow:var(--ha-card-box-shadow,0 8px 32px rgba(0,0,0,.3)); overflow:hidden; }
    dialog.dreamlight-studio-modal::backdrop { background:rgba(0,0,0,.55); }
    dialog.dreamlight-studio-modal[open] { display:flex; flex-direction:column; }
    .dreamlight-modal-header { display:flex; align-items:center; justify-content:space-between; gap:12px; padding:12px 16px; border-bottom:1px solid var(--divider-color,#888); flex:none; }
    .dreamlight-modal-title { font-family:var(--ha-card-header-font-family,var(--ha-font-family-heading,var(--studio-dialog-font,sans-serif))); font-size:var(--ha-card-header-font-size,22px); font-weight:var(--ha-card-header-font-weight,500); color:var(--ha-card-header-color,var(--primary-text-color,#222)); margin:0; min-width:0; overflow-wrap:anywhere; }
    .dreamlight-modal-close { font:inherit; color:inherit; background:var(--secondary-background-color,var(--card-background-color,transparent)); border:1px solid var(--secondary-text-color,#888); border-radius:6px; min-width:44px; min-height:44px; padding:8px 12px; flex:none; cursor:pointer; }
    .dreamlight-modal-close:hover { box-shadow:inset 0 0 0 1px currentColor; }
    .dreamlight-modal-close:focus-visible { outline:2px solid var(--primary-color,#03a9f4); outline-offset:2px; }
    .dreamlight-modal-content { overflow:auto; min-height:0; overscroll-behavior:contain; -webkit-overflow-scrolling:touch; }
    @media(max-width:480px) { dialog.dreamlight-studio-modal { width:calc(100vw - 12px); max-width:calc(100vw - 12px); max-height:calc(100vh - 12px); max-height:calc(100dvh - 12px); } }
  `;
  dialog.className='dreamlight-studio-modal';
  dialog.setAttribute('aria-labelledby','dreamlight-modal-title');
  const header=document.createElement('div');header.className='dreamlight-modal-header';
  const title=document.createElement('h2');title.className='dreamlight-modal-title';title.id='dreamlight-modal-title';title.textContent=config.name || 'Dreamlight Studio';
  const close=document.createElement('button');close.type='button';close.className='dreamlight-modal-close';close.textContent='Close';close.setAttribute('autofocus','');close.addEventListener('click',()=>dialog.close());
  header.append(title,close);
  const content=document.createElement('div');content.className='dreamlight-modal-content';
  const card=document.createElement('dreamlight-studio-card');
  card.setConfig({...config,dialog_mode:true});
  card.hass=root.hass;
  content.append(card);
  dialog.append(style,header,content);
  let timer;
  const cleanup=()=>{
    clearInterval(timer);
    dialog.remove();
    if(activePopup===dialog) activePopup=null;
  };
  dialog.addEventListener('close',cleanup,{once:true});
  document.body.append(dialog);
  try { dialog.showModal(); }
  catch(err){cleanup();throw err;}
  activePopup=dialog;
  // HA replaces the hass snapshot. Refresh only while the modal is open.
  let previous=root.hass;
  timer=setInterval(()=>{
    if(!dialog.isConnected || !dialog.open || !root.isConnected){cleanup();return;}
    const hass=root.hass;
    if(hass && hass!==previous){previous=hass;card.hass=hass;}
    // Some frontend versions retain the same hass object while states change.
    else if(hass) card.hass=hass;
  },500);
  return dialog;
}

export function installStudioDialogListener() {
  if(window.__dreamlightStudioDialogListener) return;
  window.__dreamlightStudioDialogListener=true;
  window.addEventListener('ll-custom',event=>{
    try {
      const config=popupConfig(event.detail);
      if(config) openStudioDialog(config,event.composedPath?.()[0] || event.target);
    } catch(err){popupNotice('Dreamlight Studio: '+(err?.message || String(err)));}
  });
}
