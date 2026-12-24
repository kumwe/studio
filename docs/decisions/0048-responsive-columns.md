# ADR 0048. Compose nested rows and responsive columns

- **Status** proposed
- **Scope** STUDIO-PROD-003, 005, 009, 010, 013
- Extends [ADR 0040](0040-section-layout-and-local-styles.md)

The layout picker composes existing Columns and Stack nodes. A row is a Columns node with one
Stack per cell. A stack can hold other rows. Changing the layout of one row preserves sibling
rows, IDs, bindings and the sequence of children. Each change is one reversible batch, subject
to normal slot permissions, command limits and depth bounds. Keyboard users can select a
preset, add a row and change a width directly in the inspector.

Keep optional per-viewport width and order choices on the Blueprint node, as with local text
and motion. This preserves locked block definitions and existing equal-width layouts. The
[tracks command](../contracts/commands.md#column-tracks) and renderer capability negotiate
the new behaviour. Old readers must retain a draft they cannot validate until they support
the new schema. Hosts update schema, rendering and storage together before advertising support.

The document stores only bounded integers and boolean choices. The renderer generates scoped
CSS, including a shrinking limit for fixed widths in narrow cells. Reversing a row changes
visual order only. Authors should keep meaningful reading and focus order in the source and
use structural movement when that order needs to change.
