# Changelog

## 0.4.1 (testing)

- Allow built-in scene selection when a custom animation leaves the select entity in the unknown state, provided options exist.
- Keep unavailable or missing select entities disabled.
- Improve popup typography, theme surfaces, native control colour scheme and long-title wrapping.
- Add four regression tests covering built-in scene availability.

## 0.4.0 (testing)

- Add native browser modal popup triggered by Lovelace custom actions, sharing the existing editor.
- Add viewport scrolling for panel views and an explicit scrolling option for custom layouts.
- Use Home Assistant's native configuration form and domain-filtered entity selectors.
- Retain standalone card support and existing protocol/presets.

## 0.3.0 (testing)

- Add rainbow hue track and dynamic white-to-hue saturation track.
- Constrain wide layouts, improve control boundaries and separate preset management.
- Collapse raw Base64 payload under Advanced.
- Preserve the themed card host across editor rebuilds.
- Update checkout and setup-node actions to Node 24-based versions.

## 0.2.0 prototype

- Add native Lovelace scene editor card and graphical configuration.
- Add conditional controls, palette editing/reordering, scene loading and explicit preview.
- Add power, built-in scene selection and persistent native Home Assistant scene presets.
- Add native scene discovery, creation, update, activation and confirmed deletion with ownership checks.
- Add dependency-free single-file build, state tests and manual installation instructions.
- Add Home Assistant Marketplace metadata, release validation and manually triggered release publishing workflow.

## 0.1.0 foundation

- Document experimentally derived Dreamlight scene protocol.
- Add dependency-free encoder, decoder, animation catalogue and regression tests.
- Add CI and planned card configuration documentation.
