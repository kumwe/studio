# ADR 0043. Use one website menu and open shared layouts directly

- **Status** proposed
- **Scope** Studio browser authoring, STUDIO-PROD-003, 007, 010, 013 and 014
- Extends [ADR 0042](0042-shared-site-regions.md)

Website is the route from the page outline to Layout, Style, Pages, Templates,
Menus, Modules and Settings. The host supplies the page list and approves navigation.
Global typography remains in Style. Preserve the optional page typography command in
a disclosure under Pages or on the outline for a host without website editing.
An existing block override remains independent of both.

Layout opens the authorized header or footer editor in one step. Its appearance
and shared navigation controls operate on the same validated site draft. New
layouts use ordinary editable blocks. No browser action changes the host's
capability grant or copies a page value into a shared design. Replacing the
site retires the region session. Leaving it restores the original page session.

The message catalog changes. No document shape, host operation, theme pin, renderer,
content binding or migration changes. The existing valid and invalid region fixtures
apply. See the site design unit tests and the shared layout browser journey.
