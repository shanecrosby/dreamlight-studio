import { decodeScene } from './protocol.js';

const prefix = 'dreamlight_studio_';
function pathFor(id) {
  if (typeof id !== 'string' || !/^dreamlight_studio_[a-z0-9_]+$/.test(id)) throw new Error('Not a Dreamlight Studio scene ID');
  return 'config/scene/config/' + id;
}
export function presetCandidates(states, entity) {
  return Object.values(states || {}).filter(s => s.entity_id?.startsWith('scene.') &&
    typeof s.attributes?.id === 'string' && /^dreamlight_studio_[a-z0-9_]+$/.test(s.attributes.id) &&
    (!Array.isArray(s.attributes.entity_id) || s.attributes.entity_id.includes(entity)))
    .map(s => ({id:s.attributes.id, entityId:s.entity_id, name:s.attributes.friendly_name || s.entity_id}));
}
export function readPresetConfig(config, id, entity) {
  if (!config || config.id !== id || !config.entities || Object.keys(config.entities).length !== 1 ||
      !Object.prototype.hasOwnProperty.call(config.entities,entity)) return null;
  const value = config.entities[entity];
  // Do not manage scenes with extra state attributes or unsupported payloads.
  if (!value || typeof value !== 'object' || Object.keys(value).length !== 1 || typeof value.state !== 'string') return null;
  try { decodeScene(value.state); } catch { return null; }
  if (typeof config.name !== 'string') return null;
  return {id,name:config.name,payload:value.state};
}
export async function discoverPresets(hass, entity) {
  const candidates = presetCandidates(hass.states,entity);
  const results = await Promise.allSettled(candidates.map(async candidate => {
    const config = await hass.callApi('GET',pathFor(candidate.id));
    const preset = readPresetConfig(config,candidate.id,entity);
    return preset && {...preset,entityId:candidate.entityId};
  }));
  return {presets:results.filter(r=>r.status==='fulfilled' && r.value).map(r=>r.value)
    .sort((a,b)=>a.name.localeCompare(b.name)), failures:results.filter(r=>r.status==='rejected').length};
}
function configFor(entity,name,payload) {
  if (!/^text\.[a-z0-9_]+$/.test(entity)) throw new Error('Invalid scene text entity');
  name=name.trim();
  if (!name || name.length>80) throw new Error('Preset name must contain 1–80 characters');
  decodeScene(payload);
  return {name,icon:'mdi:led-strip-variant',entities:{[entity]:{state:payload}}};
}
async function verifyOwned(hass,entity,preset) {
  const config=await hass.callApi('GET',pathFor(preset.id));
  const actual=readPresetConfig(config,preset.id,entity);
  if (!actual) throw new Error('Scene is no longer a compatible preset for this device');
  if (actual.name!==preset.name || actual.payload!==preset.payload) throw new Error('Preset changed elsewhere. Refresh before editing.');
  return config;
}
export async function createNativePreset(hass,entity,name,payload) {
  const config=configFor(entity,name,payload);
  // Random 128-bit ID; do not derive from a mutable name or entity ID.
  const id=prefix+Array.from(crypto.getRandomValues(new Uint8Array(16)),n=>n.toString(16).padStart(2,'0')).join('');
  await hass.callApi('POST',pathFor(id),config);
  return {id,name:config.name,payload};
}
export async function updateNativePreset(hass,entity,preset,name,payload) {
  const next=configFor(entity,name,payload);
  const previous=await verifyOwned(hass,entity,preset);
  await hass.callApi('POST',pathFor(preset.id),{...previous,...next,icon:previous.icon || next.icon});
}
export async function deleteNativePreset(hass,entity,preset) {
  await verifyOwned(hass,entity,preset);
  await hass.callApi('DELETE',pathFor(preset.id));
}
