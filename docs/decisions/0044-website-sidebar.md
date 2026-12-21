# ADR 0044. Use the block editor for shared website content

- **Status** proposed
- **Scope** STUDIO-PROD-001, 003, 008, 010, 013 and 014
- Updates [ADR 0043](0043-website-navigation.md)

A separate Modules area implied a second content system and a host integration
that Studio does not provide. The Website panel now leads with Layout and Style.
Menus, Pages, Templates and Settings describe the choices available in this
session. A host can supply page destinations. Templates use the admitted patterns.

Authors add blocks to each shared region through its editor. Keep the existing
`modules` property for interoperability. Appearance exposes only previously
saved items for the current region, including entries shared by both. Changing
a shared entry still affects both regions. No automatic conversion can preserve
that relationship across two independent block trees.

This is a browser navigation and message catalog change. It adds no schema,
host operation or permission. The editor continues to open the current resource
directly. A host without a site controller keeps the contextual editor alone.
