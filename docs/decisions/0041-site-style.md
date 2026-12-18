# ADR 0041. Resolve site design separately from page content

- **Status** proposed
- **Scope** Theme profiles, Blueprint typography, session policy and web rendering
- Extends [ADR 0040](0040-section-layout-and-local-styles.md)

## Context

A designer needs to change the default H1 font across pages without editing each Blueprint or
decoupling a title from its Entry. Page defaults remain useful for intentional exceptions. A
choice of secondary font should keep following the H1 secondary font when the site changes.

## Decision

A host supplies one bounded [site style](../contracts/theme.md#site-style) across the pages
it designates. The site profile can travel as the optional `siteStyle` member of a theme.
Keep profile updates separate from page commands and save intents. The host controls durable
design changes, authorization and the exact revision selected for each render. Authoring a
style cannot mutate a locked theme, Model or Entry in place.

Render reusable site modules in their declared regions from the same profile as the theme
surfaces. Keep their fields closed and ordered, with identical URL policy for menus and
modules. This lets one edit update both regions without two copies of a link or title.

Resolve each attribute independently, using text roles in their rendered context. Preserve
the chosen role on a page or block instead of copying its current value. Continue using
the existing typography commands and inverse operations. Require explicit host capability
for the expanded vocabulary, including inside pattern and subtree creation.

## Compatibility and proof

Existing documents need no rewrite. Updated schema and corpus digests require a coordinated
host pin before adoption. Keep source data when an older consumer cannot accept a profile.
The [valid theme](../../schemas/examples/theme.example.json) and
[invalid theme](../../schemas/invalid/theme.unsafe-site-style.json) exercise the trust boundary.
Core tests cover hostile input and atomic refusal. Renderer and authoring tests must cover
independent H1 and H2 changes, linked alternates, keyboard operation and unchanged bindings.
This contributes to `STUDIO-PROD-003`, `STUDIO-PROD-010`, `STUDIO-PROD-011`,
`STUDIO-PROD-013` and `STUDIO-PROD-014`. No host or release qualification is implied.
