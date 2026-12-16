# Keyboard reference

This table is normative for the reference web shell. Every structural operation listed here is a
keyboard path to the same canonical command a pointer gesture dispatches; none of them is an
alternative semantics. Shortcuts are announced in the outline's visible hint line, so discovery
does not depend on this document.

## Outline

| Keys                                                                             | Operation                                                                                                                                                                                                          |
| -------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `Tab`                                                                            | Enter and leave the outline region in document order                                                                                                                                                               |
| `Arrow Up / Arrow Down`                                                          | Move focus between outline entries                                                                                                                                                                                 |
| `Enter`                                                                          | Open details and focus the first available editing control                                                                                                                                                         |
| `Space`                                                                          | Select the focused entry and stay in the Outline for structural actions                                                                                                                                            |
| `Alt+Arrow Up`                                                                   | Move the focused node earlier in its collection (`reorder-children`)                                                                                                                                               |
| `Alt+Arrow Down`                                                                 | Move the focused node later in its collection (`reorder-children`)                                                                                                                                                 |
| `Ctrl+D` / `Meta+D`                                                              | Duplicate the focused node (`duplicate-node`)                                                                                                                                                                      |
| `Delete`                                                                         | Delete the focused node (`remove-node`)                                                                                                                                                                            |
| `Arrow Right`                                                                    | Open the focused container as the panel's current level; on a block without children, open its details and focus its first control. A modified arrow is not consumed                                               |
| `Arrow Left`                                                                     | Return to the parent level; the container that was opened takes focus. At the page level, or with a modifier, the key is not consumed                                                                              |
| `Escape`                                                                         | Return from a nested item to its parent inspector, from details to the focused Outline entry, or from an opened level to its parent                                                                                |
| `Back` / `Show whole tree`                                                       | The same returns as buttons in the panel header; `Edit` and `Open` under the selected entry are the pointer paths                                                                                                  |
| `Add to page` / `Add block into {slot}` / `Add block before` / `Add block after` | Native buttons at the end of the page level, at the end of each slot of an opened level and under the selected row; each opens the add layer for that exact parent, slot and position and focuses its search field |
| Destination selector                                                             | Move to any valid root/slot position (`move-node` or `reorder-children`)                                                                                                                                           |

After a deletion, focus moves to the previous sibling entry, then the parent, then the first
entry; after duplication, focus moves to the copy. The polite live region announces every outcome,
including failures.

The panel header names where the author is: `Back to Page` or `Back to {parent}` beside `Add blocks`, then
the level's name beside `Show whole tree`, on an opened level; `Back` with the selection path on the details
view. `Escape` reaches the panel only after an active drag cancel, the command palette and a pending add
destination have had their turn (drag cancel, then palette close, then clearing the add destination, then
the panel unwind), only when it originates in the panel's own chrome — a text input, select, editable region
or imperatively mounted control keeps its own `Escape` — and not in the contextual Content and Model modes,
where the docked panel is the details view, no `Back` is rendered and the `Blueprint` tab returns. Each
layer change, and a new block shown in the details view, is announced once; hover is not.

### Inserting at a named position

Each **+** opens the library and focuses the search field. Its description names the destination
as `Adding to {collection}, position n of m`. On a wide screen **Browse all blocks** expands
the docked library. **Dock in sidebar** retains the pending destination and focuses search.
A block, pattern or command palette insert that cannot use that position is disabled.

While the search field contains text, `Escape` belongs to the field. Pressing `Escape` in the empty
field or elsewhere in the chooser clears the pending destination and returns to the dock on wide
screens. The destination also expires when the library closes, the selection changes (including
`selectNode()`), the author leaves the structure view or a move, removal, undo or redo changes
the destination collection.

An empty page offers **Add to page**. Each empty container has a native button labelled
`Add block into {slot} of {parent} ({id})` in the **Empty containers** group under the page.
The identifier distinguishes otherwise identical containers. The column cards
(`2 columns`, `3 columns`, `4 columns`) insert a columns block with that many stack children as
one undoable step, announced once, and those stacks' entries read `Stack, column n of N`.

## Command palette

The palette is a labelled region containing a labelled filter input and a list of real buttons —
deliberately not an ARIA combobox. Tab enters and leaves it in document order; the keys below are
layered on top. Every entry dispatches the same canonical command as its outline or block-palette
counterpart, with identical disabled and read-only rules. Filtering is a case-insensitive
substring match on the localized entry label.

| Keys                | Operation                                                            |
| ------------------- | -------------------------------------------------------------------- |
| `Ctrl+K` / `Meta+K` | Open or close the palette (also available as the `Commands` button)  |
| `Arrow Down`        | From the input, focus the first enabled result; then the next result |
| `Arrow Up`          | Focus the previous result; from the first, return to the input       |
| `Enter`             | Run the focused result; from the input, run the first enabled result |
| `Escape`            | Close the palette and return focus to the invoking element           |

## Visual canvas direct manipulation

The current host-rendered preview is the visual canvas when measured geometry is available. Its
`Select and move rendered blocks` pressed-state control creates an explicit edit/operate boundary:
operate mode leaves trusted preview links and controls reachable and already shows measured hover and
activation-reported single-click selection; edit mode additionally exposes drop regions and dragging, where
a pointer press selects and movement of at least four CSS pixels begins a drag; same-collection destinations
dispatch `reorder-children`, while cross-root or cross-slot destinations dispatch `move-node`. Edit mode also
draws a dashed band in each empty slot of a pure container (a block with slots and no content ports) that
may receive a block, in that slot's share of the container (the local canvas always draws them). The band
itself is pointer-transparent, so a press anywhere else in the empty container still selects or drags it and
a double-click still activates it; only the `+` disc at the band's centre takes the pointer, and releasing
the primary pointer button on it opens the add layer for that slot, the same destination as its button in
the `Empty containers` list under the page. A drag that ends over the disc keeps its own outcome. A content
block with an empty slot (a card without actions, for instance) draws no band over its content; its button
in the list is the way in.

A click or tap on an Outline row opens its details. To stay in the Outline, use **Block actions**
or press **Space**. Drag a row with the mouse. On a touch screen, tap the block and choose
**Back**, then drag the selected row's dotted grip. Swipe elsewhere to scroll. Drop on the upper or lower half of another row to place
the block before or after it. Drop on a marked empty slot or a visible slot heading to append
the block. You can also drop it directly on the editable page. The selected row's **Move block
to another position or slot** selector and the command palette offer the same valid destinations
(SR-017, SR-039). Each choice names the parent node ID, slot and exact position. Slot constraints,
session permissions, modes, locked subtrees and hybrid composition boundaries determine the valid
choices before the shell considers geometry.

The SVG drop indicator is paired with a textual status naming the destination. `Escape` is captured for an
active drag even if pointer capture or rerender changed focus; `pointercancel` has the same effect. Either
path releases capture, announces cancellation and dispatches no command. Read-only and mode-forbidden
sessions expose no move target. The structural chip canvas retains its tested same-collection drag only as
the degraded fallback when no bound preview is available.

A block, pattern or column layout can be carried onto the measured canvas. A press stays an ordinary click; four
CSS pixels of movement begin the carry, the same drop indicator and textual status name the destination,
and the drop dispatches `insert-node`, `apply-pattern` or one columns `batch` at a compatible position.
The shell ranks only destinations the palette
click, command palette, and outline already admit (document roots outside hybrid composition, plus every
slot whose accepted types, hybrid bounds, and cardinality allow the block). `Escape` and `pointercancel`
change nothing and the compatibility click that follows a carry inserts nothing. The non-drag paths to the
identical placement are an add control naming that destination followed by the palette click, or a palette
click followed by the outline destination selector.

The workspace is one container-queried grid. Below its narrow breakpoint the `Workspace panels`
navigation shows `Canvas`, `Blocks`, `Outline`, and `Inspector` as pressed-state buttons over mutually
exclusive sheets; an add control brings the `Blocks` sheet forward and a completed insertion returns to the
canvas sheet. Selection, history, and the rendered page persist across sheets. The command palette is a
workspace-level layer, so `Ctrl+K` reaches it from any sheet and `Escape` returns focus to the invoking
control.

## Inspector

The inspector opens one section at a time. `Tab` visits the section summaries and the open
section's controls in document order. Use `Enter` or `Space` on a summary to open that section,
or `Arrow Left` and `Arrow Right` to move between summaries in visual order. Selecting an open
Settings or Advanced summary returns to Content.

- **Content** starts with typed port editors, custom controls and resource bindings. A block with
  only properties puts its typed editors here too. Containers list children by slot. Choose a
  child to edit it, or add a block to an available slot. **Dynamic content** opens Advanced at
  the projected field controls where available. Selection actions follow the editors.
- **Settings** groups typed properties, theme recipes, design tokens and layout sizing. Without
  a theme vocabulary the raw size identifiers are inside **Layout**.
- **Advanced** shows projected field bindings first when available, followed by the block's
  identifier and type, JSON property values with **Unset** and **Add property**, remaining
  binding controls and active viewport overrides. A host may label the section using its existing
  **Advanced properties and bindings** translation.

Permissions apply in every section. Editing a bound value uses the authorized Entry adapter and
preserves the Blueprint binding. **Back** and `Escape` from the panel controls return from a child
opened through Content to its parent inspector and focus that item's button. Continue back to
return to the selected Outline entry. Text editors, inputs and selectors retain their own keyboard behavior.

Clicking a block on the page opens its details without moving focus into the editor. Double-click
the block or press `Enter` or `F2` with the stage focused to focus the first available editing
control. The header's **Back** control is the fallback when no editor accepts focus.

Every responsive value carries its provenance as text, never as color or position alone: an
override row states `Overridden for the {viewport} viewport: {value}`, a property the active
viewport does not override states `Inherited from base: {value}`, and base property rows are
marked `Base value`.

| Keys              | Operation                                                                                           |
| ----------------- | --------------------------------------------------------------------------------------------------- |
| `Tab`             | Move through the inspector controls in the documented order                                         |
| `Enter`           | In a raw property input, parse the text as JSON and commit it                                       |
| `Escape`          | In a raw property input, revert to the committed value and announce the cancellation                |
| `Escape`          | From a panel button, switch or disclosure, return to the parent inspector or selected Outline entry |
| `Enter` / `Space` | Activate the focused unset, add, set-binding, or remove button                                      |

Property commits dispatch `set-property`, unset buttons `unset-property`, a model field selection or the
legacy binding form dispatches `set-binding`, and binding removal dispatches `remove-binding`. A model field
selector contains only compatible, visible fields from the Blueprint's exact locked model and uses native
select keyboard behavior; its adjacent disabled control preview is not an entry-value editor. When model
reads are advertised but the projection is unavailable or mismatched, Studio offers no free-form substitute.
Override rows dispatch the same property
commands carrying the active viewport of the viewport switcher, and their announcements name that
viewport — this is the non-visual path to responsive resize work. Invalid JSON never dispatches:
the polite live region announces the invalid value and the text stays in the input for
correction. A command the session rejects as stale, conflicting, or read-only is announced with
recovery guidance, focus stays on the triggering control, and the inputs revert to the document's
committed values.

Each property with responsive overrides also has a `Reset inheritance` button. It dispatches the
top-level `reset-inherited-property` command, removes every viewport override for that property, leaves the
base value untouched, and announces the result. It is disabled when no override exists or the session mode
forbids the command.

## Patterns and restoration

Hosts may supply active, validated patterns. Each appears as a real button in the block palette and command
palette; activating it dispatches `apply-pattern` after the shell resolves a valid destination and complete
ID map. `Restore last deleted block` dispatches `restore-node` for the newest currently valid entry in the
bounded shell restore journal. Both controls are keyboard-native, obey the same mode/read-only rules as
their commands, and announce success through the polite live region.

### Design tokens and recipes

The Design section is present when the selected block names controls supplied by the active
`ThemeDocument`. Each native selector contains only the theme's declared choices. On the base viewport
it dispatches `set-property` for the base token; on another viewport it dispatches the same command with
that viewport, and the adjacent text states whether the value is inherited or overridden. `Remove`
dispatches the matching `unset-property`. A recipe selector is present only for recipes targeting the
selected block. Choosing one expands the recipe through the core's deterministic operation generator and
dispatches one atomic `batch`; it never mutates styles outside the command history.

### Layout size roles

The Layout section edits the named size role of each layout axis (`inline` and `block`) for the
selected node. Its rows render the base assignment (`Base: half` or `Base: none`) and, while the
viewport switcher is on a non-base viewport, that viewport's provenance (`Overridden for the
Narrow viewport: full` or `Inherited from base: half`) as text. The role control targets the base
assignment while the switcher is on the base viewport (or the host supplies no viewports),
dispatching `set-size-role` without a viewport; on any other viewport it targets that viewport's
override and the command carries the viewport — the same base-versus-override split the
responsive property editor dispatches with. The `Remove` button dispatches `unset-size-role` for
the same context and is disabled while the targeted assignment is absent. Announcements name the
axis, the role, and — for overrides — the viewport.

The role control is a native `<select>` populated from the active theme's declared size-role
vocabulary — the choices of its `size-role` design controls, supplied to the shell by the host
alongside the theme's viewports. Operating the select is native keyboard interaction (arrow keys,
`Enter`, `Escape` to close without choosing); committing a choice dispatches immediately, and the
placeholder entry is disabled so closing the picker without a choice dispatches nothing. When the
active theme declares no size roles, the section states that textually and offers no controls —
never a free-text input. Only when no theme vocabulary is available at all does the control fall
back to a validated identifier input:

| Keys     | Operation                                                                        |
| -------- | -------------------------------------------------------------------------------- |
| `Enter`  | In the fallback role input, validate the lower-case identifier and commit it     |
| `Escape` | In the fallback role input, revert to the committed role and announce the cancel |

An identifier that fails validation is announced through the polite live region and dispatches
nothing; the text stays in the input for correction.

## Global

| Keys                                                                     | Operation |
| ------------------------------------------------------------------------ | --------- |
| Undo control (`Undo` button; browser shortcut forwarding is host policy) | `undo`    |
| Redo control (`Redo` button; browser shortcut forwarding is host policy) | `redo`    |

## Conformance

These interactions are executable assertions in
`packages/studio-lit/test/kumwe-studio.test.ts`,
`packages/studio-lit/test/command-surfaces.test.ts`,
`packages/studio-lit/test/layout-blocks.test.ts`,
`packages/studio-lit/test/inspector.test.ts`, and
`packages/studio-lit/test/model-bindings.test.ts`,
`packages/studio-lit/test/layout-editing.test.ts`,
`packages/studio-lit/test/local-canvas.test.ts`, and
`packages/studio-lit/test/preview-surface.test.ts`: keyboard dispatch, disabled states at
collection edges and in read-only sessions, live-region announcements, pointer-drag reordering and
cancellation, measured reparenting parity, inspector editing with its Tab order and conflict recovery,
inheritance reset, size-role editing with its provenance, pattern/restoration surfaces, single-click
selection that reveals the outline entry without moving focus to a control (SR-032), layered structure
navigation with its returns, focus targets and single announcements (SR-035), explicit insertion
destinations carried by every add control with their non-drag parity (SR-036), columns created as one batch
and one undo step (SR-037), holder stability of imperatively mounted controls across layers (SR-038), and
the documented focus targets are all verified there.
The section controls (SR-040) and bound Entry editing (SR-041) have focused coverage in
`packages/studio-lit/test/inspector-tabs.test.ts` and `packages/studio-lit/test/hosted-canvas.test.ts`.
`e2e/specs/structure-map.spec.ts` covers outline dragging (SR-039). `e2e/specs/builder.spec.ts`
checks the chooser, sidebar and selection toolbar (SR-042). The browser assertion in
`e2e/specs/visual-canvas.spec.ts` proves the real SVG hit target, pointer/keyboard `move-node` identity,
cancelled-drag no-op and zero CSP violations. A change to this table without a matching assertion change is
a contract violation.
