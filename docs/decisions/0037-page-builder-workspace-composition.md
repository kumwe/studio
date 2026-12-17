# ADR 0037: The authoring workspace is a structure panel beside a live page

- Status: proposed
- Scope: workspace composition, structure navigation, hover and selection linkage, insertion destinations,
  column creation
- [ADR 0040](0040-section-layout-and-local-styles.md) refines the Outline for grids and columns
  and extends the inspector with local style commands.

## Context

The shell's wide layout is a four-region editor grid: a permanent block palette above a fully expanded
outline on the left, the canvas in the centre, the inspector on the right, diagnostics and a status bar
below. Each region is correct in isolation (ADR 0025 measured overlay, ADR 0036 local canvas), but together
they read as a form arranged around a small preview rather than as a page builder. Authors expect the shape
that page builders share as common practice: one narrow panel that represents the page as its blocks and
holds the editing details of the selected block, the real page at full size beside it, hover and click
linked in both directions, insertion through an explicit add control at every level, and drag-and-drop with
keyboard and structural-control equivalents.

Measured against today's shell, the gaps are specific. Hover tints only the overlay rectangle and never
reaches an outline entry. A single click selects a block but does not reveal its editing details; focusing a
control needs a double-click, Enter or F2, and on narrow widths that hides the page. The palette is always
visible and inserts into an implicit destination. The inspector lives in a third column. The page sits
scaled inside a bordered well under a heading and a status sentence, inside a fixed-height box. Columns are
one block whose count is edited afterwards, so an empty column has no row, no drop zone and no rectangle.
On the reference host the overlay rectangles are drawn beside the rendered blocks because the measured
surface is centred while the overlay is anchored to the stage origin.

The product contract already fixes the constraints: every pointer gesture needs keyboard and explicit
structural-control parity (`STUDIO-PROD-013`), the host stays authoritative for every durable effect
(`STUDIO-PROD-010`), rendered markup is never edited in place, the local canvas must stay labelled as
non-authoritative (`STUDIO-PROD-014`), and requirement rows are never renumbered.

## Decision

1. **Two regions on wide layouts.** The workspace is one narrow left column and one page column. The left
   column holds the structure, the selected block's details and the add surface; the page column holds the
   rendered page at the full workspace height under a slim toolbar that does not scroll away (preview
   widths, commands, undo and redo, the rendered-preview edit control). Existing region landmarks keep their
   accessible names, and the narrow-container sheet mode with its pane switcher is unchanged. The
   contextual body reserves the actual height of every mode-tab row in addition to the Blueprint
   workspace minimum. When the header wraps or the viewport shrinks, the outer maximized or fullscreen
   workspace can scroll so the footer never covers controls in the Outline or Inspector.
2. **A layered structure panel.** The left column shows one layer at a time: the structure layer lists the
   page's blocks as rows with open and settings actions; the details layer shows the selected block's
   existing inspector sections and the docked Model and Content panels; the add layer is the searchable
   library of blocks and patterns. A layer header carries a Back control and the selection path. ArrowRight
   opens a container, ArrowLeft, Back and Escape return, and each layer change is announced politely. Every
   existing outline operation (move up, down, in and out, duplicate, delete, move to a listed destination)
   stays available on the rows, so no operation depends on a pointer. Layers change visibility, never the
   template identity of the inspector, so imperatively mounted authoring controls keep their holder elements
   and never remount mid-edit.
3. **Hover and selection linked both ways.** One reactive hovered node is shared by the overlay, the panel
   rows and the local canvas. Keyboard focus on a row draws its own dashed indicator on the page, so
   selection, hover and focus remain three distinct, non-colour states; focus is the non-pointer way to find
   a row's block, not a hover alias. A single click on a rendered block selects it, scrolls its row into view
   and opens the details layer without moving focus; Enter, F2 and double-click keep focusing the first typed
   control. On a host-rendered preview the shell obtains hover from passive pointer listeners on its own
   stage that hit-test the latest accepted measurements with the overlay's ancestor-first order and never
   prevent the trusted surface's default action; single-click selection there is the renderer's trusted
   activation report, which the shell routes through the same reveal path, so neither needs edit mode. A
   surface inside a frame delivers no pointer events to the shell, so hover there waits for the preview
   channel to carry it. Moving blocks by drag stays behind the explicit pressed control of ADR 0025, now in
   the toolbar, so links and controls inside the trusted preview remain reachable.
4. **Insertion with an explicit destination.** Every add control (page level, each declared slot, before
   and after the selected row, and the dashed zone drawn in an empty container on the page) opens the add
   layer with a declared parent, slot and position. The insertion request a host may intercept gains an
   optional position; a host that ignores it keeps today's end-of-slot behaviour. The on-page zone is an
   enhancement; the panel control is the parity path.
5. **Columns from existing types.** Column creation inserts a columns block with the chosen number of stack
   children as one batch, so it is one undo step and emits only existing block types; no renderer or wire
   change is needed. The browser insertion request a host may intercept gains an additive optional list of
   operations, which an intercepting host runs as one batch; a host that ignores it inserts the single
   columns block. A model-level column block is a separate future decision.
6. **Honest page region.** The local canvas keeps its visible non-authoritative caption, demoted to a line
   beside the page rather than a heading above it. The measurement origin is the slotted preview surface's
   top-left corner. A host measurer reports rectangles relative to the slotted surface it measures, so the
   host anchors that surface at the stage's start edge instead of centring it; the reference host does so. A
   shell-owned frame that centres surface and overlay together, instead of assuming a stage-anchored
   surface, is a later slice.

## Consequences

ADR 0025 is narrowed, not reversed: hover and selection no longer require the edit control, movement still
does, and geometry still comes only from accepted measurements. The outline, inspector and command palette
keep exposing the complete semantic tree and destination set, so keyboard and assistive-technology users
reach every operation without the layered view. New message keys move the catalog digest and therefore the
release record, the vendored corpus of the PHP realization and the host's translation files. New
requirement rows are appended for mirrored hover, click-to-reveal, layered keyboard navigation, explicit
insertion destinations and holder stability; no existing row changes meaning. The block palette becomes an
`Add blocks` disclosure of the structure panel that opens by default on an empty document and is re-derived
whenever the shell receives a replaced document or session, never closing a library that holds keyboard
focus; narrow sheets are unaffected.

The composition lands in slices on the existing shell element, each shippable and each labelled truthfully:
the frame with hover and click linkage first, then layered navigation, then explicit insertion and columns,
then drag on panel rows. Whether an existing host item opens with its content depends on that host's
composition and policy; for Kumwe App that is an App-side decision inside the boundary of its own ADR 0020
and is tracked there, not here.

## Rejected alternatives

Re-styling the pinned shell from the host was rejected: the host cannot re-lay out the shell's shadow DOM
and the App forbids a host-local page builder. A second shell element built in parallel was rejected
because it duplicates behaviour, message keys and documentation until retirement. Making the host-preview
overlay always enter edit mode was rejected because it intercepts tabs, dialogs and links inside the trusted
preview; hover is obtained from measurements and single-click selection from the renderer's activation
report instead. Carrying hover through the preview protocol and staging unsaved drafts in the host preview
was deferred because it changes the closed message vocabulary and forces a major PHP realization release
before anything is visible. A new column block type was deferred because stack children already give
columns identity, rows and rectangles. Editing rendered markup in place was rejected by the existing
contract boundary.

## Implementation note

Slices 1 (frame, hover and click linkage, origin fix), 3 (layered navigation) and 4 (explicit insertion and
columns) are recorded in `CHANGELOG.md`. The later outline and inspector changes are described below.
Slice 1 implements Decision 1 and the hover, focus, click-reveal and activation-reported
selection of Decision 3, plus the host-side half of Decision 6 (the measured surface anchored at the stage
origin). Slice 3 implements Decision 2 and the "opens the details layer" clause of Decision 3: the structure
layer opens with the whole tree, a container can be opened into its own level under a header naming the
parent, the details layer is the existing inspector under a header with `Back` and the selection path, and
the add surface remains the `Add blocks` disclosure of the structure layer (Consequences) rather than a third
layer; it is hidden with the structure layer while details are shown. The row actions of Decision 2 are
`Edit` and `Open` under the selected row (`Open` only where the row has listed children). In the contextual
Content and Model modes the docked panel is the details layer and the wrapper's `Blueprint` tab is the
return, so the shell renders no `Back`, does not unwind on `Escape` there, and keeps the docked panel when a
structural focus target (a diagnostic's block, for instance) is only listed for that return.

Slice 4 implements Decisions 4 and 5. `Add to page` ends the page level, also on a blank document;
`Add block into {slot}` ends every declared slot of an opened level, an empty one included, and is offered for
each declared slot under a selected container; `Add block before` and `Add block after` sit under the selected
row; the empty page is a dashed zone with its own `Add to page`; and every empty container that may receive a
block is listed by a visible `Empty containers` group of `Add block into {slot} of {parent} ({id})` buttons
under the stage that is rendered whatever the preview state. An empty slot of a pure container (a block with
slots and no content ports) also shows a dashed band in that slot's share of the container on the page (always
on the local canvas, on a host preview only in edit mode); the band is pointer-transparent, so the container
keeps page selection, drag and double-click, and only its centred `+` disc opens the add layer. A content
block with an empty slot, such as a card without actions, draws no band over its content; the list offers that
slot. Each control sets an explicit parent, slot and position, is disabled where no active block may go, and
opens the add layer, whose header names the destination and describes the search field that takes focus. The
block cards, the command palette's inserts and the patterns honour that destination exactly or are disabled;
they are never silently redirected. The destination ends with the insertion or the request that carries it, a
changed selection (the author's, or a host's through `selectNode()`), closing the add layer, `Escape` inside
it (except from a search field holding text), leaving the structure view, or any change to its own collection
(a move, an undo or redo, a removal, its parent ceasing to exist), so a stored position never inserts anywhere
the control did not name. The cancelable insertion request always carries `position`. The `2 columns`,
`3 columns` and `4 columns` cards dispatch the same request with the complete batch of `insert-node`
operations planned by `planColumnsInsertion` in `@kumwe/studio-core`: one `studio.core/columns` with
`{ collapse: 'stack', columns: N }` and N `studio.core/stack` children in its `items` slot, which is one undo
step; the structure rows of those stacks read `Stack, column n of N`. The same three insertions are command
palette entries. The standalone and reference hosts honour `position` (clamped into the collection), execute
`operations` as one batch and select what they inserted through `selectNode()`; the shell completes a
synchronous host's insertion as it does its own. The shell selects the new block and announces its name
once. Insertions, including patterns, focus the new row in a wide layout. A narrow layout hides the
Outline when it returns to the canvas sheet, so focus moves to the visible stage or the selected
structural button. The active sheet switch remains a fallback when the preview is closed. A host that ignores them keeps end-of-slot placement and, for a column
card, inserts the single columns block. The shell-side half of Decision 6 is S6.

### Visual library and selection actions

For `STUDIO-PROD-002`, `003`, `009`, `010` and `013`, a short list of frequently used blocks leads
the docked catalog. Filters and illustrations are presentation choices local to a mount. Each card
remains a named button.
Illustrations use fixed shell geometry, with a neutral symbol for unrecognized identifiers. The
shell does not execute a contribution or load its media to illustrate a card.

The same measured insertion gesture can carry a pattern or a column layout. Each still has a single
canonical command and undo step. Selection actions reuse the inspector, outline commands and explicit
destinations. The shell keeps raw sizing identifiers behind a disclosure when a theme provides no
choices. No new persisted state, schema, permissions, or host operations are required.

### Finding, placing and editing one block

A long nested list obscures which blocks share a row. Showing every property while editing a value also
makes it easy to confuse a reusable binding with the content it supplies. Keep one selection and make
the following changes in the shell (`STUDIO-PROD-003`, `007`, `009`, `010` and `013`).

- Start blank pages with the library open. On populated pages, give that space to the existing
  structure. Authors can dock the library again with **Add blocks**. In edit mode, a toolbar
  beside the selected block reuses the panel's edit, duplicate, insert and delete actions.
- Show columns and their stacked children in the existing semantic outline. An outline drag resolves
  to the same legal positions as the destination selector. Visual grouping supplies no permissions
  and never changes the tree's reading order. Give each row a persistent thin border in the
  Outline. Reveal a grip on the active row so touch users can scroll the rest of the tree.
  The page itself keeps its existing hover, focus and selection indicators.
- Open the editor from either the page or the Outline. Keep **Block actions** and **Space**
  available for selection without navigation. Return to the same row on **Back**. Respect
  reduced motion when transitioning between panels and revealing the block on the page.
- Use one library for two tasks. On wide screens, **+** opens the grouped choices for a named
  insertion point. Docking keeps that point while exposing the page for dragging. Both views use
  the active catalog, including admitted contributions, and the same destination checks.
- Keep Content, Settings and Advanced inside the selected block's inspector. Opening a child from
  its parent adds a return step. Switching sections preserves the session's authoring mode. A bound
  control edits the permitted Entry value. Changing the binding still requires a Blueprint command.
  For a declared presentation control without a host editor, offer the supported animation
  choices in Settings. Merge the chosen value into the base design using the existing command.

The outline, open sections and return path are local presentation state. This adds catalog messages
and changes the corpus digest. Integrators refresh the pinned packages, release record, corpus and
compiled browser assets together. Existing projects need no migration. The command schemas, host
ports, renderer and authority over saves stay unchanged.
