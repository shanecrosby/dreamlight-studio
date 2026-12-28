# Dreamlight scene protocol

Empirical observations from Mirabella Genio Pixel LED Ambient Bar with Tuya Local's dreamlight_rgb_strip profile. The Scene text entity exposes Base64 data. This is not an official Tuya specification.

## Layout

Offsets are zero-based.

| Offset | Encoding | Meaning |
|---|---|---|
| 0 | 01 | Unknown, preserved |
| 1 | C9 | Unknown, possible custom scene identifier |
| 2 | uint8 | Animation ID 1–16 |
| 3, 4 | uint8 each | Speed 1–100, duplicated in all captures |
| 5 | bitfield | Options |
| 6–7 | 00 00 | Unknown, preserved |
| 8 | uint8 | Global brightness 1–100 |
| 9 onward | uint16 BE + uint8 | Hue in degrees, saturation in percent |

Palette length is (decoded length - 9) / 3. Six and seven colours were captured; the app allows at most eight. Minimum one is provisional. Hue 0–360 and saturation 0–100 are inferred bounds, not exhaustively hardware-tested.

## Animation definitions

| ID (decimal) | Animation | Segmentation | Direction | Variants |
|---|---|---|---|---|
| 1 | Gradient | Yes | No | |
| 2 | Jump | Yes | No | |
| 3 | Breathe | Yes | No | |
| 4 | Flashing | Yes | No | |
| 5 | Meteor | No | Yes | Meteor, Meteor Shower, Magic Meteor |
| 6 | PileUp | Yes | Yes | |
| 7 | Falling | Yes | Yes | |
| 8 | Follow | No | Yes | |
| 9 | Flutter | No | Yes | |
| 10 | Flowing | No | Yes | |
| 11 | Rainbow | No | Yes | |
| 12 | Flash | Yes | No | |
| 13 | Rebound | No | No | Rebound, Magic Rebound |
| 14 | Shuttle | No | No | |
| 15 | Random | No | No | |
| 16 | Switch | No | No | Meanwhile, Staggered |

All IDs were captured from the app. Option availability was observed in the app; individual flag behaviour is not verified for every animation.

## Flags

- 0x80: segmented; default set for animations without segmentation controls.
- 0x10: reverse (positive is clear).
- 0x0C: variant field (index shifted left two bits).
- Other bits unknown; generate as zero.

PileUp: positive paragraph 00, reverse paragraph 10, positive segmented 80, reverse segmented 90. The app produced 00 for both paragraph directions, but manually writing 10 via Home Assistant produced reverse paragraph behaviour. This suggests an app encoding issue, not a proven root cause.

Meteor variants 80/84/88; reverse Magic Meteor 98. Rebound and Switch variants 80/84. Gradient paragraph and segmented were captured as 18 and 98 after Meteor, suggesting stale hidden flags. A clean Gradient paragraph payload with flags 00 visibly cycled the entire bar through colours.

Encoder clears irrelevant flags. Decoder surfaces unexpected flags and rejects unsupported fixed headers rather than silently pretending to support them. Re-encoding noncanonical flag combinations is not guaranteed to reproduce the original bytes.

## Captured examples

Original rainbow: AckLHh6AAABkAABkACJKADVkAG5kAK5kAPJkAR1k

Palette: (0,100), (34,74), (53,100), (110,100), (174,100), (242,100), (285,100).

Speed 100: AckLZGSAAABkAABkACJKADVkAG5kAK5kAPJkAR1k

Speed 1: AckLAQGAAABkAABkACJKADVkAG5kAK5kAPJkAR1k

Six colours, Flowing, blue first: AckKHh6AAABkAPBkACJKADVkAG5kAK5kAPJk

Brightness 1, Random, six colours: AckPHh6AAAABAPBkACJKADVkAG5kAK5kAPJk

See tests for additional regression fixtures.

## Open questions

Unknown fixed fields, minimum palette length, exact hue/saturation limits, cross-device compatibility, and applicability of flags across all animation types. Physical testing required before a release.
