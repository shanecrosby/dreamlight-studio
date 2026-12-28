import { animations } from './animations.js';
import { encodeScene, decodeScene } from './protocol.js';
import { installStudioDialogListener } from './dialog.js';
import { normaliseScene, defaultScene, validateConfig, canSelectBuiltin } from './studio-state.js';
import { discoverPresets, createNativePreset, updateNativePreset, deleteNativePreset } from './native-presets.js';
import { styles } from './styles.js';

const el = (tag, text, attrs = {}) => {
  const node = document.createElement(tag);
  if (text != null) node.textContent = text;
  for (const [k,v] of Object.entries(attrs)) node.setAttribute(k,String(v));
  return node;
};
function field(label, control) {
  const wrapper = el('label', null, {class:'field'});
  wrapper.append(el('span',label),control);
  return wrapper;
}
function select(items, value, change) {
  const node = el('select');
  for (const [key,label] of items) node.append(el('option',label,{value:key}));
  node.value = String(value);
  node.addEventListener('change',()=>change(node.value));
  return node;
}
function range(min,max,value,change,kind = '') {
  const row = el('span',null,{class:'range'});
  const input = el('input',null,{type:'range',min,max,step:1});
  input.value = value;
  if (kind) input.classList.add('colour-range',kind);
  const output = el('output',value);
  input.addEventListener('input',()=>{output.textContent=input.value;change(Number(input.value));});
  row.append(input,output);
  return row;
}
function button(label, action, disabled = false) {
  const node = el('button',label,{type:'button'});
  node.disabled = disabled;
  node.addEventListener('click',action);
  return node;
}
const available = state => state && !['unknown','unavailable'].includes(state.state);

export class DreamlightStudioCard extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({mode:'open'});
    this._scene = defaultScene();
    this._selected = 0;
    this._message = '';
    this._busy = false;
    this._presetName = '';
    this._saved = [];
    this._savedChoice = '';
    this._presetBusy = false;
    this._presetSignature = null;
    this._presetRefreshPending = false;
    this._presetGeneration = 0;
    this._debugOpen = false;
  }
  static getConfigForm() {
    return {
      schema:[
        {name:'name',selector:{text:{}}},
        {name:'light_entity',required:true,selector:{entity:{filter:[{domain:'light'}]}}},
        {name:'scene_entity',required:true,selector:{entity:{filter:[{domain:'text'}]}}},
        {name:'preset_entity',selector:{entity:{filter:[{domain:'select'}]}}},
        {name:'scroll',selector:{boolean:{}}}
      ],
      computeLabel:field=>({name:'Card name',light_entity:'Light entity',scene_entity:'Scene text entity',preset_entity:'Built-in scene select (optional)',scroll:'Enable viewport scrolling'}[field.name]),
      computeHelper:field=>field.name==='scroll'?'Enable internal scrolling if your dashboard clips the card. Panel views are detected automatically.':undefined
    };
  }
  connectedCallback() {
    this._onViewportResize=()=>this._updateScroll();
    window.addEventListener('resize',this._onViewportResize);
    window.visualViewport?.addEventListener('resize',this._onViewportResize);
    this._updateScroll();
    requestAnimationFrame(()=>{if(this.isConnected)this._updateScroll();});
  }
  disconnectedCallback() {
    window.removeEventListener('resize',this._onViewportResize);
    window.visualViewport?.removeEventListener('resize',this._onViewportResize);
  }
  _updateScroll() {
    let panel=false;
    for(let node=this;node;node=node.parentElement || node.getRootNode?.().host) {
      if(node.localName==='hui-panel-view') {panel=true;break;}
    }
    const enabled=!this._config?.dialog_mode && (this._config?.scroll===true || panel);
    this.toggleAttribute('viewport-scroll',enabled);
    if(enabled) {
      const viewport=window.visualViewport?.height || window.innerHeight;
      this.style.setProperty('--studio-available-height',Math.max(120,Math.floor(viewport-Math.max(0,this.getBoundingClientRect().top)-12))+'px');
    }
  }
  static getStubConfig() { return {name:'Dreamlight Studio',light_entity:'',scene_entity:''}; }
  setConfig(config) {
    validateConfig(config);
    const changed = !this._config || this._config.scene_entity !== config.scene_entity;
    this._config = {...config};
    if (changed) {
      this._scene = defaultScene();
      this._selected = 0;
      this._initialised = false;
      this._message = '';
      this._presetName = '';
      this._savedChoice = '';
      this._saved = [];
      this._presetSignature = null;
      this._presetGeneration++;
      this._presetRefreshPending = true;
      this._tryInitialise();
    }
    this._render();
    if(this.isConnected)this._updateScroll();
    this._checkPresets();
  }
  set hass(hass) {
    this._hass = hass;
    if (!this._config) return;
    if (this._tryInitialise()) this._render();
    else this._refreshDevice();
    this._checkPresets();
  }
  getCardSize() { return 7; }
  _tryInitialise() {
    if (this._initialised || !this._config) return false;
    const state = this._hass?.states[this._config.scene_entity];
    if (!available(state) || !state.state) return false;
    this._initialised = true;
    try {
      this._loadPayload(state.state);
    } catch (err) {
      this._message = 'Current scene is not a supported custom payload. Editing a default scene instead: ' + err.message;
    }
    return true;
  }
  _loadPayload(payload) {
    const decoded = decodeScene(payload);
    this._scene = normaliseScene(decoded);
    this._selected = 0;
    this._message = decoded.warnings.length ? 'Loaded with warnings; applying will clear unsupported flags: ' + decoded.warnings.join('; ') : 'Scene loaded.';
  }
  _checkPresets() {
    if (!this._hass || !this._config) return;
    // Scene reloads and registry changes invalidate the discovery cache.
    const signature = JSON.stringify(Object.values(this._hass.states || {})
      .filter(s => s.entity_id?.startsWith('scene.') && String(s.attributes?.id || '').startsWith('dreamlight_studio_'))
      .map(s => [s.entity_id,s.attributes.id,s.attributes.friendly_name,s.last_updated]).sort((a,b)=>a[0].localeCompare(b[0])));
    if (signature !== this._presetSignature) {
      this._presetSignature = signature;
      this._presetRefreshPending = true;
    }
    if (this._presetRefreshPending && !this._presetBusy) this._refreshPresets();
  }
  async _refreshPresets() {
    if (!this._hass || this._presetBusy) return;
    this._presetRefreshPending = false;
    this._presetBusy = true;
    const generation = this._presetGeneration;
    this._refreshPresetControls();
    try {
      const result = await discoverPresets(this._hass,this._config.scene_entity);
      if (generation !== this._presetGeneration) return;
      this._saved = result.presets;
      if (!this._saved.some(p=>p.id===this._savedChoice)) this._savedChoice = '';
      if (result.failures) this._setMessage('Some presets could not be read. Check scene configuration permissions and refresh.');
    } catch (err) {
      if (generation === this._presetGeneration) this._setMessage('Preset discovery failed: '+(err?.message || String(err)));
    } finally {
      this._presetBusy = false;
      this._refreshPresetControls();
      this._checkPresets();
    }
  }
  async _presetAction(action) {
    if (this._presetBusy || !this._hass) return;
    const generation = this._presetGeneration;
    const entity = this._config.scene_entity;
    const hass = this._hass;
    const chosen = this._saved.find(p=>p.id===this._savedChoice);
    if (action !== 'create' && !chosen) return;
    if (action === 'delete' && !window.confirm('Delete Home Assistant scene "'+chosen.name+'"? Automations referencing it may stop working.')) return;
    if (action === 'update' && !window.confirm('Replace the saved name and animation for "'+chosen.name+'"?')) return;
    this._presetBusy = true;
    this._refreshPresetControls();
    try {
      if (action === 'create') {
        const result = await createNativePreset(hass,entity,this._presetName,encodeScene(this._scene));
        if (generation === this._presetGeneration) {
          this._savedChoice=result.id;
          this._presetName='';
          this._setMessage('Native scene created. Refresh presets if it has not appeared yet.');
        }
      } else if (action === 'update') {
        await updateNativePreset(hass,entity,chosen,this._presetName,encodeScene(this._scene));
        if (generation === this._presetGeneration) this._setMessage('Native scene updated.');
      } else if (action === 'delete') {
        await deleteNativePreset(hass,entity,chosen);
        if (generation === this._presetGeneration) {
          this._savedChoice='';
          this._presetName='';
          this._setMessage('Native scene deleted.');
        }
      }
    } catch (err) {
      if (generation === this._presetGeneration) this._setMessage('Preset operation failed: '+(err?.message || String(err)));
    } finally {
      this._presetBusy=false;
      this._presetRefreshPending=true;
      this._refreshPresetControls();
      this._checkPresets();
    }
  }
  _refreshPresetControls() {
    if (!this._savedSelect) return;
    const chosen = this._saved.find(p=>p.id===this._savedChoice);
    const signature=JSON.stringify(this._saved.map(p=>[p.id,p.name]));
    if (this._savedOptionsSignature!==signature) {
      this._savedSelect.replaceChildren(el('option','Choose saved preset',{value:''}));
      for (const p of this._saved) this._savedSelect.append(el('option',p.name,{value:p.id}));
      this._savedOptionsSignature=signature;
    }
    this._savedSelect.value=chosen?.id || '';
    this._savedSelect.disabled=this._presetBusy;
    if (this._nameInput.value!==this._presetName) this._nameInput.value=this._presetName;
    this._nameInput.disabled=this._presetBusy;
    this._createPresetButton.disabled=this._presetBusy || !this._hass || !this._presetName.trim();
    this._updatePresetButton.disabled=this._presetBusy || !chosen || !this._presetName.trim();
    this._deletePresetButton.disabled=this._presetBusy || !chosen;
    this._loadPresetButton.disabled=this._presetBusy || !chosen;
    this._activatePresetButton.disabled=this._presetBusy || this._busy || !chosen || !this._hass?.states[chosen.entityId];
    this._refreshPresetButton.disabled=this._presetBusy || !this._hass;
  }
  _setMessage(message) {
    this._message = message;
    if (this._status) this._status.textContent = message;
  }
  async _call(domain,service,data) {
    if (this._busy || !this._hass) return;
    this._busy = true;
    this._refreshDevice();
    try {
      await this._hass.callService(domain,service,data);
      this._setMessage('Command sent to Home Assistant. Check the physical light.');
    } catch (err) { this._setMessage('Command failed: ' + (err?.message || String(err))); }
    finally { this._busy = false; this._refreshDevice(); }
  }
  _apply() {
    try {
      const state = this._hass?.states[this._config.scene_entity];
      if (!available(state)) throw new Error('Scene entity unavailable');
      const value = encodeScene(this._scene);
      const {min,max} = state.attributes || {};
      if ((typeof min === 'number' && value.length < min) || (typeof max === 'number' && value.length > max))
        throw new Error('Encoded scene exceeds text entity limits');
      this._call('text','set_value',{entity_id:this._config.scene_entity,value});
    } catch (err) { this._setMessage(err.message); }
  }
  _refreshDevice() {
    if (!this._power) return;
    this._refreshPresetControls();
    const states = this._hass?.states || {};
    const light = states[this._config.light_entity];
    const scene = states[this._config.scene_entity];
    const preset = states[this._config.preset_entity];
    this._power.textContent = light?.state === 'on' ? 'Turn off' : 'Turn on';
    this._power.disabled = this._busy || !available(light);
    this._applyButton.disabled = this._busy || !available(scene);
    this._loadButton.disabled = !available(scene);
    this._deviceStatus.textContent = 'Light: ' + (light?.state || 'missing') + ' · Scene: ' + (available(scene) ? 'available' : scene?.state || 'missing');
    if (this._builtin) {
      const opts = Array.isArray(preset?.attributes?.options) ? preset.attributes.options : [];
      const signature = JSON.stringify(opts);
      if (this._builtinSignature !== signature) {
        this._builtin.replaceChildren(el('option','Choose built-in scene',{value:''}));
        for (const name of opts) this._builtin.append(el('option',name,{value:name}));
        this._builtinSignature = signature;
      }
      const selected = opts.includes(preset?.state) ? preset.state : '';
      if (this._builtin.value !== selected) this._builtin.value = selected;
      this._builtin.disabled = !canSelectBuiltin(preset,this._busy);
    }
  }
  _updatePreview() {
    const palette = this._scene.palette;
    const colour = ([h,s]) => 'hsl('+h+', '+s+'%, 50%)';
    this._preview.style.background = palette.length === 1 ? colour(palette[0]) :
      'linear-gradient(90deg,' + palette.map(colour).join(',') + ')';
    this._preview.style.opacity = String(this._scene.brightness/100);
    this._swatches.forEach((node,i)=>{node.style.background=colour(palette[i]);});
    this._payload.textContent = encodeScene(this._scene);
    this._saturationTrack.style.setProperty('--selected-hue', 'hsl('+palette[this._selected][0]+', 100%, 50%)');
  }
  _render() {
    if (!this._config) return;
    const root = this.shadowRoot;
    const scene = this._scene;
    const spec = animations[scene.animation-1];
    // Keep the themed ha-card and stylesheet mounted across editor changes.
    // Replacing the themed host on every load can lose theme-specific styling.
    if (!this._card) {
      this._card = el('ha-card');
      this._heading = el('h2');
      this._body = el('div',null,{class:'body'});
      this._card.append(this._heading,this._body);
      root.replaceChildren(el('style',styles),this._card);
    }
    this._heading.textContent=this._config.name || 'Dreamlight Studio';
    this._heading.hidden=Boolean(this._config.dialog_mode);
    this.toggleAttribute('dialog-mode',Boolean(this._config.dialog_mode));
    const body=this._body;
    body.replaceChildren();
    this._deviceStatus = el('div',null,{class:'muted'});
    this._power = button('Turn on',()=>{
      const light = this._hass?.states[this._config.light_entity];
      if (available(light)) this._call('light',light.state==='on'?'turn_off':'turn_on',{entity_id:this._config.light_entity});
    });
    this._loadButton = button('Load current scene',()=>{
      try {this._loadPayload(this._hass.states[this._config.scene_entity].state);this._render();}
      catch(err){this._setMessage('Cannot decode current scene: '+err.message);}
    });
    const top = el('div',null,{class:'actions'});
    top.append(this._power,this._loadButton);
    const header=el('div',null,{class:'device-header'});
    header.append(this._deviceStatus,top);
    body.append(header);
    const editor=el('section',null,{class:'section','aria-label':'Animation editor'});
    editor.append(el('h3','Animation settings'));
    body.append(editor);
    const controls = el('div',null,{class:'controls'});
    controls.append(field('Animation',select(animations.map(a=>[a.id,a.name]),scene.animation,value=>{
      this._scene = normaliseScene({...scene,animation:Number(value),variant:0,reverse:false,segmented:true});
      this._render();
    })));
    if (spec.segmentation) controls.append(field('Paragraph',select([['0','Paragraph'],['1','Segmented']],Number(scene.segmented),value=>{scene.segmented=value==='1';this._updatePreview();})));
    if (spec.direction) controls.append(field('Direction',select([['0','Positive'],['1','Reverse']],Number(scene.reverse),value=>{scene.reverse=value==='1';this._updatePreview();})));
    if (spec.variants.length) controls.append(field('Variant',select(spec.variants.map((name,i)=>[i,name]),scene.variant,value=>{scene.variant=Number(value);this._updatePreview();})));
    controls.append(field('Speed (%)',range(1,100,scene.speed,value=>{scene.speed=value;this._updatePreview();})),
      field('Brightness (%)',range(1,100,scene.brightness,value=>{scene.brightness=value;this._updatePreview();})));
    editor.append(controls,el('h3','Colour palette'));
    const swatches = el('div',null,{class:'swatches'});
    this._swatches = scene.palette.map((_,i)=>{
      const node = button(String(i+1),()=>{this._selected=i;this._render();});
      node.className='swatch';
      node.setAttribute('aria-label','Edit colour '+(i+1));
      node.setAttribute('aria-pressed',String(i===this._selected));
      swatches.append(node);
      return node;
    });
    swatches.append(button('+',()=>{scene.palette.push([180,100]);this._selected=scene.palette.length-1;this._render();},scene.palette.length>=8));
    editor.append(swatches);
    const i = this._selected;
    const edit = el('div',null,{class:'controls'});
    const hue=range(0,360,scene.palette[i][0],value=>{scene.palette[i][0]=value;this._updatePreview();},'hue');
    const saturation=range(0,100,scene.palette[i][1],value=>{scene.palette[i][1]=value;this._updatePreview();},'saturation');
    this._saturationTrack=saturation.querySelector('input');
    edit.append(field('Hue (°)',hue),field('Saturation (%)',saturation));
    const reorder = el('div',null,{class:'actions'});
    const move = offset => {
      const next=i+offset;
      [scene.palette[i],scene.palette[next]]=[scene.palette[next],scene.palette[i]];
      this._selected=next;this._render();
    };
    reorder.append(button('Move left',()=>move(-1),i===0),button('Move right',()=>move(1),i===scene.palette.length-1),
      button('Remove colour',()=>{scene.palette.splice(i,1);this._selected=Math.min(i,scene.palette.length-1);this._render();},scene.palette.length===1));
    editor.append(edit,reorder,el('div','Palette preview (not an animation simulation)',{class:'muted'}));
    this._preview = el('div',null,{class:'preview','aria-label':'Approximate palette preview'});
    this._payload = el('code',null,{class:'payload'});
    this._applyButton = button('Preview on light',()=>this._apply());
    this._applyButton.className='primary';
    const debug=el('details',null,{class:'debug'});
    debug.open=this._debugOpen;
    debug.append(el('summary','Advanced · Base64 payload'),this._payload);
    debug.addEventListener('toggle',()=>{this._debugOpen=debug.open;});
    editor.append(this._preview,this._applyButton,debug);
    this._builtin = null;
    this._builtinSignature = null;
    if (this._config.preset_entity) {
      this._builtin = select([], '', option=>{
        if (option) this._call('select','select_option',{entity_id:this._config.preset_entity,option});
      });
      editor.append(field('Built-in scene',this._builtin));
    }
    const presets=el('section',null,{class:'section presets','aria-label':'Saved scenes'});
    presets.append(el('h3','Saved Home Assistant scenes'));
    body.append(presets);
    this._nameInput = el('input',null,{type:'text',placeholder:'Preset name',maxlength:80});
    this._nameInput.value=this._presetName;
    this._nameInput.addEventListener('input',()=>{this._presetName=this._nameInput.value;this._refreshPresetControls();});
    const save = el('div',null,{class:'actions'});
    this._createPresetButton=button('Save new',()=>this._presetAction('create'));
    this._updatePresetButton=button('Update selected',()=>this._presetAction('update'));
    save.append(field('Name',this._nameInput),this._createPresetButton,this._updatePresetButton);
    this._savedSelect = select([], '', value=>{
      this._savedChoice=value;
      this._presetName=this._saved.find(p=>p.id===value)?.name || '';
      this._refreshPresetControls();
    });
    this._savedOptionsSignature=null;
    const manage = el('div',null,{class:'actions'});
    this._loadPresetButton=button('Load for editing',()=>{
      const chosen=this._saved.find(p=>p.id===this._savedChoice);
      if (!chosen) return;
      try {this._loadPayload(chosen.payload);this._presetName=chosen.name;this._render();}
      catch(err){this._setMessage('Invalid saved scene: '+err.message);}
    });
    this._activatePresetButton=button('Activate',()=>{
      const chosen=this._saved.find(p=>p.id===this._savedChoice);
      if (chosen && this._hass?.states[chosen.entityId]?.attributes?.id===chosen.id)
        this._call('scene','turn_on',{entity_id:chosen.entityId});
      else this._setMessage('Scene changed. Refresh presets before activation.');
    });
    this._deletePresetButton=button('Delete',()=>this._presetAction('delete'));
    this._refreshPresetButton=button('Refresh presets',()=>{this._presetRefreshPending=true;this._checkPresets();});
    manage.append(this._loadPresetButton,this._activatePresetButton,this._deletePresetButton,this._refreshPresetButton);
    this._status=el('div',this._message,{class:'status',role:'status','aria-live':'polite'});
    presets.append(field('Preset',this._savedSelect),manage,save,
      el('div','Presets are shared native scenes. Configuration access may require administrator permissions.',{class:'muted'}),this._status);
    this._updatePreview();
    this._refreshDevice();
  }
}
if (!customElements.get('dreamlight-studio-card')) customElements.define('dreamlight-studio-card',DreamlightStudioCard);
installStudioDialogListener();
window.customCards = window.customCards || [];
if (!window.customCards.some(c=>c.type==='dreamlight-studio-card')) window.customCards.push({
  type:'dreamlight-studio-card',name:'Dreamlight Studio',description:'Edit compatible Tuya Dreamlight scenes locally.',preview:false
});
