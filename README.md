# Dreamlight Studio

A proposed Home Assistant Lovelace card for editing Tuya Dreamlight animations locally through [Tuya Local](https://github.com/make-all/tuya-local).

## Status

Protocol foundation only; the installable card and HACS release are not yet available.

Tested experimentally on a Mirabella Genio Pixel LED Ambient Bar using the Tuya Local `dreamlight_rgb_strip` profile. Other devices may use different protocols.

## Planned features

- Sixteen animation types with contextual direction, segmentation and variant controls.
- Speed and brightness controls, editable and reorderable palettes of up to eight colours.
- Decode the current scene, explicit live preview, named presets and built-in scene selection.
- Theme-aware responsive frontend, graphical configuration and HACS distribution.

The card will use existing Home Assistant entities rather than communicate with devices directly. Enable the Scene text entity in Tuya Local if disabled.

Proposed configuration (not yet installable):

```yaml
type: custom:dreamlight-studio-card
light_entity: light.example_pixel_bar
scene_entity: text.example_pixel_bar_scene
preset_entity: select.example_pixel_bar_scene
name: Pixel Bar
```

## Development

Requires Node.js 22 or later. No runtime or test dependencies in this initial foundation.

```sh
npm test
```

See [protocol documentation](docs/protocol.md) for captured evidence, assumptions and limitations. Do not send generated data to an incompatible device. Device acceptance of every combination has not been tested.

## Roadmap

Implement the card and editor, browser and hardware testing, single-file build, HACS metadata and release workflow.
