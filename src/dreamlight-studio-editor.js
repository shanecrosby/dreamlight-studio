export class DreamlightStudioEditor extends HTMLElement {
  constructor(){super();this.attachShadow({mode:'open'});this._config={};}
  setConfig(config){this._config={...config};this._render();}
  set hass(hass){
    this._hass=hass;
    if (!this.shadowRoot.firstChild) this._render();
    else this._updateLists();
  }
  _updateLists(){
    const states=Object.keys(this._hass?.states || {});
    for (const list of this.shadowRoot.querySelectorAll('datalist')) {
      const ids=states.filter(id=>id.startsWith(list.dataset.domain+'.')).sort();
      const signature=ids.join('|');
      if(list.dataset.signature===signature) continue;
      list.dataset.signature=signature;
      list.replaceChildren(...ids.map(id=>{const option=document.createElement('option');option.value=id;return option;}));
    }
  }
  _render(){
    const root=this.shadowRoot;
    const style=document.createElement('style');
    style.textContent=':host{display:block;color:var(--primary-text-color)} label{display:grid;gap:5px;margin:12px 0} input{font:inherit;padding:10px;border:1px solid var(--divider-color,#888);border-radius:5px;background:var(--card-background-color,#fff);color:inherit}';
    root.replaceChildren(style);
    for(const [key,label,domain] of [['name','Card name',''],['light_entity','Light entity','light'],['scene_entity','Scene text entity','text'],['preset_entity','Built-in scene select (optional)','select']]){
      const wrapper=document.createElement('label');
      const title=document.createElement('span');title.textContent=label;
      const input=document.createElement('input');input.value=this._config[key] || '';
      if(domain){
        const list=document.createElement('datalist');list.id='entities-'+domain;list.dataset.domain=domain;
        input.setAttribute('list',list.id);wrapper.append(list);
      }
      input.addEventListener('change',()=>{
        const config={...this._config,[key]:input.value.trim()};
        if(!config[key]) delete config[key];
        this._config=config;
        this.dispatchEvent(new CustomEvent('config-changed',{detail:{config},bubbles:true,composed:true}));
      });
      wrapper.append(title,input);root.append(wrapper);
    }
    this._updateLists();
  }
}
