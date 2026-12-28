import test from 'node:test';
import assert from 'node:assert/strict';
import {popupConfig} from '../src/dialog.js';
const cfg={light_entity:'light.bar',scene_entity:'text.bar',preset_entity:'select.bar',name:'Bar'};
test('ignores unrelated custom actions',()=>{
  assert.equal(popupConfig(undefined),null);
  assert.equal(popupConfig({browser_mod:{service:'popup'}}),null);
});
test('extracts configuration without mutating frozen action data',()=>{
  const detail=Object.freeze({action:'fire-dom-event',dreamlight_studio:Object.freeze({...cfg,dialog_mode:false})});
  assert.deepEqual(popupConfig(detail),{type:'custom:dreamlight-studio-card',...cfg});
});
test('rejects invalid entity domains and malformed action',()=>{
  assert.throws(()=>popupConfig({dreamlight_studio:null}));
  assert.throws(()=>popupConfig({dreamlight_studio:{...cfg,scene_entity:'select.bar'}}));
});
test('optional preset is omitted',()=>{
  assert.deepEqual(popupConfig({dreamlight_studio:{light_entity:'light.bar',scene_entity:'text.bar'}}),{type:'custom:dreamlight-studio-card',light_entity:'light.bar',scene_entity:'text.bar'});
});
