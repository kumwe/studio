# @kumwe/studio-core

## 0.1.0-beta.28

### Patch Changes

- [#128](https://github.com/kumwe/studio/pull/128) [`60bea40`](https://github.com/kumwe/studio/commit/60bea40798621dc1c46e0c7219b67d8331ff2128) Thanks [@dependabot](https://github.com/apps/dependabot)! - Rebuild declaration maps with TypeScript 7.1.2 and retain the JSON import attribute in the editor’s
  catalog declaration. The compiler now checks both JSON depth-limit vectors against their generated
  schema type. The runtime validation rules and portable document format are unchanged.
- Updated dependencies [[`60bea40`](https://github.com/kumwe/studio/commit/60bea40798621dc1c46e0c7219b67d8331ff2128)]:
  - @kumwe/studio-protocol@0.1.0-beta.28

## 0.1.0-beta.27

### Patch Changes

- [#124](https://github.com/kumwe/studio/pull/124) [`d799a7f`](https://github.com/kumwe/studio/commit/d799a7f9c27eea9ffed9f89c6d88ab8794e064a0) Thanks [@Rolinevdm](https://github.com/Rolinevdm)! - Edit independent parallax tracks in Studio and scroll the canvas to see the result. The public runtime and hosted previews share the same evaluator. Hosts adopt the new parallax enhancement family and advertise motion 1.1.0 to enable the detailed controls.

- [#124](https://github.com/kumwe/studio/pull/124) [`d799a7f`](https://github.com/kumwe/studio/commit/d799a7f9c27eea9ffed9f89c6d88ab8794e064a0) Thanks [@Rolinevdm](https://github.com/Rolinevdm)! - Choose visual column layouts, nest rows within a column and edit proportional or fixed widths and visual order per device. Hosts can opt into the new tracks capability after updating schema and renderer support.

  The authoring module has 64 KiB more room for layout and parallax controls (1,152 KiB total). Public runtime budgets are unchanged.

- Updated dependencies [[`d799a7f`](https://github.com/kumwe/studio/commit/d799a7f9c27eea9ffed9f89c6d88ab8794e064a0), [`d799a7f`](https://github.com/kumwe/studio/commit/d799a7f9c27eea9ffed9f89c6d88ab8794e064a0)]:
  - @kumwe/studio-protocol@0.1.0-beta.27

## 0.1.0-beta.26

### Patch Changes

- Updated dependencies []:
  - @kumwe/studio-protocol@0.1.0-beta.26

## 0.1.0-beta.25

### Patch Changes

- [#120](https://github.com/kumwe/studio/pull/120) [`8010e0a`](https://github.com/kumwe/studio/commit/8010e0a3e03f0a508583990c08dc7a696a23fe52) Thanks [@Rolinevdm](https://github.com/Rolinevdm)! - Hosts can opt into the native layout design controls with `includeProductionPresentation: true`.
  Regenerate and migrate layout locks before enabling the option. With `includeProductionContent: true`,
  request the exact versions returned by `createCoreProductionPatterns(coreLayout)` to use Studio's
  starter patterns alongside host fields without shipping pattern trees in deployment JSON.
- Updated dependencies [[`8010e0a`](https://github.com/kumwe/studio/commit/8010e0a3e03f0a508583990c08dc7a696a23fe52)]:
  - @kumwe/studio-protocol@0.1.0-beta.25

## 0.1.0-beta.24

### Patch Changes

- [#118](https://github.com/kumwe/studio/pull/118) [`bde5865`](https://github.com/kumwe/studio/commit/bde58651e55d2a68d04d0eca6f75f46d6b2e08b2) Thanks [@Rolinevdm](https://github.com/Rolinevdm)! - Allow host layout slots to accept ordinary production blocks alongside required host fields by setting
  `includeProductionContent: true` in the layout factory and the target's `coreLayout`. Hosts opting in
  must regenerate the layout revisions and migrate their locks. Existing layouts keep their revisions by default.
- Updated dependencies [[`bde5865`](https://github.com/kumwe/studio/commit/bde58651e55d2a68d04d0eca6f75f46d6b2e08b2)]:
  - @kumwe/studio-protocol@0.1.0-beta.24

## 0.1.0-beta.23

### Patch Changes

- [#114](https://github.com/kumwe/studio/pull/114) [`aa28c06`](https://github.com/kumwe/studio/commit/aa28c063ae0fce3f03a2520bb2b8ab367ec4e557) Thanks [@dependabot](https://github.com/apps/dependabot)! - Rebuild the published JavaScript with Vite 8.4.4 and Rolldown 1.5.1. Hosts should update the editor and renderer assets together with their integrity hashes. The portable document format and host API are unchanged.
- Updated dependencies []:
  - @kumwe/studio-protocol@0.1.0-beta.23

## 0.1.0-beta.22

### Patch Changes

- Updated dependencies [[`df16bfc`](https://github.com/kumwe/studio/commit/df16bfc99cb47983cb07e5b7b3e42d80f8182569)]:
  - @kumwe/studio-protocol@0.1.0-beta.22

## 0.1.0-beta.21

### Patch Changes

- Updated dependencies [[`9195f02`](https://github.com/kumwe/studio/commit/9195f0231be9cb5917a28ceedfe851cbec51738b)]:
  - @kumwe/studio-protocol@0.1.0-beta.21

## 0.1.0-beta.20

### Patch Changes

- [#108](https://github.com/kumwe/studio/pull/108) [`c18479c`](https://github.com/kumwe/studio/commit/c18479cb8609aafb6dc4cf3e8b686e0814e3d624) Thanks [@Rolinevdm](https://github.com/Rolinevdm)! - Build shared footers and headers with the Studio block editor, keeping page drafts and shared layouts independent. Improve website navigation, typography, appearance and motion settings. Hosted editors opt into shared layouts through the site regions renderer capability.
- Updated dependencies [[`c18479c`](https://github.com/kumwe/studio/commit/c18479cb8609aafb6dc4cf3e8b686e0814e3d624)]:
  - @kumwe/studio-protocol@0.1.0-beta.20

## 0.1.0-beta.19

### Patch Changes

- [#106](https://github.com/kumwe/studio/pull/106) [`054a428`](https://github.com/kumwe/studio/commit/054a4289d5cdabf5fa7e536f5c3bd27b12d445ae) Thanks [@Rolinevdm](https://github.com/Rolinevdm)! - Edit a shared website design separately from page and block overrides. Link heading levels and body text to default, secondary and tertiary roles. Preview responsive type, line and bullet decorations, component styles, navigation and layout. Hosts opt into the new renderer capability and own site revisions independently of page saves.
- Updated dependencies [[`054a428`](https://github.com/kumwe/studio/commit/054a4289d5cdabf5fa7e536f5c3bd27b12d445ae)]:
  - @kumwe/studio-protocol@0.1.0-beta.19

## 0.1.0-beta.18

### Minor Changes

- [#104](https://github.com/kumwe/studio/pull/104) [`3cfc3c2`](https://github.com/kumwe/studio/commit/3cfc3c25686922abd6d395baa0244b63b5858232) Thanks [@Rolinevdm](https://github.com/Rolinevdm)! - Edit columns directly from a section. Open a grid to work with its items and icons, keep field bindings when changing layouts, and use labeled media controls to frame an image. Edit inherited page styles or individual text parts, preview each badge tone and adjust motion with a stable selection outline on supported renderers. The new optional Blueprint fields and commands require matching protocol support and explicit host capabilities. Existing block definition revisions stay unchanged.

### Patch Changes

- Updated dependencies [[`3cfc3c2`](https://github.com/kumwe/studio/commit/3cfc3c25686922abd6d395baa0244b63b5858232)]:
  - @kumwe/studio-protocol@0.1.0-beta.18

## 0.1.0-beta.17

### Patch Changes

- Updated dependencies [[`d972d43`](https://github.com/kumwe/studio/commit/d972d43342b7d47693835e3e01e6bc21e9ad9edd)]:
  - @kumwe/studio-protocol@0.1.0-beta.17

## 0.1.0-beta.16

### Patch Changes

- Updated dependencies [[`d479143`](https://github.com/kumwe/studio/commit/d4791438ef9774d65ea7cf95413da0a5592b7f4f)]:
  - @kumwe/studio-protocol@0.1.0-beta.16

## 0.1.0-beta.15

### Patch Changes

- Updated dependencies [[`dfb61c9`](https://github.com/kumwe/studio/commit/dfb61c9d8e704edc5228a6c853fc580676571483)]:
  - @kumwe/studio-protocol@0.1.0-beta.15

## 0.1.0-beta.14

### Patch Changes

- Updated dependencies []:
  - @kumwe/studio-protocol@0.1.0-beta.14

## 0.1.0-beta.13

### Patch Changes

- Updated dependencies []:
  - @kumwe/studio-protocol@0.1.0-beta.13

## 0.1.0-beta.12

### Patch Changes

- [#86](https://github.com/kumwe/studio/pull/86) [`0409749`](https://github.com/kumwe/studio/commit/0409749cca11831d49f3015bf22a3cac021d172f) Thanks [@dependabot](https://github.com/apps/dependabot)! - Rebuild the published JavaScript modules and browser assets with Vite 8.4.1. The minified output and
  asset hashes change, so hosts should refresh the matching assets and digests together.

- [#82](https://github.com/kumwe/studio/pull/82) [`98706e5`](https://github.com/kumwe/studio/commit/98706e5c374a4270af23bb3979e03d1fe8940496) Thanks [@Llewellynvdm](https://github.com/Llewellynvdm)! - Regenerate TypeScript declarations and declaration maps with TypeScript 7.0.2. The exported types and
  runtime contracts are unchanged.
- Updated dependencies [[`98706e5`](https://github.com/kumwe/studio/commit/98706e5c374a4270af23bb3979e03d1fe8940496)]:
  - @kumwe/studio-protocol@0.1.0-beta.12

## 0.1.0-beta.11

### Minor Changes

- [#75](https://github.com/kumwe/studio/pull/75) [`ebd7f89`](https://github.com/kumwe/studio/commit/ebd7f89a22b0dff56052e79948c654b7399c34af) Thanks [@Llewellynvdm](https://github.com/Llewellynvdm)! - Give a host-extended core layout family its own derived revision and let an authoring target supply the
  family's options. `createCoreLayoutBlockDefinitions` now stamps `layout-<name>-h<16 hex>` derived from the
  canonical bytes of the built family without its revision, and rejects more than 64 listed types (layout types
  included), duplicates, and reserved `studio.*` types other than the layout family; the production catalog keeps
  its published `layout-<name>-r1` bytes. The authoring-target schema gains the optional `coreLayout` member,
  whose entries are layout types or names outside the reserved `studio.*` namespace (protocol models regenerated;
  the testkit fixture and negative-fixture copies move with it). Hosted Studio replaces the four production layout
  definitions with the target's family, requires every listed host type to be a resolved required block-definition
  dependency of the target, and leaves exact lock matching unchanged. See ADR 0038.

### Patch Changes

- [#75](https://github.com/kumwe/studio/pull/75) [`98cdf61`](https://github.com/kumwe/studio/commit/98cdf61f72dafe79579884bd7a39b12dbd8c00de) Thanks [@Llewellynvdm](https://github.com/Llewellynvdm)! - Every add control of the Blueprint workspace now names its destination. `Add to page` ends the page level
  (also on a blank document), `Add block into {slot}` ends each declared slot of an opened level and is offered
  for each declared slot under a selected container, `Add block before` and `Add block after` sit under the
  selected row, the empty page is a dashed zone with its own `Add to page`, and every empty container that may
  receive a block is offered by a visible `Empty containers` list of `Add block into {slot} of {parent} ({id})`
  buttons under the page; an empty slot of a pure container also shows a dashed band on the page (always on the
  local canvas, in edit mode on a host preview) whose centred `+` disc alone takes the pointer, so the container
  stays selectable and draggable there. Each control is disabled where no active block may go; otherwise it
  opens the `Add blocks` layer with `Adding to {collection}, position n of m` in its header and focuses the
  search field, which that line describes. Blocks, command-palette inserts and patterns the destination refuses
  are disabled rather than redirected. `Escape` in the layer (outside a search field that has text), a changed
  selection (the author's, or a host's through `selectNode()`), closing the layer, leaving the structure view or
  any change to the destination's own collection (a move, an undo or redo, a removal) clears the destination,
  so a stored position never inserts anywhere the `+` did not name. The cancelable
  `studio-insert-request` detail gains an optional `position`, which the shell always sets, and, for composite
  insertions, `operations`; the standalone and reference hosts clamp `position` into the collection and execute
  `operations` as one batch, and a host that ignores them keeps end-of-slot placement. `2 columns`, `3 columns`
  and `4 columns` cards (and command palette entries) insert a `studio.core/columns` block with that many
  `studio.core/stack` children as one batch and one undo step through the new `planColumnsInsertion` helper of
  `@kumwe/studio-core` (whose optional `stackVersion` names the stack definition's own version), and the
  structure rows of those stacks read `Stack, column n of N`. No wire, schema or renderer change; the English
  authoring catalog gains `studio.shell/add-block-after`, `studio.shell/add-block-before`,
  `studio.shell/add-block-into`, `studio.shell/add-columns`, `studio.shell/add-destination`,
  `studio.shell/add-to-page`, `studio.shell/canvas-add-into`, `studio.shell/canvas-add-zones` and
  `studio.shell/outline-column-of` (catalog 1.11.0; the testkit fixture copy moves with it). The standalone
  and reference hosts now select the block they inserted (the columns block for a column card) through
  `selectNode()`. When a host inserts synchronously, the shell completes that insertion as it does its own: the
  one block the host added is selected, its row takes focus, the insertion is announced once by name and a
  narrow layout returns to the canvas sheet. A press on a page block that has nowhere to move opens the details
  view like any other page click.

  `@kumwe/studio-protocol` ships its copy of the release record (`studio-release.json`), whose corpus manifest
  digest moves because the authoring catalog fixture in the corpus changed.

  The authoring browser module's release budget rises from 1,048,576 to 1,114,112 bytes by the maintainer's
  release-policy decision, so a consumer that bounds Studio package-file reads at 1,048,576 bytes must raise
  that bound when it re-pins.

- Updated dependencies [[`ebd7f89`](https://github.com/kumwe/studio/commit/ebd7f89a22b0dff56052e79948c654b7399c34af), [`98cdf61`](https://github.com/kumwe/studio/commit/98cdf61f72dafe79579884bd7a39b12dbd8c00de)]:
  - @kumwe/studio-protocol@0.1.0-beta.11

## 0.1.0-beta.10

### Patch Changes

- Updated dependencies [[`c9093f1`](https://github.com/kumwe/studio/commit/c9093f17ae0158520db3cd6a810199a39c27cd61)]:
  - @kumwe/studio-protocol@0.1.0-beta.10

## 0.1.0-beta.9

### Patch Changes

- Updated dependencies []:
  - @kumwe/studio-protocol@0.1.0-beta.9

## 0.1.0-beta.8

### Patch Changes

- Updated dependencies []:
  - @kumwe/studio-protocol@0.1.0-beta.8

## 0.1.0-beta.7

### Patch Changes

- [#68](https://github.com/kumwe/studio/pull/68) [`214b2cc`](https://github.com/kumwe/studio/commit/214b2cc533031cbc315dd039204cca2550a3f859) Thanks [@Llewellynvdm](https://github.com/Llewellynvdm)! - Keep the host-accepted contextual snapshot separate from locally retained drafts and presentation.
  Repeated saves now preserve unsaved work and local presentation without treating those overlays as
  server-accepted state.
- Updated dependencies [[`130cb5f`](https://github.com/kumwe/studio/commit/130cb5f61981bc069b74f73be021b8f7bdbd9465)]:
  - @kumwe/studio-protocol@0.1.0-beta.7

## 0.1.0-beta.6

### Patch Changes

- Updated dependencies [[`6420d43`](https://github.com/kumwe/studio/commit/6420d43de9e8e7a25702d66dc4fa70910402e0dc), [`b08774d`](https://github.com/kumwe/studio/commit/b08774df3038bc844afc183d69842607ccacd6b1)]:
  - @kumwe/studio-protocol@0.1.0-beta.6

## 0.1.0-beta.5

### Patch Changes

- [#60](https://github.com/kumwe/studio/pull/60) [`f248f0f`](https://github.com/kumwe/studio/commit/f248f0f2bb37a452133ef7ec8bf208e80e42f09b) Thanks [@Llewellynvdm](https://github.com/Llewellynvdm)! - Document live beta versions, current installation and the continuing host integration contract in each
  published package README. Preserve the exact coordinated release pins, runtime contracts, profile claims
  and qualification requirements.
- Updated dependencies [[`f248f0f`](https://github.com/kumwe/studio/commit/f248f0f2bb37a452133ef7ec8bf208e80e42f09b)]:
  - @kumwe/studio-protocol@0.1.0-beta.5

## 0.1.0-beta.4

### Patch Changes

- Updated dependencies []:
  - @kumwe/studio-protocol@0.1.0-beta.4

## 0.1.0-beta.3

### Patch Changes

- Updated dependencies []:
  - @kumwe/studio-protocol@0.1.0-beta.3

## 0.1.0-beta.2

### Minor Changes

- Complete the beta.2 host-neutral authoring runtime: configuration-first standalone and hosted deployment,
  local import/download fallback, contextual extension targets, the exact seven-operation AJAX adapter, and
  host-minted successor-context advancement after accepted saves. Deployment documents now require `kind`,
  `mount`, and a release identity copied from the verified browser-assets manifest.

- [#48](https://github.com/kumwe/studio/pull/48) [`d20928d`](https://github.com/kumwe/studio/commit/d20928d00ec4e2126122e09345b28c3861583d25) Thanks [@Llewellynvdm](https://github.com/Llewellynvdm)! - Add the DOM-free contextual host session that resolves resource-bound targets, hydrates exact Model, Blueprint, and Entry drafts, dispatches their commands behind independent revision fences, and plans and reconciles the three explicit save outcomes without losing excluded local work.

### Patch Changes

- Updated dependencies [[`e82d4fa`](https://github.com/kumwe/studio/commit/e82d4fa28160205db6a0b34a6955a0f7d71ccca9)]:
  - @kumwe/studio-protocol@0.1.0-beta.2

## 0.1.0-rc.1

### Release Candidate

- Promote the reviewed coordinated package family from `0.1.0-alpha.10` to the first immutable release candidate. Runtime behavior is unchanged by this version transform.

## 0.1.0-alpha.10

### Patch Changes

- [#41](https://github.com/kumwe/studio/pull/41) [`f0a6fb8`](https://github.com/kumwe/studio/commit/f0a6fb8527846da0d5d6f204edf06159e72f2510) Thanks [@Llewellynvdm](https://github.com/Llewellynvdm)! - Bind Gate A and Gate B evidence to an exact all-gates proof registry, registered runs, checksum-retained
  artifact producers and roles, closed manual procedures, and authenticated external subjects. Human bundle,
  manual, and gate decisions now require detached SSH signatures from reviewer authorities whose registry has an
  exact checked-in structural pin and a separately matching protected release digest. RC publication is controlled
  by the exact current-main verifier/publisher and external dependency closure, with live-main checks before each
  registry or channel mutation. RC and stable promotion require the complete fixed nine-profile Version 2 claim
  set, including `authoring-web`; specialized proofs remain target-only until their real producers, Kumwe App
  grounding, and independently signed records exist.
- Updated dependencies [[`f0a6fb8`](https://github.com/kumwe/studio/commit/f0a6fb8527846da0d5d6f204edf06159e72f2510), [`c55a995`](https://github.com/kumwe/studio/commit/c55a99565aede83fff5b8097cba97d94dc2b006a)]:
  - @kumwe/studio-protocol@0.1.0-alpha.10

## 0.1.0-alpha.9

### Minor Changes

- [#34](https://github.com/kumwe/studio/pull/34) [`d82f974`](https://github.com/kumwe/studio/commit/d82f97469fc216d85b9986d17cd48f423a6fae1c) Thanks [@Llewellynvdm](https://github.com/Llewellynvdm)! - Activate, schema-validate, and resolve all six canonical composition contribution payload families
  through one kind-scoped immutable registry generation, with typed inspector and field-adapter
  projections and fail-closed lifecycle behavior.

- [#34](https://github.com/kumwe/studio/pull/34) [`fbdda1e`](https://github.com/kumwe/studio/commit/fbdda1e1ece32680be6b93b993d7a8dedee98a26) Thanks [@Llewellynvdm](https://github.com/Llewellynvdm)! - Add the bounded headless Blueprint host-session composition. `openStudioSession` now consumes a
  resolved single-composition Blueprint configuration and deterministic identifier factories,
  negotiates and loads the configured Blueprint, then returns a handle with serialized/coalesced
  optimistic saves, exact-intent idempotency retry, raw optional recovery access, stale-generation
  invalidation, and local idempotent disposal. The protocol publishes `HostPortFailure`, its guard, and
  the stable `studio.host/stale-session-generation` diagnostic; the deterministic testbed uses that
  public failure surface.

- [#34](https://github.com/kumwe/studio/pull/34) [`3697049`](https://github.com/kumwe/studio/commit/36970498f532288aa7ff747f7eddcf47432abdb3) Thanks [@Llewellynvdm](https://github.com/Llewellynvdm)! - Expose optional, host-neutral resource search from the composed Studio session with bounded canonical
  queries, detached matched pages, precise optional-port diagnostics, and stale-generation invalidation.

- [#34](https://github.com/kumwe/studio/pull/34) [`2a1d3e1`](https://github.com/kumwe/studio/commit/2a1d3e1b6d88d771beca97744294ed77d237b66e) Thanks [@Llewellynvdm](https://github.com/Llewellynvdm)! - Define the Version 2 web scope and publish the eight Studio packages as one fixed, machine-verifiable release family.

- [#34](https://github.com/kumwe/studio/pull/34) [`a21706a`](https://github.com/kumwe/studio/commit/a21706a1d5bf3d790b79c46250b17d90a42f49ae) Thanks [@Llewellynvdm](https://github.com/Llewellynvdm)! - Ship canonical section, stack, grid, and columns definitions, theme-validated responsive layout resolution, typed design and recipe controls, and a nested reference renderer path.

- [#34](https://github.com/kumwe/studio/pull/34) [`2ef0ce2`](https://github.com/kumwe/studio/commit/2ef0ce27759782a67731fcb8c6dbd1636a1eaccb) Thanks [@Llewellynvdm](https://github.com/Llewellynvdm)! - Ship the host-neutral 45-block production catalog and ten starter patterns, publish portable port
  authoring metadata, and make Studio insertion create schema-valid first-party nodes.

- [#34](https://github.com/kumwe/studio/pull/34) [`5786796`](https://github.com/kumwe/studio/commit/57867967fe443173eeeda209df30a796bc9c311d) Thanks [@Llewellynvdm](https://github.com/Llewellynvdm)! - Add read-only model `list`/`get` to the public Blueprint host-session seam; immutable exact-coordinate
  field-binding projection with stable diagnostics; model-driven shell selectors that preserve each field's
  declared authoring control; and a portable binding-projection schema, corpus, reference runner, host vectors,
  HTTP mapping, and reference-host example.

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

- [#34](https://github.com/kumwe/studio/pull/34) [`1d2c89e`](https://github.com/kumwe/studio/commit/1d2c89eb580df1b2924681148f7688c376a7a3a5) Thanks [@Llewellynvdm](https://github.com/Llewellynvdm)! - Harden the coordinated Studio release evidence boundary with stable gate criteria, strict source and artifact verification, safe complete bundle generation, and immutable review workflows.

- [#34](https://github.com/kumwe/studio/pull/34) [`bf09a2f`](https://github.com/kumwe/studio/commit/bf09a2f6337f22921409c4fe4e7e5e5435d40fd7) Thanks [@Llewellynvdm](https://github.com/Llewellynvdm)! - Rebase every Blueprint history snapshot onto a host-accepted save revision without advancing local
  state. The Lit shell now accepts the saved snapshot's optional state version, preserves its existing
  history and selection, and reschedules preview staging with the exact rebased revision and digest while
  newer edits remain dirty.

- [#34](https://github.com/kumwe/studio/pull/34) [`1d2c89e`](https://github.com/kumwe/studio/commit/1d2c89eb580df1b2924681148f7688c376a7a3a5) Thanks [@Llewellynvdm](https://github.com/Llewellynvdm)! - Ship deterministic, lock-derived third-party notices and exact dependency license texts in every package tarball.

- [#34](https://github.com/kumwe/studio/pull/34) [`11943aa`](https://github.com/kumwe/studio/commit/11943aac68d2c59b141a38f2e1bf323db38885b1) Thanks [@Llewellynvdm](https://github.com/Llewellynvdm)! - Validate every responsive viewport's effective block properties against the exact registered
  `propertySchema`, with diagnostics anchored to the stored override that prevents publication.
- Updated dependencies [[`d82f974`](https://github.com/kumwe/studio/commit/d82f97469fc216d85b9986d17cd48f423a6fae1c), [`fbdda1e`](https://github.com/kumwe/studio/commit/fbdda1e1ece32680be6b93b993d7a8dedee98a26), [`2a1d3e1`](https://github.com/kumwe/studio/commit/2a1d3e1b6d88d771beca97744294ed77d237b66e), [`6ca9916`](https://github.com/kumwe/studio/commit/6ca9916c06390834a4a7aa62e6f0587f29d4926e), [`1d2c89e`](https://github.com/kumwe/studio/commit/1d2c89eb580df1b2924681148f7688c376a7a3a5), [`884bffc`](https://github.com/kumwe/studio/commit/884bffc53b27c78955f77e2e77cc3f7d6b6c778e), [`dc3119c`](https://github.com/kumwe/studio/commit/dc3119c678f3e944de913701adcc4b754b01f4e3), [`2ef0ce2`](https://github.com/kumwe/studio/commit/2ef0ce27759782a67731fcb8c6dbd1636a1eaccb), [`dcad5c8`](https://github.com/kumwe/studio/commit/dcad5c83a8b1756323e2b6890b36d68399554967), [`5786796`](https://github.com/kumwe/studio/commit/57867967fe443173eeeda209df30a796bc9c311d), [`bda990a`](https://github.com/kumwe/studio/commit/bda990abbccaae2b1d0386279b9ffbd8d561da8f), [`1d2c89e`](https://github.com/kumwe/studio/commit/1d2c89eb580df1b2924681148f7688c376a7a3a5)]:
  - @kumwe/studio-protocol@0.1.0-alpha.9

## 0.1.0-alpha.8

### Minor Changes

- [#24](https://github.com/kumwe/studio/pull/24) [`ee13122`](https://github.com/kumwe/studio/commit/ee13122787e11c56924173790b6742231eddd3a0) Thanks [@Llewellynvdm](https://github.com/Llewellynvdm)! - Declare and implement `studio.profile/schema-property`, the portable alpha boundary for contributed
  block property schemas. Property schemas now require a closed object root, local non-recursive JSON
  Pointer references, non-empty enum and composition arrays, unique required/dependent names, canonical
  UTF-8 byte limits, exact decimal multiples, deterministic member precedence, and no format or
  implementation-specific keywords. Core exposes an eval-free compiler plus stable admission codes and
  schema pointers; validation memoizes reference-DAG evaluations and publishes every distinct diagnostic
  in deterministic order without duplicate fan-out amplification. Admission arbitrates root,
  structural, reference, and recursion failures in one token-wise document order. Protocol and testkit
  publish a language-neutral admission/instance corpus with exact boundary pairs for every limit,
  combined-depth, competing-failure, forward-reference-path, and reference-fan-out adversarial cases, a
  runner, and digest-manifest coverage so another runtime can prove agreement without executing Studio
  TypeScript.

### Patch Changes

- Updated dependencies [[`ee13122`](https://github.com/kumwe/studio/commit/ee13122787e11c56924173790b6742231eddd3a0), [`ee13122`](https://github.com/kumwe/studio/commit/ee13122787e11c56924173790b6742231eddd3a0), [`ee13122`](https://github.com/kumwe/studio/commit/ee13122787e11c56924173790b6742231eddd3a0)]:
  - @kumwe/studio-protocol@0.1.0-alpha.6

## 0.1.0-alpha.7

### Patch Changes

- Updated dependencies [[`51e0423`](https://github.com/kumwe/studio/commit/51e0423c857840367e1d18f598665fd228a7a4b7), [`85bb979`](https://github.com/kumwe/studio/commit/85bb9795c49a75070e52169eb82a27c7613ffab1), [`abe6baf`](https://github.com/kumwe/studio/commit/abe6baf6fcfb7ec5df7425b69d34136c4b51f157), [`9f4f95e`](https://github.com/kumwe/studio/commit/9f4f95e208dceca97046af8d1f18c113ff95746e), [`3f89d04`](https://github.com/kumwe/studio/commit/3f89d0446cb8c02fb3cc15e0fe2fd3ae79351004), [`87eb8bf`](https://github.com/kumwe/studio/commit/87eb8bf7a944ee1ca682cf5085456c2e89a967e2), [`7895dae`](https://github.com/kumwe/studio/commit/7895dae03b6ca4b44c8c10e64c1f17291ef5fd44)]:
  - @kumwe/studio-protocol@0.1.0-alpha.5

## 0.1.0-alpha.6

### Minor Changes

- [#20](https://github.com/kumwe/studio/pull/20) [`b9fade8`](https://github.com/kumwe/studio/commit/b9fade8dcd35670773f696d9c9a93e9c499b480d) Thanks [@Llewellynvdm](https://github.com/Llewellynvdm)! - The declaration surface a host freezes against is now complete and portable. The plugin manifest
  accepts `design-vocabulary` and `migration` contribution kinds, each backed by a canonical schema
  (`design-vocabulary.schema.json`, `migration.schema.json`) with wire types, examples, and negative
  fixtures, so a host validates every composition declaration kind against a published schema instead
  of a paraphrase. The command-vector schema carries an optional session `mode` with the
  `mode-forbidden` expectation, and a mode-boundary corpus replays the editing-mode permission matrix
  and the hybrid composition bounds through the session. The Blueprint authoring policy gains the
  per-slot composition marker: a named slot may be declared composable on its own, bounded by
  slot-level allowed blocks, and the hybrid gate enforces it.

### Patch Changes

- Updated dependencies [[`b9fade8`](https://github.com/kumwe/studio/commit/b9fade8dcd35670773f696d9c9a93e9c499b480d)]:
  - @kumwe/studio-protocol@0.1.0-alpha.4

## 0.1.0-alpha.5

### Patch Changes

- Updated dependencies [[`b1132d6`](https://github.com/kumwe/studio/commit/b1132d6c5fe040085f780102c984160638d1dd04)]:
  - @kumwe/studio-protocol@0.1.0-alpha.3

## 0.1.0-alpha.4

### Minor Changes

- [#15](https://github.com/kumwe/studio/pull/15) [`4bb7480`](https://github.com/kumwe/studio/commit/4bb74808bd58c31728f9643f0e11a6e0ff250f00) Thanks [@lemuelvdm](https://github.com/lemuelvdm)! - Make runtime schema validation eval-free: Blueprint, block property, and plugin-manifest
  documents are now checked by a pure interpreting validator for the Studio Schema Profile
  (`profile-validator.ts`) instead of code-generating compilation, removing ajv from the
  package's runtime dependencies (it remains a dev-only reference implementation pinned by a
  seeded agreement suite). With no string-to-code compilation left on the boot path, the
  reference host's pinned Content-Security-Policy tightens to `default-src 'none'; script-src
'self'` and now enforces Trusted Types with `lit-html` as the only allowed policy, all
  verified by the TH-013 e2e lane.

## 0.1.0-alpha.3

### Minor Changes

- [#13](https://github.com/kumwe/studio/pull/13) [`a2975b3`](https://github.com/kumwe/studio/commit/a2975b36300121f1826e1e2f0627e4720f4b2159) Thanks [@lemuelvdm](https://github.com/lemuelvdm)! - Close the threat enforcement registry at fourteen of fourteen and extend the canonical corpus:
  the core gains the deterministic external-URL policy hosts must apply before fetching media or
  embed sources, the testkit gains the non-disclosing external-import drill, the reference host is
  served and verified under a pinned content security policy with no unsafe-inline or unsafe-eval,
  eleven canonical media policy vectors replay against the real upload controller through the
  testkit, and the shell announces preview reload and teardown with a deterministic live-region
  queue while never touching focus.

## 0.1.0-alpha.2

### Minor Changes

- [#9](https://github.com/kumwe/studio/pull/9) [`084dc0b`](https://github.com/kumwe/studio/commit/084dc0bd7248264a50728c6f38d06eb7c6dc6a8e) Thanks [@lemuelvdm](https://github.com/lemuelvdm)! - Resolve the last open Gate A command-vocabulary items and extend the executable contract surface:
  promote `restore-node` to a first-class batchable command with full-subtree duplicate validation
  (now also enforced for `insert-node`), add the top-level `reset-inherited-property` command whose
  inverse is a sorted batch of viewport-scoped `set-property` operations, add the preview marker
  geometry and measurement channel with digest-bound stale handling, publish the rich-text renderer
  conformance projection corpus through the testkit, make the inspector a keyboard-complete editor
  with conflict-survival announcements, and enforce changesets plus an automated accessibility lane
  in the delivery controls.

### Patch Changes

- Updated dependencies [[`084dc0b`](https://github.com/kumwe/studio/commit/084dc0bd7248264a50728c6f38d06eb7c6dc6a8e)]:
  - @kumwe/studio-protocol@0.1.0-alpha.2

## 0.1.0-alpha.1

### Minor Changes

- [#6](https://github.com/kumwe/studio/pull/6) [`73fdadd`](https://github.com/kumwe/studio/commit/73fdadd44e31e101e12788f00417b6c259c77afd) Thanks [@lemuelvdm](https://github.com/lemuelvdm)! - First implementation wave of the Gate A foundation: the canonical command vocabulary with 29
  published command vectors and computed inverse commands, canonical minimal document form and
  cross-language serialization, the deterministic editing session with selection and fail-closed
  guards, the owner-aware contribution runtime with immutable registry generations, fail-closed
  capability negotiation, the preview host responder and ready handshake, typed host ports with the
  stable error taxonomy, the portable rich-text grammar, the media upload-session lifecycle and
  crop semantics, the negative-fixture corpus, the schema digest manifest, the accessible outline
  with full keyboard parity and host-overridable localization, and the deterministic in-memory host
  testbed. All packages remain pre-Gate-A alpha; contracts stay `0.1-draft`.

### Patch Changes

- Updated dependencies [[`73fdadd`](https://github.com/kumwe/studio/commit/73fdadd44e31e101e12788f00417b6c259c77afd)]:
  - @kumwe/studio-protocol@0.1.0-alpha.1
