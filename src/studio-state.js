import { animations } from './animations.js';

export function defaultScene() {
  return {animation:11,speed:30,brightness:100,segmented:true,reverse:false,variant:0,
    palette:[[0,100],[34,74],[53,100],[110,100],[174,100],[242,100],[285,100]]};
}
export function normaliseScene(scene) {
  const spec=animations[scene.animation-1];
  if (!spec) throw new RangeError('Unknown animation');
  return {animation:scene.animation,speed:scene.speed,brightness:scene.brightness,
    palette:scene.palette.map(c=>[...c]),
    segmented:spec.segmentation ? Boolean(scene.segmented) : true,
    reverse:spec.direction ? Boolean(scene.reverse) : false,
    variant:Number.isInteger(scene.variant) && scene.variant>=0 && scene.variant<spec.variants.length ? scene.variant : 0};
}
export function validateConfig(config) {
  if (!config || !/^light\.[a-z0-9_]+$/.test(config.light_entity || ''))
    throw new Error('Configure a light_entity (light.*)');
  if (!/^text\.[a-z0-9_]+$/.test(config.scene_entity || ''))
    throw new Error('Configure a scene_entity (text.*)');
  if (config.preset_entity && !/^select\.[a-z0-9_]+$/.test(config.preset_entity))
    throw new Error('preset_entity must be a select entity');
}

// A select can have no matching current option while still accepting commands.
export function canSelectBuiltin(preset, busy = false) {
  return !busy && !!preset && preset.state !== 'unavailable' &&
    Array.isArray(preset.attributes?.options) && preset.attributes.options.length > 0;
}
