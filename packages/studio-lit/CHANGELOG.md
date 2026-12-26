# @kumwe/studio

## 0.1.0-beta.28

### Patch Changes

- [#128](https://github.com/kumwe/studio/pull/128) [`60bea40`](https://github.com/kumwe/studio/commit/60bea40798621dc1c46e0c7219b67d8331ff2128) Thanks [@dependabot](https://github.com/apps/dependabot)! - Rebuild declaration maps with TypeScript 7.1.2 and retain the JSON import attribute in the editor’s
  catalog declaration. The compiler now checks both JSON depth-limit vectors against their generated
  schema type. The runtime validation rules and portable document format are unchanged.
- Updated dependencies [[`60bea40`](https://github.com/kumwe/studio/commit/60bea40798621dc1c46e0c7219b67d8331ff2128)]:
  - @kumwe/studio-core@0.1.0-beta.28
  - @kumwe/studio-media@0.1.0-beta.28
  - @kumwe/studio-preview@0.1.0-beta.28
  - @kumwe/studio-protocol@0.1.0-beta.28
  - @kumwe/studio-renderer-web@0.1.0-beta.28
  - @kumwe/studio-rich-text@0.1.0-beta.28

## 0.1.0-beta.27

### Patch Changes

- [#124](https://github.com/kumwe/studio/pull/124) [`d799a7f`](https://github.com/kumwe/studio/commit/d799a7f9c27eea9ffed9f89c6d88ab8794e064a0) Thanks [@Rolinevdm](https://github.com/Rolinevdm)! - Edit independent parallax tracks in Studio and scroll the canvas to see the result. The public runtime and hosted previews share the same evaluator. Hosts adopt the new parallax enhancement family and advertise motion 1.1.0 to enable the detailed controls.

- [#124](https://github.com/kumwe/studio/pull/124) [`d799a7f`](https://github.com/kumwe/studio/commit/d799a7f9c27eea9ffed9f89c6d88ab8794e064a0) Thanks [@Rolinevdm](https://github.com/Rolinevdm)! - Choose visual column layouts, nest rows within a column and edit proportional or fixed widths and visual order per device. Hosts can opt into the new tracks capability after updating schema and renderer support.

  The authoring module has 64 KiB more room for layout and parallax controls (1,152 KiB total). Public runtime budgets are unchanged.

- Updated dependencies [[`d799a7f`](https://github.com/kumwe/studio/commit/d799a7f9c27eea9ffed9f89c6d88ab8794e064a0), [`d799a7f`](https://github.com/kumwe/studio/commit/d799a7f9c27eea9ffed9f89c6d88ab8794e064a0)]:
  - @kumwe/studio-core@0.1.0-beta.27
  - @kumwe/studio-protocol@0.1.0-beta.27
  - @kumwe/studio-renderer-web@0.1.0-beta.27
  - @kumwe/studio-preview@0.1.0-beta.27
  - @kumwe/studio-media@0.1.0-beta.27
  - @kumwe/studio-rich-text@0.1.0-beta.27

## 0.1.0-beta.26

### Patch Changes

- [#122](https://github.com/kumwe/studio/pull/122) [`a76eeda`](https://github.com/kumwe/studio/commit/a76eedad791bbd9a3840cbbec379d5cc16d407c4) Thanks [@Rolinevdm](https://github.com/Rolinevdm)! - Let a hosted contextual editor bind its authenticated draft preview and edit the measured page directly.
  Refresh the canvas when entry values, the content model or shared website design change.
- Updated dependencies []:
  - @kumwe/studio-core@0.1.0-beta.26
  - @kumwe/studio-media@0.1.0-beta.26
  - @kumwe/studio-preview@0.1.0-beta.26
  - @kumwe/studio-protocol@0.1.0-beta.26
  - @kumwe/studio-renderer-web@0.1.0-beta.26
  - @kumwe/studio-rich-text@0.1.0-beta.26

## 0.1.0-beta.25

### Patch Changes

- [#120](https://github.com/kumwe/studio/pull/120) [`8010e0a`](https://github.com/kumwe/studio/commit/8010e0a3e03f0a508583990c08dc7a696a23fe52) Thanks [@Rolinevdm](https://github.com/Rolinevdm)! - Hosts can opt into the native layout design controls with `includeProductionPresentation: true`.
  Regenerate and migrate layout locks before enabling the option. With `includeProductionContent: true`,
  request the exact versions returned by `createCoreProductionPatterns(coreLayout)` to use Studio's
  starter patterns alongside host fields without shipping pattern trees in deployment JSON.

- [#120](https://github.com/kumwe/studio/pull/120) [`8010e0a`](https://github.com/kumwe/studio/commit/8010e0a3e03f0a508583990c08dc7a696a23fe52) Thanks [@Rolinevdm](https://github.com/Rolinevdm)! - Identify bound host fields by their Model labels in the outline and show a label on the local
  canvas while a field is empty. These hints leave the Entry and published page unchanged.

  Keep shared headers and footers on portable layout revisions when a page uses host-specific field slots.

- Updated dependencies [[`8010e0a`](https://github.com/kumwe/studio/commit/8010e0a3e03f0a508583990c08dc7a696a23fe52)]:
  - @kumwe/studio-core@0.1.0-beta.25
  - @kumwe/studio-protocol@0.1.0-beta.25
  - @kumwe/studio-preview@0.1.0-beta.25
  - @kumwe/studio-renderer-web@0.1.0-beta.25
  - @kumwe/studio-media@0.1.0-beta.25
  - @kumwe/studio-rich-text@0.1.0-beta.25

## 0.1.0-beta.24

### Patch Changes

- [#118](https://github.com/kumwe/studio/pull/118) [`98995e8`](https://github.com/kumwe/studio/commit/98995e8e356a9a46110ebc77fc37b258f4a02401) Thanks [@Rolinevdm](https://github.com/Rolinevdm)! - Respect the reusable type's item composition policy when validating the active Blueprint. An item
  with an authorized layout override can open without a false mismatch diagnostic. Studio still
  checks the item's exact Blueprint coordinates and enforces the type's layout when overrides are denied.

- [#118](https://github.com/kumwe/studio/pull/118) [`bde5865`](https://github.com/kumwe/studio/commit/bde58651e55d2a68d04d0eca6f75f46d6b2e08b2) Thanks [@Rolinevdm](https://github.com/Rolinevdm)! - Allow host layout slots to accept ordinary production blocks alongside required host fields by setting
  `includeProductionContent: true` in the layout factory and the target's `coreLayout`. Hosts opting in
  must regenerate the layout revisions and migrate their locks. Existing layouts keep their revisions by default.
- Updated dependencies [[`bde5865`](https://github.com/kumwe/studio/commit/bde58651e55d2a68d04d0eca6f75f46d6b2e08b2)]:
  - @kumwe/studio-core@0.1.0-beta.24
  - @kumwe/studio-protocol@0.1.0-beta.24
  - @kumwe/studio-preview@0.1.0-beta.24
  - @kumwe/studio-renderer-web@0.1.0-beta.24
  - @kumwe/studio-media@0.1.0-beta.24
  - @kumwe/studio-rich-text@0.1.0-beta.24

## 0.1.0-beta.23

### Patch Changes

- [#114](https://github.com/kumwe/studio/pull/114) [`aa28c06`](https://github.com/kumwe/studio/commit/aa28c063ae0fce3f03a2520bb2b8ab367ec4e557) Thanks [@dependabot](https://github.com/apps/dependabot)! - Rebuild the published JavaScript with Vite 8.4.4 and Rolldown 1.5.1. Hosts should update the editor and renderer assets together with their integrity hashes. The portable document format and host API are unchanged.
- Updated dependencies [[`aa28c06`](https://github.com/kumwe/studio/commit/aa28c063ae0fce3f03a2520bb2b8ab367ec4e557)]:
  - @kumwe/studio-core@0.1.0-beta.23
  - @kumwe/studio-media@0.1.0-beta.23
  - @kumwe/studio-preview@0.1.0-beta.23
  - @kumwe/studio-renderer-web@0.1.0-beta.23
  - @kumwe/studio-rich-text@0.1.0-beta.23
  - @kumwe/studio-protocol@0.1.0-beta.23

## 0.1.0-beta.22

### Patch Changes

- [#115](https://github.com/kumwe/studio/pull/115) [`df16bfc`](https://github.com/kumwe/studio/commit/df16bfc99cb47983cb07e5b7b3e42d80f8182569) Thanks [@Rolinevdm](https://github.com/Rolinevdm)! - Give Layout and Style visual shortcuts in Website, show available page and design tools with descriptions, and remove Modules from the sidebar. Build shared content with normal header and footer blocks. Existing shared items remain editable in Appearance. Hosted editors keep their own content, capabilities and save flow.
- Updated dependencies [[`df16bfc`](https://github.com/kumwe/studio/commit/df16bfc99cb47983cb07e5b7b3e42d80f8182569)]:
  - @kumwe/studio-protocol@0.1.0-beta.22
  - @kumwe/studio-core@0.1.0-beta.22
  - @kumwe/studio-media@0.1.0-beta.22
  - @kumwe/studio-preview@0.1.0-beta.22
  - @kumwe/studio-renderer-web@0.1.0-beta.22
  - @kumwe/studio-rich-text@0.1.0-beta.22

## 0.1.0-beta.21

### Patch Changes

- [#110](https://github.com/kumwe/studio/pull/110) [`9195f02`](https://github.com/kumwe/studio/commit/9195f0231be9cb5917a28ceedfe851cbec51738b) Thanks [@Rolinevdm](https://github.com/Rolinevdm)! - Open shared headers and footers directly from Layout, build from editable starters, and find site controls in one Website menu. Search pages, keep optional page typography under Pages, and use the quieter block outline and settings panels. Existing site profiles, binding resolution and permission checks continue to apply.
- Updated dependencies [[`9195f02`](https://github.com/kumwe/studio/commit/9195f0231be9cb5917a28ceedfe851cbec51738b)]:
  - @kumwe/studio-protocol@0.1.0-beta.21
  - @kumwe/studio-core@0.1.0-beta.21
  - @kumwe/studio-media@0.1.0-beta.21
  - @kumwe/studio-preview@0.1.0-beta.21
  - @kumwe/studio-renderer-web@0.1.0-beta.21
  - @kumwe/studio-rich-text@0.1.0-beta.21

## 0.1.0-beta.20

### Patch Changes

- [#108](https://github.com/kumwe/studio/pull/108) [`c18479c`](https://github.com/kumwe/studio/commit/c18479cb8609aafb6dc4cf3e8b686e0814e3d624) Thanks [@Rolinevdm](https://github.com/Rolinevdm)! - Build shared footers and headers with the Studio block editor, keeping page drafts and shared layouts independent. Improve website navigation, typography, appearance and motion settings. Hosted editors opt into shared layouts through the site regions renderer capability.
- Updated dependencies [[`c18479c`](https://github.com/kumwe/studio/commit/c18479cb8609aafb6dc4cf3e8b686e0814e3d624)]:
  - @kumwe/studio-core@0.1.0-beta.20
  - @kumwe/studio-protocol@0.1.0-beta.20
  - @kumwe/studio-renderer-web@0.1.0-beta.20
  - @kumwe/studio-preview@0.1.0-beta.20
  - @kumwe/studio-media@0.1.0-beta.20
  - @kumwe/studio-rich-text@0.1.0-beta.20

## 0.1.0-beta.19

### Patch Changes

- [#106](https://github.com/kumwe/studio/pull/106) [`054a428`](https://github.com/kumwe/studio/commit/054a4289d5cdabf5fa7e536f5c3bd27b12d445ae) Thanks [@Rolinevdm](https://github.com/Rolinevdm)! - Edit a shared website design separately from page and block overrides. Link heading levels and body text to default, secondary and tertiary roles. Preview responsive type, line and bullet decorations, component styles, navigation and layout. Hosts opt into the new renderer capability and own site revisions independently of page saves.
- Updated dependencies [[`054a428`](https://github.com/kumwe/studio/commit/054a4289d5cdabf5fa7e536f5c3bd27b12d445ae)]:
  - @kumwe/studio-core@0.1.0-beta.19
  - @kumwe/studio-protocol@0.1.0-beta.19
  - @kumwe/studio-renderer-web@0.1.0-beta.19
  - @kumwe/studio-preview@0.1.0-beta.19
  - @kumwe/studio-media@0.1.0-beta.19
  - @kumwe/studio-rich-text@0.1.0-beta.19

## 0.1.0-beta.18

### Minor Changes

- [#104](https://github.com/kumwe/studio/pull/104) [`3cfc3c2`](https://github.com/kumwe/studio/commit/3cfc3c25686922abd6d395baa0244b63b5858232) Thanks [@Rolinevdm](https://github.com/Rolinevdm)! - Edit columns directly from a section. Open a grid to work with its items and icons, keep field bindings when changing layouts, and use labeled media controls to frame an image. Edit inherited page styles or individual text parts, preview each badge tone and adjust motion with a stable selection outline on supported renderers. The new optional Blueprint fields and commands require matching protocol support and explicit host capabilities. Existing block definition revisions stay unchanged.

### Patch Changes

- Updated dependencies [[`3cfc3c2`](https://github.com/kumwe/studio/commit/3cfc3c25686922abd6d395baa0244b63b5858232)]:
  - @kumwe/studio-core@0.1.0-beta.18
  - @kumwe/studio-protocol@0.1.0-beta.18
  - @kumwe/studio-renderer-web@0.1.0-beta.18
  - @kumwe/studio-media@0.1.0-beta.18
  - @kumwe/studio-rich-text@0.1.0-beta.18
  - @kumwe/studio-preview@0.1.0-beta.18

## 0.1.0-beta.17

### Patch Changes

- [#102](https://github.com/kumwe/studio/pull/102) [`d972d43`](https://github.com/kumwe/studio/commit/d972d43342b7d47693835e3e01e6bc21e9ad9edd) Thanks [@Rolinevdm](https://github.com/Rolinevdm)! - Open a block's editor with one click, tap or Enter in the Outline. Back restores the row and its
  position. Panel transitions respect reduced motion. Give blocks thin borders, highlight the active
  row and reveal its drag grip on demand. Space and Block actions select a row for structural edits.

  Expose the existing block animation choices under Settings when the block declares presentation
  controls. Keep linked fields, other design values and host-supplied controls intact. Refresh the
  English authoring catalog and matching corpus records.

- Updated dependencies [[`d972d43`](https://github.com/kumwe/studio/commit/d972d43342b7d47693835e3e01e6bc21e9ad9edd)]:
  - @kumwe/studio-protocol@0.1.0-beta.17
  - @kumwe/studio-core@0.1.0-beta.17
  - @kumwe/studio-media@0.1.0-beta.17
  - @kumwe/studio-preview@0.1.0-beta.17
  - @kumwe/studio-renderer-web@0.1.0-beta.17
  - @kumwe/studio-rich-text@0.1.0-beta.17

## 0.1.0-beta.16

### Patch Changes

- [#100](https://github.com/kumwe/studio/pull/100) [`d479143`](https://github.com/kumwe/studio/commit/d4791438ef9774d65ea7cf95413da0a5592b7f4f) Thanks [@Rolinevdm](https://github.com/Rolinevdm)! - Open existing layouts with a visual outline of their columns and nested blocks. Let authors drag
  blocks in the outline, search for blocks at a specific insertion point and use the selected block's
  toolbar on the page. Group editing controls under Content, Settings and Advanced. Keep bound
  values on the host's Entry editing path. Open standalone rich text fields under strict CSP,
  apply formatting and paste to the selected text inside shadow roots and explain missing media
  connections at the field. Refresh the English message catalog and its corpus
  digest. Existing projects and message overrides require no migration.
- Updated dependencies [[`d479143`](https://github.com/kumwe/studio/commit/d4791438ef9774d65ea7cf95413da0a5592b7f4f)]:
  - @kumwe/studio-rich-text@0.1.0-beta.16
  - @kumwe/studio-protocol@0.1.0-beta.16
  - @kumwe/studio-renderer-web@0.1.0-beta.16
  - @kumwe/studio-core@0.1.0-beta.16
  - @kumwe/studio-media@0.1.0-beta.16
  - @kumwe/studio-preview@0.1.0-beta.16

## 0.1.0-beta.15

### Patch Changes

- [#98](https://github.com/kumwe/studio/pull/98) [`dfb61c9`](https://github.com/kumwe/studio/commit/dfb61c9d8e704edc5228a6c853fc580676571483) Thanks [@Rolinevdm](https://github.com/Rolinevdm)! - Show illustrated blocks, patterns and column layouts in a searchable library. Add page starters and
  selection actions, simplify the inspector and support placing patterns and columns by dragging.
  Compact the rich text toolbar and focus the text for editing. Prevent repeated binding warnings
  when reopening local drafts. Refresh the English authoring catalog and its corpus digest. Hosts can keep existing message overrides.
- Updated dependencies [[`dfb61c9`](https://github.com/kumwe/studio/commit/dfb61c9d8e704edc5228a6c853fc580676571483)]:
  - @kumwe/studio-rich-text@0.1.0-beta.15
  - @kumwe/studio-protocol@0.1.0-beta.15
  - @kumwe/studio-renderer-web@0.1.0-beta.15
  - @kumwe/studio-core@0.1.0-beta.15
  - @kumwe/studio-media@0.1.0-beta.15
  - @kumwe/studio-preview@0.1.0-beta.15

## 0.1.0-beta.14

### Patch Changes

- [#92](https://github.com/kumwe/studio/pull/92) [`f92bf9c`](https://github.com/kumwe/studio/commit/f92bf9c05141cbcfdc5ba4d6713f5635d6af0842) Thanks [@dependabot](https://github.com/apps/dependabot)! - Rebuild the browser and rich-text modules with Vite 8.4.2. Hosts should update the browser assets
  and their integrity hashes together. The portable project format is unchanged.
- Updated dependencies [[`f92bf9c`](https://github.com/kumwe/studio/commit/f92bf9c05141cbcfdc5ba4d6713f5635d6af0842)]:
  - @kumwe/studio-rich-text@0.1.0-beta.14
  - @kumwe/studio-renderer-web@0.1.0-beta.14
  - @kumwe/studio-core@0.1.0-beta.14
  - @kumwe/studio-media@0.1.0-beta.14
  - @kumwe/studio-preview@0.1.0-beta.14
  - @kumwe/studio-protocol@0.1.0-beta.14

## 0.1.0-beta.13

### Patch Changes

- [#89](https://github.com/kumwe/studio/pull/89) [`f5ca161`](https://github.com/kumwe/studio/commit/f5ca161bacff352be1b1d46df5997d82e0edc5bc) Thanks [@Llewellynvdm](https://github.com/Llewellynvdm)! - Keep Outline and Inspector controls reachable on narrow screens. Wrapped mode tabs now have their
  own space above the editing area, so the status footer no longer intercepts taps.

- [#89](https://github.com/kumwe/studio/pull/89) [`b5ee3f7`](https://github.com/kumwe/studio/commit/b5ee3f75c69306b6d23b5cab8ecbde8704479bc8) Thanks [@Llewellynvdm](https://github.com/Llewellynvdm)! - Let admitted extension controls edit missing string fields without adding values to untouched
  Entries. Respect each hosted adapter's declared field kinds and ignore stale control callbacks.

- [#89](https://github.com/kumwe/studio/pull/89) [`f079412`](https://github.com/kumwe/studio/commit/f079412bf3b7b0a2f069913b1f102b88a695a8b1) Thanks [@Llewellynvdm](https://github.com/Llewellynvdm)! - Keep a hosted field adapter inspectable when its required capability is absent. Its precompiled
  extension control is available only when the adapter declares a capability and the host grants it.
- Updated dependencies []:
  - @kumwe/studio-core@0.1.0-beta.13
  - @kumwe/studio-media@0.1.0-beta.13
  - @kumwe/studio-preview@0.1.0-beta.13
  - @kumwe/studio-protocol@0.1.0-beta.13
  - @kumwe/studio-renderer-web@0.1.0-beta.13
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

- [#82](https://github.com/kumwe/studio/pull/82) [`98706e5`](https://github.com/kumwe/studio/commit/98706e5c374a4270af23bb3979e03d1fe8940496) Thanks [@Llewellynvdm](https://github.com/Llewellynvdm)! - Regenerate TypeScript declarations and declaration maps with TypeScript 7.0.2. The exported types and
  runtime contracts are unchanged.
- Updated dependencies [[`7a770db`](https://github.com/kumwe/studio/commit/7a770dbc301b0180f37fa73c89a85028cc6ff9c3), [`0409749`](https://github.com/kumwe/studio/commit/0409749cca11831d49f3015bf22a3cac021d172f), [`98706e5`](https://github.com/kumwe/studio/commit/98706e5c374a4270af23bb3979e03d1fe8940496)]:
  - @kumwe/studio-renderer-web@0.1.0-beta.12
  - @kumwe/studio-core@0.1.0-beta.12
  - @kumwe/studio-media@0.1.0-beta.12
  - @kumwe/studio-preview@0.1.0-beta.12
  - @kumwe/studio-rich-text@0.1.0-beta.12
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

- [#75](https://github.com/kumwe/studio/pull/75) [`c5d4cc7`](https://github.com/kumwe/studio/commit/c5d4cc7c226b6b6da6508bcde6e0456f7125080b) Thanks [@Llewellynvdm](https://github.com/Llewellynvdm)! - Compose the Blueprint workspace as one narrow structure-and-details column beside a full-height page. The
  Outline leads the left column and opens the block palette through an `Add blocks` disclosure (open by default
  on an empty document); the Inspector and the docked Model and Content panels sit beneath it; the page fills
  the right column under a sticky toolbar with the local-canvas caption kept visible as a slim strip at the
  top of the page column. Hovering a rendered block highlights its Outline entry and hovering or focusing an
  entry marks the block on the page with distinct indicators; a single click on the page selects the block and
  reveals its entry without moving focus to a control, while double-click, Enter and F2 still focus its first
  control. Host previews stay pointer-inert in operate mode: hover derives from accepted measurements through
  the shell's own stage, selection stays the renderer's activation report, and dragging still requires the
  edit control, which now sits in the page toolbar. The reference host anchors its measured surface at the stage's start edge so overlay rectangles
  align. A hosted local canvas opens at its desktop width on wide screens when the host sets no initial
  viewport, as the standalone host already does; the base viewport, and therefore where responsive edits are
  written, is unchanged. No protocol, schema or host-adapter shape changes; the English authoring catalog gains
  `studio.shell/add-blocks-toggle` (catalog 1.9.0; the testkit fixture copy moves with it).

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

- [#75](https://github.com/kumwe/studio/pull/75) [`3fd4187`](https://github.com/kumwe/studio/commit/3fd4187d43a03b6dfc628c9ee68438dadf1fb301) Thanks [@Llewellynvdm](https://github.com/Llewellynvdm)! - The Blueprint workspace's left column now navigates in layers. The structure view opens with the whole page
  tree and can open one container at a time into its own level under a header that names the parent (`Back to
Page`, `Back to {parent}`, `Show whole tree`); the details view shows the selected block's inspector sections
  and the docked Model and Content panels under a `Back` control and the selection path, which moves from the
  page column into that header (in the contextual Content and Model modes the docked panel is the details view
  and the `Blueprint` tab returns, so no `Back` is rendered there). A single click on a rendered block opens
  the details view without moving focus; `Edit` and `Open` under the selected entry, `Arrow Right`, `Enter`,
  `F2` and double-click are the other ways in, and `Back`, `Arrow Left` and `Escape` return with focus placed
  on a visible control. Each layer change, and a new block shown in the details view, is announced once; hover
  is not. Layers change visibility only, so
  imperatively mounted authoring controls keep their holder elements. Narrow sheets are unchanged (`Outline`
  and `Inspector` are the two layers). No protocol, schema or host-adapter shape changes; the English authoring
  catalog gains `studio.shell/announce-panel-layer`, `studio.shell/outline-edit`, `studio.shell/outline-open`,
  `studio.shell/outline-whole-tree`, `studio.shell/panel-back`, `studio.shell/panel-back-to` and
  `studio.shell/panel-page`, and extends `studio.shell/outline-hint` (catalog 1.10.0; the testkit fixture copy
  moves with it). The release-asset builders (`scripts/studio-browser-artifacts.mjs`,
  `scripts/studio-enhancement-artifacts.mjs`, `scripts/build-standalone-static-host.mjs`) pin the bundler to
  production bytes for the duration of each build regardless of the invoking process's `NODE_ENV`, so the
  static-delivery budget test measures the bytes a release ships.
- Updated dependencies [[`ebd7f89`](https://github.com/kumwe/studio/commit/ebd7f89a22b0dff56052e79948c654b7399c34af), [`98cdf61`](https://github.com/kumwe/studio/commit/98cdf61f72dafe79579884bd7a39b12dbd8c00de)]:
  - @kumwe/studio-protocol@0.1.0-beta.11
  - @kumwe/studio-core@0.1.0-beta.11
  - @kumwe/studio-media@0.1.0-beta.11
  - @kumwe/studio-preview@0.1.0-beta.11
  - @kumwe/studio-renderer-web@0.1.0-beta.11
  - @kumwe/studio-rich-text@0.1.0-beta.11

## 0.1.0-beta.10

### Patch Changes

- Updated dependencies [[`c9093f1`](https://github.com/kumwe/studio/commit/c9093f17ae0158520db3cd6a810199a39c27cd61)]:
  - @kumwe/studio-protocol@0.1.0-beta.10
  - @kumwe/studio-core@0.1.0-beta.10
  - @kumwe/studio-media@0.1.0-beta.10
  - @kumwe/studio-preview@0.1.0-beta.10
  - @kumwe/studio-renderer-web@0.1.0-beta.10
  - @kumwe/studio-rich-text@0.1.0-beta.10

## 0.1.0-beta.9

### Patch Changes

- [#72](https://github.com/kumwe/studio/pull/72) [`b199beb`](https://github.com/kumwe/studio/commit/b199beb537e9dea4c5035d1051b05b8e9edd0c26) Thanks [@Llewellynvdm](https://github.com/Llewellynvdm)! - Give the keyboard-focusable local canvas and hosted preview stages meaningful group names using their existing localized labels. Assistive technology can now identify these focus stops while Enter and F2 continue opening the selected block's controls.
- Updated dependencies []:
  - @kumwe/studio-core@0.1.0-beta.9
  - @kumwe/studio-media@0.1.0-beta.9
  - @kumwe/studio-preview@0.1.0-beta.9
  - @kumwe/studio-protocol@0.1.0-beta.9
  - @kumwe/studio-renderer-web@0.1.0-beta.9
  - @kumwe/studio-rich-text@0.1.0-beta.9

## 0.1.0-beta.8

### Patch Changes

- [#70](https://github.com/kumwe/studio/pull/70) [`dc21443`](https://github.com/kumwe/studio/commit/dc21443f83d5bee4799fca6f373bba3b1e6ea7ee) Thanks [@Llewellynvdm](https://github.com/Llewellynvdm)! - Keep the Outline panel keyboard accessible when a short workspace makes its empty-state instructions scroll. The named region now has an explicit tab stop and an inset focus indicator, so keyboard access does not depend on having selectable blocks or browser-specific scroll-container focus behavior.
- Updated dependencies []:
  - @kumwe/studio-core@0.1.0-beta.8
  - @kumwe/studio-media@0.1.0-beta.8
  - @kumwe/studio-preview@0.1.0-beta.8
  - @kumwe/studio-protocol@0.1.0-beta.8
  - @kumwe/studio-renderer-web@0.1.0-beta.8
  - @kumwe/studio-rich-text@0.1.0-beta.8

## 0.1.0-beta.7

### Patch Changes

- [#68](https://github.com/kumwe/studio/pull/68) [`130cb5f`](https://github.com/kumwe/studio/commit/130cb5f61981bc069b74f73be021b8f7bdbd9465) Thanks [@Llewellynvdm](https://github.com/Llewellynvdm)! - Apply one per-mount message catalog to the hosted start chooser, contextual editor, and save confirmation.
  Publish the confirmation labels as translatable messages while preserving host-authored consequences and
  isolating each mount's overrides.
- Updated dependencies [[`214b2cc`](https://github.com/kumwe/studio/commit/214b2cc533031cbc315dd039204cca2550a3f859), [`130cb5f`](https://github.com/kumwe/studio/commit/130cb5f61981bc069b74f73be021b8f7bdbd9465)]:
  - @kumwe/studio-core@0.1.0-beta.7
  - @kumwe/studio-protocol@0.1.0-beta.7
  - @kumwe/studio-preview@0.1.0-beta.7
  - @kumwe/studio-renderer-web@0.1.0-beta.7
  - @kumwe/studio-media@0.1.0-beta.7
  - @kumwe/studio-rich-text@0.1.0-beta.7

## 0.1.0-beta.6

### Minor Changes

- [#62](https://github.com/kumwe/studio/pull/62) [`6420d43`](https://github.com/kumwe/studio/commit/6420d43de9e8e7a25702d66dc4fa70910402e0dc) Thanks [@Llewellynvdm](https://github.com/Llewellynvdm)! - Carry block-palette entries onto the measured canvas and drop them through the canonical insert-node command at a geometry-ranked valid destination, with Escape and pointercancel as no-ops and a palette-click plus outline-destination path to the identical placement. Activate a rendered block by double-click or Enter/F2 to focus its typed inspector control. Render the isolated local canvas for hosted sessions that declare no host preview, using the renderer's responsive widths, without changing routes, admission, or authority. Make the command palette a workspace-level layer reachable from every narrow-screen pane, and publish the insertion status message.

- [#62](https://github.com/kumwe/studio/pull/62) [`4ecad92`](https://github.com/kumwe/studio/commit/4ecad929650a690325b0cbfea754332123e8aaec) Thanks [@Llewellynvdm](https://github.com/Llewellynvdm)! - Keep a single rendered canvas and command session mounted while Model, Blueprint, and Content controls move through the contextual inspector. Expose a guarded Entry-value adapter so bound content edits retain their source, retain narrow-screen sheet state, and bound the Blueprint shell's height so its panels scroll internally while the contextual header and footer never overlap it. Local contextual commands now honor the resolved mode subset as well as read-only state.

- [#62](https://github.com/kumwe/studio/pull/62) [`b08774d`](https://github.com/kumwe/studio/commit/b08774df3038bc844afc183d69842607ccacd6b1) Thanks [@Llewellynvdm](https://github.com/Llewellynvdm)! - Render an isolated, responsive local page canvas in public standalone mounts using the canonical web renderer. Preserve Entry bindings, selection, independent lifecycle and restrictive CSP without host or runtime network requirements. Make ordinary palette clicks perform canonical insertion when no host listener handles them, with cancellation and synchronous adapter compatibility. Publish the corresponding local-rendering status messages.

### Patch Changes

- Updated dependencies [[`6420d43`](https://github.com/kumwe/studio/commit/6420d43de9e8e7a25702d66dc4fa70910402e0dc), [`b08774d`](https://github.com/kumwe/studio/commit/b08774df3038bc844afc183d69842607ccacd6b1)]:
  - @kumwe/studio-protocol@0.1.0-beta.6
  - @kumwe/studio-core@0.1.0-beta.6
  - @kumwe/studio-media@0.1.0-beta.6
  - @kumwe/studio-preview@0.1.0-beta.6
  - @kumwe/studio-renderer-web@0.1.0-beta.6
  - @kumwe/studio-rich-text@0.1.0-beta.6

## 0.1.0-beta.5

### Patch Changes

- [#60](https://github.com/kumwe/studio/pull/60) [`f248f0f`](https://github.com/kumwe/studio/commit/f248f0f2bb37a452133ef7ec8bf208e80e42f09b) Thanks [@Llewellynvdm](https://github.com/Llewellynvdm)! - Document live beta versions, current installation and the continuing host integration contract in each
  published package README. Preserve the exact coordinated release pins, runtime contracts, profile claims
  and qualification requirements.
- Updated dependencies [[`f248f0f`](https://github.com/kumwe/studio/commit/f248f0f2bb37a452133ef7ec8bf208e80e42f09b)]:
  - @kumwe/studio-core@0.1.0-beta.5
  - @kumwe/studio-media@0.1.0-beta.5
  - @kumwe/studio-preview@0.1.0-beta.5
  - @kumwe/studio-protocol@0.1.0-beta.5
  - @kumwe/studio-renderer-web@0.1.0-beta.5
  - @kumwe/studio-rich-text@0.1.0-beta.5

## 0.1.0-beta.4

### Patch Changes

- Updated dependencies [[`30c2f82`](https://github.com/kumwe/studio/commit/30c2f8246a346da554bb974842fbc71dde2685b4)]:
  - @kumwe/studio-media@0.1.0-beta.4
  - @kumwe/studio-renderer-web@0.1.0-beta.4
  - @kumwe/studio-core@0.1.0-beta.4
  - @kumwe/studio-preview@0.1.0-beta.4
  - @kumwe/studio-protocol@0.1.0-beta.4
  - @kumwe/studio-rich-text@0.1.0-beta.4

## 0.1.0-beta.3

### Patch Changes

- [`09961a5`](https://github.com/kumwe/studio/commit/09961a540ac4940b6f0a6c03dd672e87493ba90b) Thanks [@Llewellynvdm](https://github.com/Llewellynvdm)! - Publish the coordinated beta from the current source head so the governed GitHub prerelease carries
  the verified browser archive and detached checksum. The previous beta's npm family is fully
  published and provenance-verified, but its prerelease reconciliation is blocked: the publication
  source commit is historical, and workflow tokens cannot create tags at historical commits whose
  workflow files differ from the current branch. Releasing from the current head lets the release
  controller tag its own publication source, closing the recovery gap without privileged credentials.
- Updated dependencies []:
  - @kumwe/studio-core@0.1.0-beta.3
  - @kumwe/studio-media@0.1.0-beta.3
  - @kumwe/studio-preview@0.1.0-beta.3
  - @kumwe/studio-protocol@0.1.0-beta.3
  - @kumwe/studio-renderer-web@0.1.0-beta.3
  - @kumwe/studio-rich-text@0.1.0-beta.3

## 0.1.0-beta.2

### Minor Changes

- Complete the configuration-driven browser distribution for repeated inline mounts, standalone default editing,
  hosted PHP/AJAX operation routing, contextual extension targets, and immutable release-bound asset selection.
  The authoring module and public enhancement runtime are prebuilt, deterministic, minified, content-hashed,
  SRI-bound, budgeted, and deploy without Node.js. The former fixed `@kumwe/studio/browser-bundle` subpath is
  removed; hosts resolve and verify exact bytes through `@kumwe/studio/browser-assets`.

- [#48](https://github.com/kumwe/studio/pull/48) [`bda0fdc`](https://github.com/kumwe/studio/commit/bda0fdcd1a5989c9602be8062cc640ee481ce8ba) Thanks [@Llewellynvdm](https://github.com/Llewellynvdm)! - Add the canonical resource-bound contextual authoring shell with blank, reusable-type, and existing-item
  starts; continuous Model, Blueprint, and Content modes; typed field and Entry-value commands; presentation
  continuity; keyboard mode navigation; and a host-authoritative save-intent event.

### Patch Changes

- Updated dependencies [[`e82d4fa`](https://github.com/kumwe/studio/commit/e82d4fa28160205db6a0b34a6955a0f7d71ccca9), [`d20928d`](https://github.com/kumwe/studio/commit/d20928d00ec4e2126122e09345b28c3861583d25)]:
  - @kumwe/studio-protocol@0.1.0-beta.2
  - @kumwe/studio-core@0.1.0-beta.2
  - @kumwe/studio-media@0.1.0-beta.2
  - @kumwe/studio-preview@0.1.0-beta.2
  - @kumwe/studio-renderer-web@0.1.0-beta.2
  - @kumwe/studio-rich-text@0.1.0-beta.2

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
- Updated dependencies [[`dadb69a`](https://github.com/kumwe/studio/commit/dadb69a904ef774e974fc614832c5b6b01d1f6f1), [`f0a6fb8`](https://github.com/kumwe/studio/commit/f0a6fb8527846da0d5d6f204edf06159e72f2510), [`c55a995`](https://github.com/kumwe/studio/commit/c55a99565aede83fff5b8097cba97d94dc2b006a)]:
  - @kumwe/studio-renderer-web@0.1.0-alpha.10
  - @kumwe/studio-rich-text@0.1.0-alpha.10
  - @kumwe/studio-core@0.1.0-alpha.10
  - @kumwe/studio-media@0.1.0-alpha.10
  - @kumwe/studio-preview@0.1.0-alpha.10
  - @kumwe/studio-protocol@0.1.0-alpha.10

## 0.1.0-alpha.9

### Minor Changes

- [#34](https://github.com/kumwe/studio/pull/34) [`2a1d3e1`](https://github.com/kumwe/studio/commit/2a1d3e1b6d88d771beca97744294ed77d237b66e) Thanks [@Llewellynvdm](https://github.com/Llewellynvdm)! - Define the Version 2 web scope and publish the eight Studio packages as one fixed, machine-verifiable release family.

- [#34](https://github.com/kumwe/studio/pull/34) [`2831591`](https://github.com/kumwe/studio/commit/2831591e5ae4515116ccf0cf5b0ade876d3a2bb0) Thanks [@Llewellynvdm](https://github.com/Llewellynvdm)! - Mount dependency-free, accessible drawing and canonical text-table controls in
  the Studio registry and live inspector, with bounded values, pointer/keyboard
  parity, read-only behavior, and command-backed undo/redo.

- [#34](https://github.com/kumwe/studio/pull/34) [`25f218a`](https://github.com/kumwe/studio/commit/25f218a14d2e9d818df2f67f3032c5a1ed0afb05) Thanks [@Llewellynvdm](https://github.com/Llewellynvdm)! - Add the Studio-owned advanced authoring registry with guided source, chart,
  money, scoped-style, and rich-text controls behind editor-neutral seams.

- [#34](https://github.com/kumwe/studio/pull/34) [`a21706a`](https://github.com/kumwe/studio/commit/a21706a1d5bf3d790b79c46250b17d90a42f49ae) Thanks [@Llewellynvdm](https://github.com/Llewellynvdm)! - Ship canonical section, stack, grid, and columns definitions, theme-validated responsive layout resolution, typed design and recipe controls, and a nested reference renderer path.

- [#34](https://github.com/kumwe/studio/pull/34) [`1578355`](https://github.com/kumwe/studio/commit/1578355d3d4584d06b3a770ae9553fb59faa9bb7) Thanks [@Llewellynvdm](https://github.com/Llewellynvdm)! - Add the host-bound rendered preview region. The shell now consumes a session-scoped `PreviewClient` only when
  resolved feature policy and canonical preview-port operations agree, stages exact drafts through a host-owned
  callback, coalesces synchronous changes deterministically, rejects stale settlements, drives viewports, maps
  selection in both directions through the current marker inventory, preserves focus across reload/teardown,
  and degrades textually without disabling permitted authoring. The reference host exercises the surface over
  its origin-pinned isolated channel while retaining the pinned CSP unchanged.

- [#34](https://github.com/kumwe/studio/pull/34) [`93cb708`](https://github.com/kumwe/studio/commit/93cb7081cf64f03477f9f091f56847db1f11313f) Thanks [@Llewellynvdm](https://github.com/Llewellynvdm)! - Render the host preview as the visual canvas with marker-measured SVG overlays, selection and hover
  state, semantic reorder/reparent drop targets, an explicit preview-interaction boundary, and complete
  keyboard/outline paths for move, restore, inheritance reset, and pattern application.

- [#34](https://github.com/kumwe/studio/pull/34) [`0989099`](https://github.com/kumwe/studio/commit/098909930bba4bf0155ac07ce0c8b5a13710e005) Thanks [@Llewellynvdm](https://github.com/Llewellynvdm)! - Mount host-injected single-media and collection controls with complete browse,
  upload, metadata, orphan recovery, and accessible ordering workflows.

- [#34](https://github.com/kumwe/studio/pull/34) [`884bffc`](https://github.com/kumwe/studio/commit/884bffc53b27c78955f77e2e77cc3f7d6b6c778e) Thanks [@Llewellynvdm](https://github.com/Llewellynvdm)! - Mount Studio-owned authoring controls in the live Lit inspector, route their
  canonical changes through Studio commands, and make the complete first-party
  catalog and patterns the standalone shell defaults.

- [#34](https://github.com/kumwe/studio/pull/34) [`2ef0ce2`](https://github.com/kumwe/studio/commit/2ef0ce27759782a67731fcb8c6dbd1636a1eaccb) Thanks [@Llewellynvdm](https://github.com/Llewellynvdm)! - Ship the host-neutral 45-block production catalog and ten starter patterns, publish portable port
  authoring metadata, and make Studio insertion create schema-valid first-party nodes.

- [#34](https://github.com/kumwe/studio/pull/34) [`dcad5c8`](https://github.com/kumwe/studio/commit/dcad5c83a8b1756323e2b6890b36d68399554967) Thanks [@Llewellynvdm](https://github.com/Llewellynvdm)! - Publish the versioned, machine-readable English authoring message catalog, derive the shell's typed
  message keys from it, and verify catalog copies, keys, and named parameters as part of the contract
  gate.

- [#34](https://github.com/kumwe/studio/pull/34) [`665cc66`](https://github.com/kumwe/studio/commit/665cc660a02efd3d5aebfd3b878e5d3e9a6f7729) Thanks [@Llewellynvdm](https://github.com/Llewellynvdm)! - Resolve all canonical session modes in the Lit shell and derive each mutating affordance from the core permission table, including structural and per-slot hybrid composition bounds.

- [#34](https://github.com/kumwe/studio/pull/34) [`5786796`](https://github.com/kumwe/studio/commit/57867967fe443173eeeda209df30a796bc9c311d) Thanks [@Llewellynvdm](https://github.com/Llewellynvdm)! - Add read-only model `list`/`get` to the public Blueprint host-session seam; immutable exact-coordinate
  field-binding projection with stable diagnostics; model-driven shell selectors that preserve each field's
  declared authoring control; and a portable binding-projection schema, corpus, reference runner, host vectors,
  HTTP mapping, and reference-host example.

- [#34](https://github.com/kumwe/studio/pull/34) [`ad2a4ef`](https://github.com/kumwe/studio/commit/ad2a4ef8ee36cf47e29c066e6692d69d3bc4e8c9) Thanks [@Llewellynvdm](https://github.com/Llewellynvdm)! - Add Studio's host-neutral resource discovery browser with accessible search,
  cancellation, pagination, inspect-only first-party bindings, and opt-in
  canonical resource-reference selection for extension ports.

- [#34](https://github.com/kumwe/studio/pull/34) [`1478b7a`](https://github.com/kumwe/studio/commit/1478b7adb01f22deef55f1002841989e1a152d48) Thanks [@Llewellynvdm](https://github.com/Llewellynvdm)! - Add an explicit Studio-owned sink-free rich-text surface for strict style CSP and Trusted Types
  hosts while preserving Editor.js as the private default, the complete first-party authoring suite,
  and the canonical rich-text JSON contract.

### Patch Changes

- [#34](https://github.com/kumwe/studio/pull/34) [`308adf5`](https://github.com/kumwe/studio/commit/308adf54042f5e2e62baf29574df8b7a449dcb56) Thanks [@Llewellynvdm](https://github.com/Llewellynvdm)! - Keep measured direct-canvas regions in the iframe's unscaled CSS-pixel coordinate space. The preview
  stage now owns responsive overflow while the iframe and its explicitly viewport-sized SVG overlay
  share the same scroll surface, so compact, medium, and expanded canvases remain aligned while panning.

- [#34](https://github.com/kumwe/studio/pull/34) [`eb0a6b9`](https://github.com/kumwe/studio/commit/eb0a6b90362f8f3733ff8118a113137bb54d2e23) Thanks [@Llewellynvdm](https://github.com/Llewellynvdm)! - Expose a fail-closed host selection seam so host-owned insert commands can select their accepted node
  without reaching into the Studio shell's shadow DOM.

- [#34](https://github.com/kumwe/studio/pull/34) [`1d2c89e`](https://github.com/kumwe/studio/commit/1d2c89eb580df1b2924681148f7688c376a7a3a5) Thanks [@Llewellynvdm](https://github.com/Llewellynvdm)! - Harden the coordinated Studio release evidence boundary with stable gate criteria, strict source and artifact verification, safe complete bundle generation, and immutable review workflows.

- [#34](https://github.com/kumwe/studio/pull/34) [`f1417fc`](https://github.com/kumwe/studio/commit/f1417fca723cb41f14429555025ab6a477ae7973) Thanks [@Llewellynvdm](https://github.com/Llewellynvdm)! - Honor the configured initial preview viewport, make the overflowing preview stage keyboard
  focusable, and keep the selected measured region directly manipulable when nested markers overlap.

- [#34](https://github.com/kumwe/studio/pull/34) [`1ca5b2e`](https://github.com/kumwe/studio/commit/1ca5b2e76ad4b9c3846576a66c22c322c9e61132) Thanks [@Llewellynvdm](https://github.com/Llewellynvdm)! - Prefer the deeper semantic destination when measured canvas drop boundaries are geometrically
  coincident, keeping nested slots reachable without changing the candidate set or protocol.

- [#34](https://github.com/kumwe/studio/pull/34) [`bf09a2f`](https://github.com/kumwe/studio/commit/bf09a2f6337f22921409c4fe4e7e5e5435d40fd7) Thanks [@Llewellynvdm](https://github.com/Llewellynvdm)! - Rebase every Blueprint history snapshot onto a host-accepted save revision without advancing local
  state. The Lit shell now accepts the saved snapshot's optional state version, preserves its existing
  history and selection, and reschedules preview staging with the exact rebased revision and digest while
  newer edits remain dirty.

- [#34](https://github.com/kumwe/studio/pull/34) [`1d2c89e`](https://github.com/kumwe/studio/commit/1d2c89eb580df1b2924681148f7688c376a7a3a5) Thanks [@Llewellynvdm](https://github.com/Llewellynvdm)! - Ship deterministic, lock-derived third-party notices and exact dependency license texts in every package tarball.
- Updated dependencies [[`d82f974`](https://github.com/kumwe/studio/commit/d82f97469fc216d85b9986d17cd48f423a6fae1c), [`fbdda1e`](https://github.com/kumwe/studio/commit/fbdda1e1ece32680be6b93b993d7a8dedee98a26), [`3697049`](https://github.com/kumwe/studio/commit/36970498f532288aa7ff747f7eddcf47432abdb3), [`2a1d3e1`](https://github.com/kumwe/studio/commit/2a1d3e1b6d88d771beca97744294ed77d237b66e), [`78ea935`](https://github.com/kumwe/studio/commit/78ea93538f8cb2a9ac5363aca6fe9febdf2fc668), [`6ca9916`](https://github.com/kumwe/studio/commit/6ca9916c06390834a4a7aa62e6f0587f29d4926e), [`1d2c89e`](https://github.com/kumwe/studio/commit/1d2c89eb580df1b2924681148f7688c376a7a3a5), [`a21706a`](https://github.com/kumwe/studio/commit/a21706a1d5bf3d790b79c46250b17d90a42f49ae), [`884bffc`](https://github.com/kumwe/studio/commit/884bffc53b27c78955f77e2e77cc3f7d6b6c778e), [`dc3119c`](https://github.com/kumwe/studio/commit/dc3119c678f3e944de913701adcc4b754b01f4e3), [`a4890cf`](https://github.com/kumwe/studio/commit/a4890cf51803b801d6dafedd4f891eced053582b), [`2ef0ce2`](https://github.com/kumwe/studio/commit/2ef0ce27759782a67731fcb8c6dbd1636a1eaccb), [`dcad5c8`](https://github.com/kumwe/studio/commit/dcad5c83a8b1756323e2b6890b36d68399554967), [`5786796`](https://github.com/kumwe/studio/commit/57867967fe443173eeeda209df30a796bc9c311d), [`bf09a2f`](https://github.com/kumwe/studio/commit/bf09a2f6337f22921409c4fe4e7e5e5435d40fd7), [`bda990a`](https://github.com/kumwe/studio/commit/bda990abbccaae2b1d0386279b9ffbd8d561da8f), [`1d2c89e`](https://github.com/kumwe/studio/commit/1d2c89eb580df1b2924681148f7688c376a7a3a5), [`1478b7a`](https://github.com/kumwe/studio/commit/1478b7adb01f22deef55f1002841989e1a152d48), [`11943aa`](https://github.com/kumwe/studio/commit/11943aac68d2c59b141a38f2e1bf323db38885b1)]:
  - @kumwe/studio-core@0.1.0-alpha.9
  - @kumwe/studio-protocol@0.1.0-alpha.9
  - @kumwe/studio-media@0.1.0-alpha.9
  - @kumwe/studio-preview@0.1.0-alpha.9
  - @kumwe/studio-renderer-web@0.1.0-alpha.9
  - @kumwe/studio-rich-text@0.1.0-alpha.9

## 0.1.0-alpha.8

### Patch Changes

- Updated dependencies [[`ee13122`](https://github.com/kumwe/studio/commit/ee13122787e11c56924173790b6742231eddd3a0), [`ee13122`](https://github.com/kumwe/studio/commit/ee13122787e11c56924173790b6742231eddd3a0), [`ee13122`](https://github.com/kumwe/studio/commit/ee13122787e11c56924173790b6742231eddd3a0)]:
  - @kumwe/studio-protocol@0.1.0-alpha.6
  - @kumwe/studio-core@0.1.0-alpha.8

## 0.1.0-alpha.7

### Patch Changes

- Updated dependencies [[`51e0423`](https://github.com/kumwe/studio/commit/51e0423c857840367e1d18f598665fd228a7a4b7), [`85bb979`](https://github.com/kumwe/studio/commit/85bb9795c49a75070e52169eb82a27c7613ffab1), [`abe6baf`](https://github.com/kumwe/studio/commit/abe6baf6fcfb7ec5df7425b69d34136c4b51f157), [`9f4f95e`](https://github.com/kumwe/studio/commit/9f4f95e208dceca97046af8d1f18c113ff95746e), [`3f89d04`](https://github.com/kumwe/studio/commit/3f89d0446cb8c02fb3cc15e0fe2fd3ae79351004), [`87eb8bf`](https://github.com/kumwe/studio/commit/87eb8bf7a944ee1ca682cf5085456c2e89a967e2), [`7895dae`](https://github.com/kumwe/studio/commit/7895dae03b6ca4b44c8c10e64c1f17291ef5fd44)]:
  - @kumwe/studio-protocol@0.1.0-alpha.5
  - @kumwe/studio-core@0.1.0-alpha.7

## 0.1.0-alpha.6

### Patch Changes

- Updated dependencies [[`b9fade8`](https://github.com/kumwe/studio/commit/b9fade8dcd35670773f696d9c9a93e9c499b480d)]:
  - @kumwe/studio-protocol@0.1.0-alpha.4
  - @kumwe/studio-core@0.1.0-alpha.6

## 0.1.0-alpha.5

### Patch Changes

- Updated dependencies [[`b1132d6`](https://github.com/kumwe/studio/commit/b1132d6c5fe040085f780102c984160638d1dd04)]:
  - @kumwe/studio-protocol@0.1.0-alpha.3
  - @kumwe/studio-core@0.1.0-alpha.5

## 0.1.0-alpha.4

### Patch Changes

- Updated dependencies [[`4bb7480`](https://github.com/kumwe/studio/commit/4bb74808bd58c31728f9643f0e11a6e0ff250f00)]:
  - @kumwe/studio-core@0.1.0-alpha.4

## 0.1.0-alpha.3

### Minor Changes

- [#13](https://github.com/kumwe/studio/pull/13) [`a2975b3`](https://github.com/kumwe/studio/commit/a2975b36300121f1826e1e2f0627e4720f4b2159) Thanks [@lemuelvdm](https://github.com/lemuelvdm)! - Close the threat enforcement registry at fourteen of fourteen and extend the canonical corpus:
  the core gains the deterministic external-URL policy hosts must apply before fetching media or
  embed sources, the testkit gains the non-disclosing external-import drill, the reference host is
  served and verified under a pinned content security policy with no unsafe-inline or unsafe-eval,
  eleven canonical media policy vectors replay against the real upload controller through the
  testkit, and the shell announces preview reload and teardown with a deterministic live-region
  queue while never touching focus.

### Patch Changes

- Updated dependencies [[`a2975b3`](https://github.com/kumwe/studio/commit/a2975b36300121f1826e1e2f0627e4720f4b2159)]:
  - @kumwe/studio-core@0.1.0-alpha.3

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
  - @kumwe/studio-core@0.1.0-alpha.2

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
  - @kumwe/studio-core@0.1.0-alpha.1
