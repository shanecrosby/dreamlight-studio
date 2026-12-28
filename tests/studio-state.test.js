import test from 'node:test';
import assert from 'node:assert/strict';
import {defaultScene,normaliseScene,validateConfig,presetKey} from '../src/studio-state.js';
import {encodeScene,decodeScene} from '../src/protocol.js';
test('defaults reproduce original rainbow',()=>assert.equal(encodeScene(defaultScene()),'AckLHh6AAABkAABkACJKADVkAG5kAK5kAPJkAR1k'));
test('defaults do not share palette references',()=>{
  const a=defaultScene();a.palette[0][0]=100;
  assert.equal(defaultScene().palette[0][0],0);
});
test('normalises hidden flags from captured Gradient',()=>{
  const scene=normaliseScene(decodeScene('AckBHh4YAABkAABkACJKADVkAG5kAK5kAPJkAR1k'));
  assert.equal(encodeScene(scene),'AckBHh4AAABkAABkACJKADVkAG5kAK5kAPJkAR1k');
});
test('retains supported Meteor flags',()=>{
  const value='AckFHh6YAABkAABkACJKADVkAG5kAK5kAPJkAR1k';
  assert.equal(encodeScene(normaliseScene(decodeScene(value))),value);
});
test('config validates entity domains and optional preset',()=>{
  const cfg={light_entity:'light.bar',scene_entity:'text.bar'};
  assert.doesNotThrow(()=>validateConfig(cfg));
  assert.doesNotThrow(()=>validateConfig({...cfg,preset_entity:'select.bar'}));
  assert.throws(()=>validateConfig({...cfg,scene_entity:'select.bar'}));
  assert.throws(()=>validateConfig({...cfg,preset_entity:'text.bar'}));
  assert.equal(presetKey(cfg),'dreamlight-studio:v1:text.bar');
});
