import test from 'node:test';
import assert from 'node:assert/strict';
import { encodeScene, decodeScene } from '../src/protocol.js';
import { animations } from '../src/animations.js';

const palette = [[0,100],[34,74],[53,100],[110,100],[174,100],[242,100],[285,100]];
const base = {animation:11,speed:30,brightness:100,palette};
const six = [[240,100],...palette.slice(1,-1)];
const captured = [
  'AckBHh6AAABkAPBkACJKADVkAG5kAK5kAPJk',
  'AckCHh6AAABkAPBkACJKADVkAG5kAK5kAPJk',
  'AckDHh6AAABkAPBkACJKADVkAG5kAK5kAPJk',
  'AckEHh6AAABkAPBkACJKADVkAG5kAK5kAPJk',
  'AckFHh6AAABkAPBkACJKADVkAG5kAK5kAPJk',
  'AckGHh6AAABkAPBkACJKADVkAG5kAK5kAPJk',
  'AckHHh6AAABkAPBkACJKADVkAG5kAK5kAPJk',
  'AckIHh6AAABkAPBkACJKADVkAG5kAK5kAPJk',
  'AckJHh6AAABkAPBkACJKADVkAG5kAK5kAPJk',
  'AckKHh6AAABkAPBkACJKADVkAG5kAK5kAPJk',
  'AckLHh6AAABkAPBkACJKADVkAG5kAK5kAPJk',
  'AckMHh6AAABkAPBkACJKADVkAG5kAK5kAPJk',
  'AckNHh6AAABkAPBkACJKADVkAG5kAK5kAPJk',
  'AckOHh6AAABkAPBkACJKADVkAG5kAK5kAPJk',
  'AckPHh6AAABkAPBkACJKADVkAG5kAK5kAPJk',
  'AckQHh6AAABkAPBkACJKADVkAG5kAK5kAPJk'
];
for (const [i, payload] of captured.entries()) {
  // Rainbow with six colours is derived from the captured common palette, not directly captured.
  test(animations[i].name + ' baseline', () => {
    assert.equal(encodeScene({...base, animation:i+1,palette:six}),payload);
    assert.equal(decodeScene(payload).animation,i+1);
    assert.deepEqual(decodeScene(payload).palette,six);
  });
}
const fixtures = [
  [{}, 'AckLHh6AAABkAABkACJKADVkAG5kAK5kAPJkAR1k'],
  [{speed:35}, 'AckLIyOAAABkAABkACJKADVkAG5kAK5kAPJkAR1k'],
  [{speed:100}, 'AckLZGSAAABkAABkACJKADVkAG5kAK5kAPJkAR1k'],
  [{speed:1}, 'AckLAQGAAABkAABkACJKADVkAG5kAK5kAPJkAR1k'],
  [{animation:15,brightness:1,palette:six}, 'AckPHh6AAAABAPBkACJKADVkAG5kAK5kAPJk'],
  [{animation:6,speed:100,segmented:false}, 'AckGZGQAAABkAABkACJKADVkAG5kAK5kAPJkAR1k'],
  [{animation:6,speed:100,segmented:false,reverse:true}, 'AckGZGQQAABkAABkACJKADVkAG5kAK5kAPJkAR1k'],
  [{animation:6,speed:100,reverse:true}, 'AckGZGSQAABkAABkACJKADVkAG5kAK5kAPJkAR1k'],
  [{animation:6,speed:100}, 'AckGZGSAAABkAABkACJKADVkAG5kAK5kAPJkAR1k'],
  [{animation:5,variant:1}, 'AckFHh6EAABkAABkACJKADVkAG5kAK5kAPJkAR1k'],
  [{animation:5,variant:2}, 'AckFHh6IAABkAABkACJKADVkAG5kAK5kAPJkAR1k'],
  [{animation:5,variant:2,reverse:true}, 'AckFHh6YAABkAABkACJKADVkAG5kAK5kAPJkAR1k'],
  [{animation:13,variant:1}, 'AckNHh6EAABkAABkACJKADVkAG5kAK5kAPJkAR1k'],
  [{animation:16,variant:1}, 'AckQHh6EAABkAABkACJKADVkAG5kAK5kAPJkAR1k']
];
for (const [i,[overrides,payload]] of fixtures.entries()) test('fixture '+i, () => {
  assert.equal(encodeScene({...base,...overrides}),payload);
  assert.equal(encodeScene(decodeScene(payload)),payload);
});
test('stale flags are reported', () => {
  const decoded = decodeScene('AckBHh4YAABkAABkACJKADVkAG5kAK5kAPJkAR1k');
  assert.equal(decoded.rawFlags,0x18);
  assert.equal(decoded.warnings.length,2);
});
test('reject invalid input', () => {
  for (const override of [{speed:0},{brightness:101},{animation:17},{palette:[]},{palette:[[361,100]]},{variant:1}])
    assert.throws(() => encodeScene({...base,...override}));
  assert.throws(() => decodeScene('bad!'));
});
test('palette bounds round trip', () => {
  for (const length of [1,8]) {
    const colours = Array.from({length}, () => [360,0]);
    assert.deepEqual(decodeScene(encodeScene({...base,palette:colours})).palette,colours);
  }
});
