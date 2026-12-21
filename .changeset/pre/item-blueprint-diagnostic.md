---
'@kumwe/studio': patch
---

Respect the reusable type's item composition policy when validating the active Blueprint. An item
with an authorized layout override can open without a false mismatch diagnostic. Studio still
checks the item's exact Blueprint coordinates and enforces the type's layout when overrides are denied.
