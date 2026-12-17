# ADR 0040. Separate section layout, collection editing and local styles

- **Status** proposed
- **Scope** Blueprint commands, workspace navigation, media controls and web rendering
- Extends [ADR 0037](0037-page-builder-workspace-composition.md) and
  [ADR 0005](0005-bounded-design-language.md). Adds three Blueprint commands to the mode table in
  [ADR 0011](0011-editing-modes.md).

## Context

Authors need to see where a block sits in a section. Expanding every card and button in each
collection obscures that structure. A grid already has an item editor. The same separation matters
for styling. An author changing a card title's color needs to keep the field supplying that title
and the layout shared by other entries.

## Decision

Show the columns of a section in the Outline. Show a grid once and let its editor list its items.
Keep each item, including its actions, addressable by its existing ID. Translate section controls
into one reversible batch over the current Columns and Stack contracts. Reducing the number of
columns per row wraps the remaining items. Keep explicit controls alongside drag and drop.
See [authoring controls](../contracts/authoring-controls.md).

Keep the animation kind under `properties.design.animation`. Add two optional
[Blueprint node members](../contracts/blueprint.md#local-text-and-motion) for timing and travel
parameters and for local heading and body styles. This preserves the exact bytes of every locked
block definition, including existing layout revisions. A separate command replaces or clears
each override. Presentation follows the node when a host supplies a different field value.

Store page text defaults once on the Blueprint. Resolve each choice when rendering. This lets
a new block inherit the page font and lets an existing block keep a different color. Applying
defaults to every node as explicit styles would erase this distinction and make a page edit
depend on the number of blocks. The page command has its own permission boundary and renderer
capability. The locked theme remains shared by other pages.

The [web renderer](../contracts/renderer-web.md#local-appearance) owns selectors, icons, font
stacks and keyframes. The author selects bounded values. Framing uses the existing media
reference. Controls describe the effect and units and expose only parameters that apply to the
current effect. Reduced motion preserves readable content.

## Compatibility and proof

Existing documents require no rewrite. The new members change the schema and corpus digests.
A host must update validation, persistence, preview and delivery before opting into each
[renderer feature](../contracts/commands.md#local-style-commands). Older closed schemas reject
new members. Preserve an original draft when a reader cannot support it. The layout, Entry and
Model continue to use their own permissions, revisions and save operations.

The [page typography](../../schemas/vectors/command/set-page-typography.json),
[local typography](../../schemas/vectors/command/set-typography.json) and
[motion](../../schemas/vectors/command/set-motion.json) vectors pin the new reducers and their
inverses. Verify mode and capability rejection before history changes, retain bindings on a
section edit, and exercise keyboard selection, return navigation, responsive wrapping and
reduced motion with the same page. This addresses `STUDIO-PROD-003`, `STUDIO-PROD-009`,
`STUDIO-PROD-010`, `STUDIO-PROD-013` and `STUDIO-PROD-014`.
