# Interaction model

Studio interactions are projections of serializable commands over immutable draft state. UI components dispatch intent; they do not mutate the protocol tree directly.

## Command path

```mermaid
flowchart TD
    A["Pointer, keyboard, form, or SDK intent"] --> B["Typed command"]
    B --> C["Policy and invariant checks"]
    C --> D["Deterministic state transition"]
    D --> E["Inverse/history record"]
    D --> F["Validation projection"]
    D --> G["Host preview request"]
    F --> H["Accessible diagnostics"]
    G --> I["Authoritative host rendering"]
```

Commands identify artifact version, target node or field, operation, arguments, actor/session context supplied by the host, and idempotency/concurrency metadata where required by the relevant boundary. The portable reducer cannot authorize an actor; it can reject structurally invalid intent and preserve deterministic behaviour.

## Selection and focus

- Selection is application state; DOM focus is an accessibility mechanism. Changing one must not unexpectedly destroy the other.
- Canvas, Outline, and Inspector represent the same selected node and stable path.
- Hover is a transient linkage between the page and the outline: it is shown on both, never announced, and
  never moves focus or scrolls the panel; a focused outline entry is indicated on the page distinctly from
  hover and selection.
- After insert, move, or delete, focus moves to a documented logical target and is announced when necessary.
- A single click on the page opens the selected block's details without moving focus. Opening a
  child from its parent's inspector adds a return step. Back retraces that step. Returning to the
  structure puts focus on the selected entry.
- Nested interactive previews have an explicit edit/operate boundary so an author can select a block without accidentally activating it.
- Escape unwinds the current interaction layer; it never silently discards a draft.

## Placement and movement

Every placement operation resolves to `parent slot + ordered position`. Pointer drag, keyboard move mode, Outline buttons, and host automation issue the same command form. Valid targets come from block slot constraints, policy, and compatibility; visual geometry cannot create an otherwise invalid tree.

- Every add control names its destination explicitly (parent, slot, position) before a block is chosen; the
  add layer shows it, the shell inserts the chosen block exactly there, and the insertion request a host may
  intercept carries it. A destination whose collection changes in any way before a block is chosen (a move, an
  undo or redo, a removal) ends, so a stored position never names a place the control did not. An add control
  or on-page band is offered only where the insertion rule that lists the drop destinations admits at least
  one block.
- Creating columns is one batch of existing block types (a columns block and its stack children) and one undo
  step.

In the reference web shell, an accepted preview marker map is measured through the canonical channel and
projected as a CSP-safe SVG overlay. Geometry ranks insertion boundaries for the already-valid destination
set; it never supplies node identity, slot compatibility, permission or mode authority. Reorder destinations
dispatch `reorder-children`, cross-collection destinations dispatch `move-node`, and the outline selector and
command palette call the same dispatcher as pointer drag. An explicit edit/operate toggle keeps the overlay
from intercepting trusted preview interaction by default.

Keyboard movement must support:

- select and enter move mode;
- enumerate valid destinations without requiring spatial inference;
- move before, after, or into a compatible slot;
- cancel without mutation;
- announce the result and new position.

The outline destination selector is the reference shell's discoverable keyboard move mode: it enumerates
every compatible root/slot position with parent identity and exact ordinal. A drag from the outline
uses this same set of positions. Its column is a visual cue only. `Escape` or `pointercancel` cancels the
gesture without sending a command. The fallback canvas retains controls for reordering blocks in the
same collection when preview measurements are unavailable.

## Sizing and responsive intent

Handles select a bounded semantic value supported by the active layout block and design profile. A handle may feel direct, but it snaps to allowed spans/roles and exposes the identical choice in the Inspector. Exact pointer coordinates are transient UI state and never serialized.

## Inline editing

Inline editing is limited to a block's declared editable ports. Rich text uses a bounded document schema and deterministic JSON, with paste normalization and host-side validation. Structural shortcuts do not fire while a text editor owns the relevant keystroke. Content values and blueprint defaults remain distinct.

## History

Undo and redo operate on accepted local commands and their inverses, not DOM snapshots. Host save, workflow, publication, and remote collaboration boundaries are visible in history. A command that cannot be safely replayed against a new base revision produces a conflict; it is not silently dropped or coerced.

## Diagnostics and recovery

Errors have stable codes, severity, artifact path or node identity, translated message keys, and optional safe recovery actions. The interface supplies a summary and contextual markers. Raw server exceptions, secret values, and untrusted markup are never rendered as diagnostic content.

Draft recovery preserves the last known valid serialized artifact and the command journal required by policy. Recovery storage is host-controlled or explicitly negotiated; Studio never assumes that local browser storage is an authorized persistence tier.
