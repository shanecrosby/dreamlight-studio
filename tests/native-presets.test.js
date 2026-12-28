import test from 'node:test';
import assert from 'node:assert/strict';
import {presetCandidates,readPresetConfig,discoverPresets,createNativePreset,updateNativePreset,deleteNativePreset} from '../src/native-presets.js';
const entity='text.bar', id='dreamlight_studio_test', payload='AckLHh6AAABkAABkACJKADVkAG5kAK5kAPJkAR1k';
const config={id,name:'Rainbow',entities:{[entity]:{state:payload}},icon:'mdi:led-strip-variant'};
const preset={id,name:config.name,payload};
function mock(initial=config){
  const calls=[];
  return {calls,states:{'scene.renamed':{entity_id:'scene.renamed',attributes:{id,friendly_name:'Rainbow'}}},
    async callApi(method,path,data){calls.push({method,path,data});if(method==='GET')return initial;}};
}
test('discover by persistent ID, not entity name',async()=>{
  const hass=mock();
  hass.states['scene.other']={entity_id:'scene.other',attributes:{id:'unrelated'}};
  assert.equal(presetCandidates(hass.states,entity).length,1);
  assert.deepEqual(await discoverPresets(hass,entity),{presets:[{...preset,entityId:'scene.renamed'}],failures:0});
});
test('reject other devices and multi-entity or incompatible scenes',()=>{
  assert.equal(readPresetConfig(config,id,'text.other'),null);
  assert.equal(readPresetConfig({...config,entities:{...config.entities,'light.bar':{state:'on'}}},id,entity),null);
  assert.equal(readPresetConfig({...config,entities:{[entity]:{state:'bad'}}},id,entity),null);
  assert.equal(readPresetConfig({...config,entities:{[entity]:{state:payload,extra:1}}},id,entity),null);
});
test('create uses unique prefixed ID and native scene body',async()=>{
  const hass=mock();
  const a=await createNativePreset(hass,entity,'Rainbow',payload);
  const b=await createNativePreset(hass,entity,'Rainbow',payload);
  assert.match(a.id,/^dreamlight_studio_[a-f0-9]{32}$/);
  assert.notEqual(a.id,b.id);
  assert.deepEqual(hass.calls[0],{method:'POST',path:'config/scene/config/'+a.id,data:{name:'Rainbow',icon:config.icon,entities:config.entities}});
});
test('update validates ownership and preserves configuration',async()=>{
  const hass=mock({...config,metadata:{}});
  await updateNativePreset(hass,entity,preset,'New name',payload);
  assert.equal(hass.calls[0].method,'GET');
  assert.deepEqual(hass.calls[1].data,{...config,metadata:{},name:'New name'});
});
test('delete validates ownership before deletion',async()=>{
  const hass=mock();
  await deleteNativePreset(hass,entity,preset);
  assert.deepEqual(hass.calls.map(c=>c.method),['GET','DELETE']);
});
test('refuse unrelated or externally changed scenes',async()=>{
  const hass=mock({...config,name:'Changed'});
  await assert.rejects(deleteNativePreset(hass,entity,preset),/changed elsewhere/);
  await assert.rejects(updateNativePreset(hass,'text.other',preset,'New',payload),/no longer/);
  await assert.rejects(deleteNativePreset(hass,entity,{...preset,id:'unrelated'}),/Not a Dreamlight/);
  assert.ok(hass.calls.every(c=>c.method==='GET'));
});
test('report configuration API failures without exposing foreign presets',async()=>{
  const hass=mock();
  hass.callApi=async()=>{throw new Error('Forbidden');};
  assert.deepEqual(await discoverPresets(hass,entity),{presets:[],failures:1});
});
