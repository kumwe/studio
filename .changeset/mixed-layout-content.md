---
'@kumwe/studio': patch
'@kumwe/studio-core': patch
'@kumwe/studio-protocol': patch
'@kumwe/studio-testkit': patch
---

Allow host layout slots to accept ordinary production blocks alongside required host fields by setting
`includeProductionContent: true` in the layout factory and the target's `coreLayout`. Hosts opting in
must regenerate the layout revisions and migrate their locks. Existing layouts keep their revisions by default.
