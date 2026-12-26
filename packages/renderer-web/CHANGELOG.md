# @kumwe/studio-renderer-web

## 0.1.0-beta.28

### Patch Changes

- [#128](https://github.com/kumwe/studio/pull/128) [`60bea40`](https://github.com/kumwe/studio/commit/60bea40798621dc1c46e0c7219b67d8331ff2128) Thanks [@dependabot](https://github.com/apps/dependabot)! - Rebuild declaration maps with TypeScript 7.1.2 and retain the JSON import attribute in the editor’s
  catalog declaration. The compiler now checks both JSON depth-limit vectors against their generated
  schema type. The runtime validation rules and portable document format are unchanged.
- Updated dependencies [[`60bea40`](https://github.com/kumwe/studio/commit/60bea40798621dc1c46e0c7219b67d8331ff2128)]:
  - @kumwe/studio-core@0.1.0-beta.28
  - @kumwe/studio-protocol@0.1.0-beta.28
  - @kumwe/studio-rich-text@0.1.0-beta.28

## 0.1.0-beta.27

### Patch Changes

- [#124](https://github.com/kumwe/studio/pull/124) [`d799a7f`](https://github.com/kumwe/studio/commit/d799a7f9c27eea9ffed9f89c6d88ab8794e064a0) Thanks [@Rolinevdm](https://github.com/Rolinevdm)! - Edit independent parallax tracks in Studio and scroll the canvas to see the result. The public runtime and hosted previews share the same evaluator. Hosts adopt the new parallax enhancement family and advertise motion 1.1.0 to enable the detailed controls.

- [#124](https://github.com/kumwe/studio/pull/124) [`d799a7f`](https://github.com/kumwe/studio/commit/d799a7f9c27eea9ffed9f89c6d88ab8794e064a0) Thanks [@Rolinevdm](https://github.com/Rolinevdm)! - Choose visual column layouts, nest rows within a column and edit proportional or fixed widths and visual order per device. Hosts can opt into the new tracks capability after updating schema and renderer support.

  The authoring module has 64 KiB more room for layout and parallax controls (1,152 KiB total). Public runtime budgets are unchanged.

- Updated dependencies [[`d799a7f`](https://github.com/kumwe/studio/commit/d799a7f9c27eea9ffed9f89c6d88ab8794e064a0), [`d799a7f`](https://github.com/kumwe/studio/commit/d799a7f9c27eea9ffed9f89c6d88ab8794e064a0)]:
  - @kumwe/studio-core@0.1.0-beta.27
  - @kumwe/studio-protocol@0.1.0-beta.27
  - @kumwe/studio-rich-text@0.1.0-beta.27

## 0.1.0-beta.26

### Patch Changes

- Updated dependencies []:
  - @kumwe/studio-core@0.1.0-beta.26
  - @kumwe/studio-protocol@0.1.0-beta.26
  - @kumwe/studio-rich-text@0.1.0-beta.26

## 0.1.0-beta.25

### Patch Changes

- Updated dependencies [[`8010e0a`](https://github.com/kumwe/studio/commit/8010e0a3e03f0a508583990c08dc7a696a23fe52)]:
  - @kumwe/studio-core@0.1.0-beta.25
  - @kumwe/studio-protocol@0.1.0-beta.25
  - @kumwe/studio-rich-text@0.1.0-beta.25

## 0.1.0-beta.24

### Patch Changes

- Updated dependencies [[`bde5865`](https://github.com/kumwe/studio/commit/bde58651e55d2a68d04d0eca6f75f46d6b2e08b2)]:
  - @kumwe/studio-core@0.1.0-beta.24
  - @kumwe/studio-protocol@0.1.0-beta.24
  - @kumwe/studio-rich-text@0.1.0-beta.24

## 0.1.0-beta.23

### Patch Changes

- [#114](https://github.com/kumwe/studio/pull/114) [`aa28c06`](https://github.com/kumwe/studio/commit/aa28c063ae0fce3f03a2520bb2b8ab367ec4e557) Thanks [@dependabot](https://github.com/apps/dependabot)! - Rebuild the published JavaScript with Vite 8.4.4 and Rolldown 1.5.1. Hosts should update the editor and renderer assets together with their integrity hashes. The portable document format and host API are unchanged.
- Updated dependencies [[`aa28c06`](https://github.com/kumwe/studio/commit/aa28c063ae0fce3f03a2520bb2b8ab367ec4e557)]:
  - @kumwe/studio-core@0.1.0-beta.23
  - @kumwe/studio-rich-text@0.1.0-beta.23
  - @kumwe/studio-protocol@0.1.0-beta.23

## 0.1.0-beta.22

### Patch Changes

- Updated dependencies [[`df16bfc`](https://github.com/kumwe/studio/commit/df16bfc99cb47983cb07e5b7b3e42d80f8182569)]:
  - @kumwe/studio-protocol@0.1.0-beta.22
  - @kumwe/studio-core@0.1.0-beta.22
  - @kumwe/studio-rich-text@0.1.0-beta.22

## 0.1.0-beta.21

### Patch Changes

- Updated dependencies [[`9195f02`](https://github.com/kumwe/studio/commit/9195f0231be9cb5917a28ceedfe851cbec51738b)]:
  - @kumwe/studio-protocol@0.1.0-beta.21
  - @kumwe/studio-core@0.1.0-beta.21
  - @kumwe/studio-rich-text@0.1.0-beta.21

## 0.1.0-beta.20

### Patch Changes

- [#108](https://github.com/kumwe/studio/pull/108) [`c18479c`](https://github.com/kumwe/studio/commit/c18479cb8609aafb6dc4cf3e8b686e0814e3d624) Thanks [@Rolinevdm](https://github.com/Rolinevdm)! - Build shared footers and headers with the Studio block editor, keeping page drafts and shared layouts independent. Improve website navigation, typography, appearance and motion settings. Hosted editors opt into shared layouts through the site regions renderer capability.
- Updated dependencies [[`c18479c`](https://github.com/kumwe/studio/commit/c18479cb8609aafb6dc4cf3e8b686e0814e3d624)]:
  - @kumwe/studio-core@0.1.0-beta.20
  - @kumwe/studio-protocol@0.1.0-beta.20
  - @kumwe/studio-rich-text@0.1.0-beta.20

## 0.1.0-beta.19

### Patch Changes

- [#106](https://github.com/kumwe/studio/pull/106) [`054a428`](https://github.com/kumwe/studio/commit/054a4289d5cdabf5fa7e536f5c3bd27b12d445ae) Thanks [@Rolinevdm](https://github.com/Rolinevdm)! - Edit a shared website design separately from page and block overrides. Link heading levels and body text to default, secondary and tertiary roles. Preview responsive type, line and bullet decorations, component styles, navigation and layout. Hosts opt into the new renderer capability and own site revisions independently of page saves.
- Updated dependencies [[`054a428`](https://github.com/kumwe/studio/commit/054a4289d5cdabf5fa7e536f5c3bd27b12d445ae)]:
  - @kumwe/studio-core@0.1.0-beta.19
  - @kumwe/studio-protocol@0.1.0-beta.19
  - @kumwe/studio-rich-text@0.1.0-beta.19

## 0.1.0-beta.18

### Minor Changes

- [#104](https://github.com/kumwe/studio/pull/104) [`3cfc3c2`](https://github.com/kumwe/studio/commit/3cfc3c25686922abd6d395baa0244b63b5858232) Thanks [@Rolinevdm](https://github.com/Rolinevdm)! - Edit columns directly from a section. Open a grid to work with its items and icons, keep field bindings when changing layouts, and use labeled media controls to frame an image. Edit inherited page styles or individual text parts, preview each badge tone and adjust motion with a stable selection outline on supported renderers. The new optional Blueprint fields and commands require matching protocol support and explicit host capabilities. Existing block definition revisions stay unchanged.

### Patch Changes

- Updated dependencies [[`3cfc3c2`](https://github.com/kumwe/studio/commit/3cfc3c25686922abd6d395baa0244b63b5858232)]:
  - @kumwe/studio-core@0.1.0-beta.18
  - @kumwe/studio-protocol@0.1.0-beta.18
  - @kumwe/studio-rich-text@0.1.0-beta.18

## 0.1.0-beta.17

### Patch Changes

- Updated dependencies [[`d972d43`](https://github.com/kumwe/studio/commit/d972d43342b7d47693835e3e01e6bc21e9ad9edd)]:
  - @kumwe/studio-protocol@0.1.0-beta.17
  - @kumwe/studio-core@0.1.0-beta.17
  - @kumwe/studio-rich-text@0.1.0-beta.17

## 0.1.0-beta.16

### Patch Changes

- Updated dependencies [[`d479143`](https://github.com/kumwe/studio/commit/d4791438ef9774d65ea7cf95413da0a5592b7f4f)]:
  - @kumwe/studio-rich-text@0.1.0-beta.16
  - @kumwe/studio-protocol@0.1.0-beta.16
  - @kumwe/studio-core@0.1.0-beta.16

## 0.1.0-beta.15

### Patch Changes

- Updated dependencies [[`dfb61c9`](https://github.com/kumwe/studio/commit/dfb61c9d8e704edc5228a6c853fc580676571483)]:
  - @kumwe/studio-rich-text@0.1.0-beta.15
  - @kumwe/studio-protocol@0.1.0-beta.15
  - @kumwe/studio-core@0.1.0-beta.15

## 0.1.0-beta.14

### Patch Changes

- Updated dependencies [[`f92bf9c`](https://github.com/kumwe/studio/commit/f92bf9c05141cbcfdc5ba4d6713f5635d6af0842)]:
  - @kumwe/studio-rich-text@0.1.0-beta.14
  - @kumwe/studio-core@0.1.0-beta.14
  - @kumwe/studio-protocol@0.1.0-beta.14

## 0.1.0-beta.13

### Patch Changes

- Updated dependencies []:
  - @kumwe/studio-core@0.1.0-beta.13
  - @kumwe/studio-protocol@0.1.0-beta.13
  - @kumwe/studio-rich-text@0.1.0-beta.13

## 0.1.0-beta.12

### Patch Changes

- [#88](https://github.com/kumwe/studio/pull/88) [`7a770db`](https://github.com/kumwe/studio/commit/7a770dbc301b0180f37fa73c89a85028cc6ff9c3) Thanks [@Llewellynvdm](https://github.com/Llewellynvdm)! - Show admitted single-value host fields on the local authoring canvas and refresh them as Entry values
  change. The projection uses escaped text and preserves selection for empty fields. Hosts can update
  the coordinated browser assets without migrating documents or changing preview routes.

  On narrow screens, inserting a block, columns or a pattern now returns keyboard focus to the visible
  canvas. Wide layouts keep focus on the new Outline row.

  Standalone project downloads and imports preserve the source of each built-in starter pattern.
  Other extension data remains excluded.

- [#86](https://github.com/kumwe/studio/pull/86) [`0409749`](https://github.com/kumwe/studio/commit/0409749cca11831d49f3015bf22a3cac021d172f) Thanks [@dependabot](https://github.com/apps/dependabot)! - Rebuild the published JavaScript modules and browser assets with Vite 8.4.1. The minified output and
  asset hashes change, so hosts should refresh the matching assets and digests together.
- Updated dependencies [[`0409749`](https://github.com/kumwe/studio/commit/0409749cca11831d49f3015bf22a3cac021d172f), [`98706e5`](https://github.com/kumwe/studio/commit/98706e5c374a4270af23bb3979e03d1fe8940496)]:
  - @kumwe/studio-core@0.1.0-beta.12
  - @kumwe/studio-rich-text@0.1.0-beta.12
  - @kumwe/studio-protocol@0.1.0-beta.12

## 0.1.0-beta.11

### Patch Changes

- Updated dependencies [[`ebd7f89`](https://github.com/kumwe/studio/commit/ebd7f89a22b0dff56052e79948c654b7399c34af), [`98cdf61`](https://github.com/kumwe/studio/commit/98cdf61f72dafe79579884bd7a39b12dbd8c00de)]:
  - @kumwe/studio-protocol@0.1.0-beta.11
  - @kumwe/studio-core@0.1.0-beta.11
  - @kumwe/studio-rich-text@0.1.0-beta.11

## 0.1.0-beta.10

### Patch Changes

- Updated dependencies [[`c9093f1`](https://github.com/kumwe/studio/commit/c9093f17ae0158520db3cd6a810199a39c27cd61)]:
  - @kumwe/studio-protocol@0.1.0-beta.10
  - @kumwe/studio-core@0.1.0-beta.10
  - @kumwe/studio-rich-text@0.1.0-beta.10

## 0.1.0-beta.9

### Patch Changes

- Updated dependencies []:
  - @kumwe/studio-core@0.1.0-beta.9
  - @kumwe/studio-protocol@0.1.0-beta.9
  - @kumwe/studio-rich-text@0.1.0-beta.9

## 0.1.0-beta.8

### Patch Changes

- Updated dependencies []:
  - @kumwe/studio-core@0.1.0-beta.8
  - @kumwe/studio-protocol@0.1.0-beta.8
  - @kumwe/studio-rich-text@0.1.0-beta.8

## 0.1.0-beta.7

### Patch Changes

- Updated dependencies [[`214b2cc`](https://github.com/kumwe/studio/commit/214b2cc533031cbc315dd039204cca2550a3f859), [`130cb5f`](https://github.com/kumwe/studio/commit/130cb5f61981bc069b74f73be021b8f7bdbd9465)]:
  - @kumwe/studio-core@0.1.0-beta.7
  - @kumwe/studio-protocol@0.1.0-beta.7
  - @kumwe/studio-rich-text@0.1.0-beta.7

## 0.1.0-beta.6

### Patch Changes

- Updated dependencies [[`6420d43`](https://github.com/kumwe/studio/commit/6420d43de9e8e7a25702d66dc4fa70910402e0dc), [`b08774d`](https://github.com/kumwe/studio/commit/b08774df3038bc844afc183d69842607ccacd6b1)]:
  - @kumwe/studio-protocol@0.1.0-beta.6
  - @kumwe/studio-core@0.1.0-beta.6
  - @kumwe/studio-rich-text@0.1.0-beta.6

## 0.1.0-beta.5

### Patch Changes

- [#60](https://github.com/kumwe/studio/pull/60) [`f248f0f`](https://github.com/kumwe/studio/commit/f248f0f2bb37a452133ef7ec8bf208e80e42f09b) Thanks [@Llewellynvdm](https://github.com/Llewellynvdm)! - Document live beta versions, current installation and the continuing host integration contract in each
  published package README. Preserve the exact coordinated release pins, runtime contracts, profile claims
  and qualification requirements.
- Updated dependencies [[`f248f0f`](https://github.com/kumwe/studio/commit/f248f0f2bb37a452133ef7ec8bf208e80e42f09b)]:
  - @kumwe/studio-core@0.1.0-beta.5
  - @kumwe/studio-protocol@0.1.0-beta.5
  - @kumwe/studio-rich-text@0.1.0-beta.5

## 0.1.0-beta.4

### Patch Changes

- [#55](https://github.com/kumwe/studio/pull/55) [`30c2f82`](https://github.com/kumwe/studio/commit/30c2f8246a346da554bb974842fbc71dde2685b4) Thanks [@Llewellynvdm](https://github.com/Llewellynvdm)! - Refuse malformed upload plans before transferring bytes and inspect Mermaid SVG root attributes alongside
  descendants. Add package-owned regressions for these boundaries and Testkit's public conformance error,
  and document executable test ownership across all eight packages.
- Updated dependencies []:
  - @kumwe/studio-core@0.1.0-beta.4
  - @kumwe/studio-protocol@0.1.0-beta.4
  - @kumwe/studio-rich-text@0.1.0-beta.4

## 0.1.0-beta.3

### Patch Changes

- Updated dependencies []:
  - @kumwe/studio-core@0.1.0-beta.3
  - @kumwe/studio-protocol@0.1.0-beta.3
  - @kumwe/studio-rich-text@0.1.0-beta.3

## 0.1.0-beta.2

### Minor Changes

- Publish the exact tabs, dialog, popover, notice, slideshow, lightbox, countdown, and navigation enhancement
  families as one self-contained deterministic minified browser runtime. The renderer's `enhancements` output is
  the sole per-page need signal; activation uses only renderer-emitted data attributes and preserves semantic
  no-JavaScript fallbacks.

### Patch Changes

- Updated dependencies [[`e82d4fa`](https://github.com/kumwe/studio/commit/e82d4fa28160205db6a0b34a6955a0f7d71ccca9), [`d20928d`](https://github.com/kumwe/studio/commit/d20928d00ec4e2126122e09345b28c3861583d25)]:
  - @kumwe/studio-protocol@0.1.0-beta.2
  - @kumwe/studio-core@0.1.0-beta.2
  - @kumwe/studio-rich-text@0.1.0-beta.2

## 0.1.0-rc.1

### Release Candidate

- Promote the reviewed coordinated package family from `0.1.0-alpha.10` to the first immutable release candidate. Runtime behavior is unchanged by this version transform.

## 0.1.0-alpha.10

### Patch Changes

- [#38](https://github.com/kumwe/studio/pull/38) [`dadb69a`](https://github.com/kumwe/studio/commit/dadb69a904ef774e974fc614832c5b6b01d1f6f1) Thanks [@Llewellynvdm](https://github.com/Llewellynvdm)! - Preserve every governed rich-text node through first-party editing, render the complete portable rich-text contract, and make scoped CSS plus trusted enhancement output collision-free and deterministic. Extend the portable renderer corpus to cover the advanced first-party rich-text projection.

- [#41](https://github.com/kumwe/studio/pull/41) [`f0a6fb8`](https://github.com/kumwe/studio/commit/f0a6fb8527846da0d5d6f204edf06159e72f2510) Thanks [@Llewellynvdm](https://github.com/Llewellynvdm)! - Bind Gate A and Gate B evidence to an exact all-gates proof registry, registered runs, checksum-retained
  artifact producers and roles, closed manual procedures, and authenticated external subjects. Human bundle,
  manual, and gate decisions now require detached SSH signatures from reviewer authorities whose registry has an
  exact checked-in structural pin and a separately matching protected release digest. RC publication is controlled
  by the exact current-main verifier/publisher and external dependency closure, with live-main checks before each
  registry or channel mutation. RC and stable promotion require the complete fixed nine-profile Version 2 claim
  set, including `authoring-web`; specialized proofs remain target-only until their real producers, Kumwe App
  grounding, and independently signed records exist.
- Updated dependencies [[`dadb69a`](https://github.com/kumwe/studio/commit/dadb69a904ef774e974fc614832c5b6b01d1f6f1), [`f0a6fb8`](https://github.com/kumwe/studio/commit/f0a6fb8527846da0d5d6f204edf06159e72f2510), [`c55a995`](https://github.com/kumwe/studio/commit/c55a99565aede83fff5b8097cba97d94dc2b006a)]:
  - @kumwe/studio-rich-text@0.1.0-alpha.10
  - @kumwe/studio-core@0.1.0-alpha.10
  - @kumwe/studio-protocol@0.1.0-alpha.10

## 0.1.0-alpha.9

### Minor Changes

- [#34](https://github.com/kumwe/studio/pull/34) [`2a1d3e1`](https://github.com/kumwe/studio/commit/2a1d3e1b6d88d771beca97744294ed77d237b66e) Thanks [@Llewellynvdm](https://github.com/Llewellynvdm)! - Define the Version 2 web scope and publish the eight Studio packages as one fixed, machine-verifiable release family.

- [#34](https://github.com/kumwe/studio/pull/34) [`bda990a`](https://github.com/kumwe/studio/commit/bda990abbccaae2b1d0386279b9ffbd8d561da8f) Thanks [@Llewellynvdm](https://github.com/Llewellynvdm)! - Publish canonical chart, drawing, and exact-decimal money values plus the complete semantic web
  renderer, CSP-scoped styling, structural safe markup, progressive enhancements, and optional exact
  Chart.js, Mermaid, and KaTeX adapters. Include accessible progressive dialog, popover, and
  message-notice families with Studio-owned disposable interaction behavior.
  Add one reusable, schema-governed presentation inspector capability for responsive visibility,
  spacing, sizing, positioning, printing, scrolling, markers, and reduced-motion-aware motion.
  Add consolidated article, cover, badge/label, icon, navigation, description-list, countdown,
  divider, progress, search, spinner, and canonical table families plus lightbox, offcanvas, overlay,
  dropdown, tooltip, and explicit blob-media preview behavior.
  Publish an exhaustive, language-neutral renderer corpus spanning all 45 blocks, progressive
  behaviors, presentation capabilities, and security fallbacks so browser and server adapters replay
  one semantic contract.

### Patch Changes

- Updated dependencies [[`d82f974`](https://github.com/kumwe/studio/commit/d82f97469fc216d85b9986d17cd48f423a6fae1c), [`fbdda1e`](https://github.com/kumwe/studio/commit/fbdda1e1ece32680be6b93b993d7a8dedee98a26), [`3697049`](https://github.com/kumwe/studio/commit/36970498f532288aa7ff747f7eddcf47432abdb3), [`2a1d3e1`](https://github.com/kumwe/studio/commit/2a1d3e1b6d88d771beca97744294ed77d237b66e), [`78ea935`](https://github.com/kumwe/studio/commit/78ea93538f8cb2a9ac5363aca6fe9febdf2fc668), [`6ca9916`](https://github.com/kumwe/studio/commit/6ca9916c06390834a4a7aa62e6f0587f29d4926e), [`1d2c89e`](https://github.com/kumwe/studio/commit/1d2c89eb580df1b2924681148f7688c376a7a3a5), [`a21706a`](https://github.com/kumwe/studio/commit/a21706a1d5bf3d790b79c46250b17d90a42f49ae), [`884bffc`](https://github.com/kumwe/studio/commit/884bffc53b27c78955f77e2e77cc3f7d6b6c778e), [`dc3119c`](https://github.com/kumwe/studio/commit/dc3119c678f3e944de913701adcc4b754b01f4e3), [`2ef0ce2`](https://github.com/kumwe/studio/commit/2ef0ce27759782a67731fcb8c6dbd1636a1eaccb), [`dcad5c8`](https://github.com/kumwe/studio/commit/dcad5c83a8b1756323e2b6890b36d68399554967), [`5786796`](https://github.com/kumwe/studio/commit/57867967fe443173eeeda209df30a796bc9c311d), [`bf09a2f`](https://github.com/kumwe/studio/commit/bf09a2f6337f22921409c4fe4e7e5e5435d40fd7), [`bda990a`](https://github.com/kumwe/studio/commit/bda990abbccaae2b1d0386279b9ffbd8d561da8f), [`1d2c89e`](https://github.com/kumwe/studio/commit/1d2c89eb580df1b2924681148f7688c376a7a3a5), [`1478b7a`](https://github.com/kumwe/studio/commit/1478b7adb01f22deef55f1002841989e1a152d48), [`11943aa`](https://github.com/kumwe/studio/commit/11943aac68d2c59b141a38f2e1bf323db38885b1)]:
  - @kumwe/studio-core@0.1.0-alpha.9
  - @kumwe/studio-protocol@0.1.0-alpha.9
  - @kumwe/studio-rich-text@0.1.0-alpha.9
