# Dreamlight Studio

A Home Assistant Lovelace custom card for editing Tuya Dreamlight animations locally through [Tuya Local](https://github.com/make-all/tuya-local).

## Status

Initial frontend prototype, intended for manual installation and device testing. No HACS release yet.

The protocol was experimentally tested on a Mirabella Genio Pixel LED Ambient Bar using the Tuya Local `dreamlight_rgb_strip` profile. Other devices may use different protocols. The card itself requires browser and hardware validation.

## Features

- Sixteen animation types with contextual direction, segmentation and variant controls.
- Speed and brightness sliders, editable and reorderable palettes of one to eight colours (minimum is provisional).
- Load the current compatible scene, explicit live preview, server-backed native scene presets and built-in scene selection.
- Power control, theme-aware responsive frontend and graphical configuration.
- No runtime dependencies, no direct connection to Tuya services.

The card uses existing Home Assistant entities. Enable the Scene text entity in Tuya Local if disabled. Built-in scene select is optional.

## Manual installation

Requires Node.js 22 or later for the build; no npm dependencies.

1. Clone the repository (or check out the prototype PR branch for testing).
2. Run:

   ```sh
   npm test
   npm run build
   npm run check:build
   ```

3. Copy `dist/dreamlight-studio-card.js` to `/config/www/dreamlight-studio/dreamlight-studio-card.js` in Home Assistant.
4. In Settings → Dashboards → Resources (advanced mode may be needed), add `/local/dreamlight-studio/dreamlight-studio-card.js` as a JavaScript module.
5. Add a manual card with your own entity IDs:

   ```yaml
   type: custom:dreamlight-studio-card
   light_entity: light.example_pixel_bar
   scene_entity: text.example_pixel_bar_scene
   preset_entity: select.example_pixel_bar_scene
   name: Pixel Bar
   ```

Refresh the browser after changing the resource; if needed append a version query parameter to the resource URL.

## Usage

The card attempts to decode the current custom scene once available. Load current scene explicitly to replace the draft with a fresh entity value. Unsupported built-in or unknown payloads are not decoded. Changes to controls are local to the draft; Preview on light sends the generated value via `text.set_value`. It does not automatically turn on the light or change its mode. If necessary, enable scene mode on the device first. Power and built-in scene controls send their own explicit Home Assistant service calls.

Presets are persistent native Home Assistant scenes, shared across browsers and included in normal configuration backups. Save new creates a scene, Load for editing replaces the draft, Activate calls scene.turn_on, and Update selected replaces the selected scene with the current draft and name after confirmation. Delete requires confirmation; existing automation references may break. Refresh presets retries discovery. The card discovers scenes by the dreamlight_studio_ configuration ID prefix, verifies that they contain only the configured Scene text entity with a compatible payload, and rechecks ownership and changes before update/delete. Existing scenes created outside the card are not imported automatically. If a device entity is renamed, its stored scenes may need manual repair. No browser-local preset migration is provided for the unreleased prototype. Scene configuration API access may require administrator privileges; non-admin discovery and management have not been verified. Scene activation through Home Assistant remains subject to entity permissions. Native scene creation requires writable scenes.yaml and the standard scene configuration API. The API is an internal frontend API and could change in future Home Assistant versions.

The on-screen gradient is an approximate palette representation, not a simulation of the physical animation. Service success is not confirmation of hardware behaviour.

## Development

`npm test` runs protocol and state tests. `npm run build` generates a single JavaScript resource in dist; `npm run check:build` syntax-checks it. The small dependency-free bundler supports the current explicit module graph, not arbitrary JavaScript imports.

See [protocol documentation](docs/protocol.md) for evidence, assumptions and limitations. Do not send generated data to an incompatible device.

## Roadmap

Browser and hardware validation, accessibility and older iPad testing, HACS packaging/release workflow.
