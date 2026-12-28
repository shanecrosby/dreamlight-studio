# Dreamlight Studio

A Home Assistant Lovelace custom card for editing Tuya Dreamlight animations locally through [Tuya Local](https://github.com/make-all/tuya-local).

## Status

Early testing release. Marketplace installation and initial card functionality were tested on the original Mirabella device with v0.2.0. The v0.3.0 interface was tested successfully, including LCARS text stability. The new v0.4.0 popup, scrolling and native configuration form still require validation.

The protocol was experimentally tested on a Mirabella Genio Pixel LED Ambient Bar using the Tuya Local `dreamlight_rgb_strip` profile. Other devices may use different protocols. The card itself requires browser and hardware validation.

## Features

- Sixteen animation types with contextual direction, segmentation and variant controls.
- Speed and brightness sliders, gradient hue and saturation controls, editable and reorderable palettes of one to eight colours (minimum is provisional).
- Load the current compatible scene, explicit live preview, server-backed native scene presets and built-in scene selection.
- Power control, theme-aware responsive frontend and native Home Assistant graphical configuration.
- Scrollable popup editor launched by dashboard actions, without Browser Mod.
- No runtime dependencies, no direct connection to Tuya services.

The card uses existing Home Assistant entities. Enable the Scene text entity in Tuya Local if disabled. Built-in scene select is optional.

## Home Assistant Marketplace installation

Requires Home Assistant 2026.11 or later, a GitHub connection in Marketplace, and an existing compatible Tuya Local device.

1. Open Settings → Marketplace → Add from link.
2. Enter `https://github.com/shanecrosby/dreamlight-studio` and select Add.
3. If asked for a type, choose Dashboard.
4. Open Dreamlight Studio and install the published version.
5. Reload your browser, then add Dreamlight Studio from the card picker or use the YAML configuration below.

Marketplace installs the JavaScript at `/local/community/dreamlight-studio/dreamlight-studio-card.js` and registers the module resource automatically, unless resources are managed in YAML. In that case follow the resource instructions in the installation dialog. Remove any older manually registered copy of the same card to avoid duplicate resources.

The root `hacs.json` filename is retained because it is the official Marketplace metadata format. See [dashboard packaging documentation](https://contributors.home-assistant.io/marketplace/guides/dashboard/).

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

## Launch as a popup

The installed JavaScript dashboard resource registers a local browser action. The full Dreamlight Studio card does not need to be present on the dashboard. Configure a button or another card that supports `fire-dom-event` and emits Home Assistant's `ll-custom` event:

```yaml
type: button
entity: light.example_pixel_bar
name: Pixel Bar
tap_action:
  action: toggle
hold_action:
  action: fire-dom-event
  dreamlight_studio:
    name: Dreamlight Studio
    light_entity: light.example_pixel_bar
    scene_entity: text.example_pixel_bar_scene
    preset_entity: select.example_pixel_bar_scene
```

The popup is local to the browser that triggered the action; no service, backend component or Browser Mod is needed. The resource must already be loaded by Lovelace. The editor uses the browser's native modal dialog, copies theme variables from the trigger, and scrolls internally. Close using the Close button or Escape. Browsers without HTML dialog support (including some older iPads) should use the standalone card instead. Not every third-party card supports the custom action; consult its action documentation. Theme-specific styling beyond CSS variables (such as UIX classes on a dashboard card) does not automatically transfer into a popup.

The standalone card remains supported. Panel views are detected by their frontend element; if a custom layout clips the editor, set `scroll: true` in the card configuration to opt into internal viewport scrolling. Both modes use the same scene editor and native presets.

## Usage

The card attempts to decode the current custom scene once available. Load current scene explicitly to replace the draft with a fresh entity value. Unsupported built-in or unknown payloads are not decoded. Changes to controls are local to the draft; Preview on light sends the generated value via `text.set_value`. It does not automatically turn on the light or change its mode. If necessary, enable scene mode on the device first. Power and built-in scene controls send their own explicit Home Assistant service calls.

Presets are persistent native Home Assistant scenes, shared across browsers and included in normal configuration backups. Save new creates a scene, Load for editing replaces the draft, Activate calls scene.turn_on, and Update selected replaces the selected scene with the current draft and name after confirmation. Delete requires confirmation; existing automation references may break. Refresh presets retries discovery. The card discovers scenes by the dreamlight_studio_ configuration ID prefix, verifies that they contain only the configured Scene text entity with a compatible payload, and rechecks ownership and changes before update/delete. Existing scenes created outside the card are not imported automatically. If a device entity is renamed, its stored scenes may need manual repair. No browser-local preset migration is provided for the unreleased prototype. Scene configuration API access may require administrator privileges; non-admin discovery and management have not been verified. Scene activation through Home Assistant remains subject to entity permissions. Native scene creation requires writable scenes.yaml and the standard scene configuration API. The API is an internal frontend API and could change in future Home Assistant versions.

The editor is width-constrained on wide dashboards and the raw Base64 payload is available under Advanced. The on-screen gradient is an approximate palette representation, not a simulation of the physical animation. Service success is not confirmation of hardware behaviour.

## Development

`npm test` runs protocol and state tests. `npm run build` generates a single JavaScript resource in dist; `npm run check:build` syntax-checks it. The small dependency-free bundler supports the current explicit module graph, not arbitrary JavaScript imports.

See [protocol documentation](docs/protocol.md) for evidence, assumptions and limitations. Do not send generated data to an incompatible device.

## Roadmap

Browser and hardware validation, accessibility and older iPad testing, and eventual Marketplace catalogue submission.

## Publishing a release

After merging the desired changes into main, ensure CI passes and package.json has the intended version. Open Actions → Publish Marketplace release → Run workflow on main, entering the matching tag (for example v0.4.0). The workflow validates metadata, tests and builds the checked-out commit, then creates a GitHub release with the raw JavaScript asset. It refuses existing tags/releases. This is a deliberate manual publishing gate; merging a PR does not publish a release automatically. Increment the package version before subsequent releases.
