import { animations } from './animations.js';
import { encodeScene, decodeScene } from './protocol.js';
import { DreamlightStudioEditor } from './dreamlight-studio-editor.js';
import { normaliseScene, defaultScene, validateConfig, presetKey } from './studio-state.js';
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
function range(min,max,value,change) {
  const row = el('span',null,{class:'range'});
  const input = el('input',null,{type:'range',min,max,step:1});
  input.value = value;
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
  }
  static getConfigElement() { return document.createElement('dreamlight-studio-editor'); }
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
      this._readPresets();
      this._tryInitialise();
    }
    this._render();
  }
  set hass(hass) {
    this._hass = hass;
    if (!this._config) return;
    if (this._tryInitialise()) this._render();
    else this._refreshDevice();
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
  _readPresets() {
    this._saved = [];
    try {
      const data = JSON.parse(localStorage.getItem(presetKey(this._config)) || '[]');
      if (!Array.isArray(data)) throw new Error('Invalid preset store');
      this._saved = data.filter(p => p && typeof p.name === 'string' && typeof p.payload === 'string');
    } catch (err) { this._message = 'Could not read browser presets: ' + err.message; }
  }
  _writePresets(next) {
    try {
      localStorage.setItem(presetKey(this._config),JSON.stringify(next));
      this._saved = next;
      return true;
    } catch (err) { this._message = 'Could not save browser presets: ' + err.message; return false; }
  }
  _savePreset() {
    const name = this._presetName.trim();
    if (!name) { this._setMessage('Enter a preset name first.'); return; }
    try {
      const payload = encodeScene(this._scene);
      if (this._saved.some(p => p.name === name)) { this._setMessage('That name already exists. Choose a different name or delete the old preset.'); return; }
      if (this._writePresets([...this._saved,{name,payload}])) {
        this._savedChoice = name;
        this._presetName = '';
        this._message = 'Preset saved in this browser.';
      }
    } catch (err) { this._message = err.message; }
    this._render();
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
      this._builtin.value = opts.includes(preset?.state) ? preset.state : '';
      this._builtin.disabled = this._busy || !available(preset) || !opts.length;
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
  }
  _render() {
    if (!this._config) return;
    const root = this.shadowRoot;
    const scene = this._scene;
    const spec = animations[scene.animation-1];
    const card = el('ha-card');
    card.append(el('h2',this._config.name || 'Dreamlight Studio'));
    const body = el('div',null,{class:'body'});
    card.append(body);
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
    body.append(this._deviceStatus,top);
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
    body.append(controls,el('h3','Colour palette'));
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
    body.append(swatches);
    const i = this._selected;
    const edit = el('div',null,{class:'controls'});
    edit.append(field('Hue (°)',range(0,360,scene.palette[i][0],value=>{scene.palette[i][0]=value;this._updatePreview();})),
      field('Saturation (%)',range(0,100,scene.palette[i][1],value=>{scene.palette[i][1]=value;this._updatePreview();})));
    const reorder = el('div',null,{class:'actions'});
    const move = offset => {
      const next=i+offset;
      [scene.palette[i],scene.palette[next]]=[scene.palette[next],scene.palette[i]];
      this._selected=next;this._render();
    };
    reorder.append(button('Move left',()=>move(-1),i===0),button('Move right',()=>move(1),i===scene.palette.length-1),
      button('Remove colour',()=>{scene.palette.splice(i,1);this._selected=Math.min(i,scene.palette.length-1);this._render();},scene.palette.length===1));
    body.append(edit,reorder,el('div','Palette preview (not an animation simulation)',{class:'muted'}));
    this._preview = el('div',null,{class:'preview','aria-label':'Approximate palette preview'});
    this._payload = el('code',null,{class:'payload'});
    this._applyButton = button('Preview on light',()=>this._apply());
    this._applyButton.className='primary';
    body.append(this._preview,this._payload,this._applyButton);
    this._builtin = null;
    this._builtinSignature = null;
    if (this._config.preset_entity) {
      this._builtin = select([], '', option=>{
        if (option) this._call('select','select_option',{entity_id:this._config.preset_entity,option});
      });
      body.append(field('Built-in scene',this._builtin));
    }
    body.append(el('h3','Saved presets (this browser)'));
    const name = el('input',null,{type:'text',placeholder:'Preset name',maxlength:80});
    name.value=this._presetName;
    name.addEventListener('input',()=>{this._presetName=name.value;});
    const save = el('div',null,{class:'actions'});
    save.append(field('Name',name),button('Save',()=>this._savePreset()));
    const saved = select([['','Choose saved preset'],...this._saved.map(p=>[p.name,p.name])],this._savedChoice,value=>{this._savedChoice=value;this._render();});
    const manage = el('div',null,{class:'actions'});
    const chosen = this._saved.find(p=>p.name===this._savedChoice);
    manage.append(field('Preset',saved),button('Load',()=>{
      try {this._loadPayload(chosen.payload);this._render();}
      catch(err){this._setMessage('Invalid saved scene: '+err.message);}
    },!chosen),button('Delete',()=>{
      if(this._writePresets(this._saved.filter(p=>p.name!==this._savedChoice))) {this._savedChoice='';this._message='Preset deleted.';}
      this._render();
    },!chosen));
    this._status=el('div',this._message,{class:'status',role:'status','aria-live':'polite'});
    body.append(save,manage,this._status);
    const style=el('style',styles);
    root.replaceChildren(style,card);
    this._updatePreview();
    this._refreshDevice();
  }
}
if (!customElements.get('dreamlight-studio-editor')) customElements.define('dreamlight-studio-editor',DreamlightStudioEditor);
if (!customElements.get('dreamlight-studio-card')) customElements.define('dreamlight-studio-card',DreamlightStudioCard);
window.customCards = window.customCards || [];
if (!window.customCards.some(c=>c.type==='dreamlight-studio-card')) window.customCards.push({
  type:'dreamlight-studio-card',name:'Dreamlight Studio',description:'Edit compatible Tuya Dreamlight scenes locally.',preview:false
});
