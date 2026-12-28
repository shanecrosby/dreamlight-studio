import { animations } from './animations.js';

function integer(value, min, max, name) {
  if (!Number.isInteger(value) || value < min || value > max)
    throw new RangeError(name + ' must be an integer between ' + min + ' and ' + max);
  return value;
}

export function encodeScene({ animation, speed, brightness, palette, segmented = true, reverse = false, variant = 0 }) {
  const spec = animations[integer(animation, 1, 16, 'animation') - 1];
  integer(speed, 1, 100, 'speed');
  integer(brightness, 1, 100, 'brightness');
  integer(variant, 0, Math.max(0, spec.variants.length - 1), 'variant');
  if (typeof segmented !== 'boolean' || typeof reverse !== 'boolean') throw new TypeError('Flags must be boolean');
  if (!Array.isArray(palette)) throw new TypeError('Palette must be an array');
  integer(palette.length, 1, 8, 'palette length');
  const flags = ((!spec.segmentation || segmented) ? 0x80 : 0) |
    (spec.direction && reverse ? 0x10 : 0) | (variant << 2);
  const bytes = [1, 201, animation, speed, speed, flags, 0, 0, brightness];
  for (const colour of palette) {
    if (!Array.isArray(colour) || colour.length !== 2) throw new TypeError('Expected [hue, saturation]');
    const [hue, saturation] = colour;
    integer(hue, 0, 360, 'hue');
    integer(saturation, 0, 100, 'saturation');
    bytes.push(hue >> 8, hue & 255, saturation);
  }
  return btoa(String.fromCharCode(...bytes));
}

export function decodeScene(payload) {
  if (typeof payload !== 'string' || !/^[A-Za-z0-9+/]+={0,2}$/.test(payload)) throw new TypeError('Invalid Base64');
  const raw = atob(payload);
  if (btoa(raw) !== payload) throw new TypeError('Non-canonical Base64');
  const b = Array.from(raw, c => c.charCodeAt(0));
  if (b.length < 12 || b.length > 33 || (b.length - 9) % 3) throw new RangeError('Invalid scene length');
  if (b[0] !== 1 || b[1] !== 201 || b[6] !== 0 || b[7] !== 0 || b[3] !== b[4]) throw new Error('Unsupported scene header');
  const animation = integer(b[2], 1, 16, 'animation');
  const spec = animations[animation - 1];
  const flags = b[5];
  const palette = [];
  for (let i = 9; i < b.length; i += 3) palette.push([
    integer((b[i] << 8) | b[i+1], 0, 360, 'hue'),
    integer(b[i+2], 0, 100, 'saturation')
  ]);
  const variant = (flags >> 2) & 3;
  const warnings = [];
  if (flags & 0x63) warnings.push('Unknown flags present');
  if (!spec.direction && (flags & 0x10)) warnings.push('Inactive direction flag present');
  if (variant >= Math.max(1, spec.variants.length)) warnings.push('Inactive or unsupported variant flag present');
  if (!spec.segmentation && !(flags & 0x80)) warnings.push('Unexpected default flag');
  return { animation, speed: integer(b[3], 1, 100, 'speed'),
    brightness: integer(b[8], 1, 100, 'brightness'), palette,
    segmented: Boolean(flags & 0x80), reverse: Boolean(flags & 0x10),
    variant, rawFlags: flags, warnings };
}
