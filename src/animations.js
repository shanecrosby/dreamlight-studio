const definitions = [
  ['Gradient', true], ['Jump', true], ['Breathe', true], ['Flashing', true],
  ['Meteor', false, true, ['Meteor','Meteor Shower','Magic Meteor']],
  ['PileUp', true, true], ['Falling', true, true], ['Follow', false, true],
  ['Flutter', false, true], ['Flowing', false, true], ['Rainbow', false, true],
  ['Flash', true], ['Rebound', false, false, ['Rebound','Magic Rebound']],
  ['Shuttle'], ['Random'], ['Switch', false, false, ['Meanwhile','Staggered']]
];
export const animations = Object.freeze(definitions.map(([name, segmentation = false, direction = false, variants = []], i) =>
  Object.freeze({ id: i + 1, name, segmentation, direction, variants: Object.freeze(variants) })
));
