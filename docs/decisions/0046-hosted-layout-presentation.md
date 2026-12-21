# ADR 0046. Offer presentation and starter patterns on hosted layouts

- **Status** proposed
- **Scope** STUDIO-PROD-002, 003, 005, 008, 009, 010 and 013
- Amends [ADR 0038](0038-host-extended-core-layout-revision.md) and
  [ADR 0045](0045-mixed-layout-content.md)

A layout that admits host fields needs the same bounded presentation choices as a native section.
The host opts in with `coreLayout.includeProductionPresentation`. Studio attaches the production
presentation schema and control before deriving the layout revisions. The option is independent of
the accepted child types. Existing hosts retain their layout bytes when they omit it. Hosts enabling
it must support those choices in preview and delivery and migrate their existing layout locks.

A native pattern that locks a native section cannot resolve against a derived layout revision.
With `includeProductionContent`, the pinned core can build matching starter patterns from its own
templates. Each affected pattern keeps its ID, nodes and owner and gets a distinct version and
revision tied to the layout family. The target requests the exact version. All block locks must still
match. This keeps rich-text examples inside the browser package without increasing deployment
JSON limits or accepting host definitions in reserved namespaces.

The two options grant no permissions. The existing keyboard, structural and pointer insertion
commands, schema checks, field admission and save boundaries apply unchanged. Conformance checks
cover both options independently, the portable positive and negative target fixtures, exact pattern
locks and the hosted editor's handling of unavailable dependencies.
