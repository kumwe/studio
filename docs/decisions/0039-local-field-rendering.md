# ADR 0039. Render admitted value fields on the local canvas

- Status: proposed
- Scope: hosted local authoring, semantic web renderer
- Extends [ADR 0036](0036-public-local-canvas.md) and [ADR 0038](0038-host-extended-core-layout-revision.md)

## Context

A target can admit its own field blocks into core layout slots. Inserting or moving a field works, but
the local page reports an unsupported block even when the author can edit its value. Invoking a host
renderer in the page would make local editing depend on a network service and a second trust boundary.

## Decision

When the host disables preview, Studio derives a per-mount list of simple field coordinates from the
target's required layout children after contribution resolution and exact session lock checks. The
[deployment contract](../contracts/studio-deployment.md) defines eligibility. A node cannot nominate
itself as a field. An exact type and version use the admitted port's value type for an escaped text
projection through the [semantic renderer](../contracts/renderer-web.md). The renderer keeps the same
node wrapper and gives even an empty value a selectable area on the authoring canvas.

## Consequences and proof

The additional render context lives in memory. The target, block, binding, Entry and deployment schemas
and their serialized fixtures are unchanged. No migration, custom executable, published rendering
capability, new HTTP operation or additional host authority follows from this decision. Hosts install
the coordinated browser build to receive the change. The host still determines published output.

The hosted runtime tests exercise a bound child, an Entry edit and a rejected shape. Renderer tests
cover supported values, empty fields, mismatched versions, bounds, inert data and lack of opt-in.
The existing standalone and public rendering suites continue to check their separate output contracts.
