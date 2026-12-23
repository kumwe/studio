# ADR 0047. Use the resolved host preview in contextual authoring

- **Status** proposed
- **Scope** STUDIO-PROD-003, 007, 010, 013 and 014
- Extends [ADR 0023](0023-shell-preview-surface-binding.md) and [ADR 0025](0025-measured-preview-visual-canvas.md)

A host with a complete draft stager can bind the contextual canvas at mount. The runtime supplies
the exact configured HTTP preview port and the contextual element to the precompiled binding factory.
The editor owns one session, history and overlay. The host owns authentication, validation of the
complete draft including current entry values, same-origin presentation and measurements.

An enabled session without the factory or either preview operation fails closed. Existing deployments
with preview disabled keep local rendering. There are no schema, protocol or serialized artifact
changes. The host can request editing on first paint. The pressed control still switches to operation,
keyboard controls remain available, and a stale render has no selectable geometry.

Editing a shared region opens its own detached block workspace. It never submits a shared-region
document as the page. The page re-stages after the shared design changes.
