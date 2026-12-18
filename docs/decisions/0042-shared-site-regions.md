# ADR 0042. Build shared header and footer regions with Studio blocks

- **Status** proposed
- **Scope** Shared site design, authoring and web rendering
- Extends [ADR 0041](0041-site-style.md)

## Context

A designer needs to compose a footer once, reuse it across a website and change it
without editing every page. Existing labels, menus and modules must remain usable.

## Decision

Use optional, ordered Blueprint node trees in the [site profile](../contracts/theme.md#shared-header-and-footer).
Each region owns its own ID space. Keep site history, access checks and save operations
separate from page commands. Hosts resolve field references with their normal authorized
data for each page and select the approved site revision. The host must opt in to
the new renderer capability before offering these controls.

Reuse canonical node shapes and built-in property and slot checks. Reject malformed
input, duplicate IDs and unsupported extensions before rendering. The renderer keeps
page styles, DOM identities and authoring targets isolated across trees.

## Compatibility and proof

Profiles without regions retain their existing meaning. The [valid theme](../../schemas/examples/theme.example.json)
and [negative fixture](../../schemas/invalid/theme.unsafe-site-region.json) cover the wire change.
Tests cover nested layouts, binding preservation, invalid imports, independent IDs and
unchanged page data. This decision contributes to `STUDIO-PROD-003`, `010`, `011`, `013`
and `014`. Adoption and publication remain host decisions.
