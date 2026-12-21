# ADR 0045. Mix production blocks and host fields in one layout

- **Status** proposed
- **Scope** STUDIO-PROD-003, 005, 008, 009, 010 and 013
- Amends [ADR 0038](0038-host-extended-core-layout-revision.md)

A host that adds a field block to section slots currently loses the ability to insert a Studio
heading beside it. Adding a reserved name to the host list would bypass its ownership rules.

The host can opt into `coreLayout.includeProductionContent`. When true, the layout factory takes
the ordinary production slot types from Studio's own catalog and combines them with the validated
host list. This preserves the parent requirements for individual tabs and other container children.
Host types still require a resolved mandatory contribution. A production block must still have its
exact session lock. Slots only express placement. No renderer, field access or save authority changes.

Existing targets retain identical definitions when they omit the flag or set it to false.
Opting in changes the layout revision through the existing deterministic factory. Hosts must regenerate
the layout locks from their pinned package and migrate stored references before switching targets.
The production layout's presentation schema, pattern locks and renderer requirements remain separate.
Keyboard, pointer and structural insertion use the same destinations and keep the same controls and labels.
