# Theme contract

## Purpose

A Studio theme is a portable design-language declaration plus renderer compatibility metadata. It allows authors to select meaningful, bounded design choices while the host template controls actual markup and CSS.

Theme manifests conform to [`theme.schema.json`](../../schemas/theme.schema.json).

## Current canonical manifest

The `0.1-draft` theme schema declares:

- stable identity, semantic version, revision, owner and contract version;
- supported output surfaces and renderer IDs;
- viewport roles and their ordering;
- token roles for color, typography, spacing, size, radius, shadow, motion and z-layer;
- optional site-wide design defaults in `siteStyle`;
- block recipes and bounded design values;
- supported block contracts and version ranges;
- preview widths for viewport roles; and
- equivalent-meaning aliases for prior semantic names.

## Gate A manifest targets

Before Gate A can claim a complete theme integration contract, a later canonical schema in the draft epoch must add or deliberately resolve:

- reusable composition-pattern references and compatibility locks;
- bounded canvas presentation metadata beyond viewport preview widths;
- accessibility constraints, contrast evidence references and required-state coverage; and
- explicit migration declarations beyond equivalent-meaning aliases.

These groups are target requirements, not fields accepted by `theme.schema.json` in `0.1-draft`. A host or plugin may experiment through a namespaced extension schema, but cannot claim canonical theme conformance for those values.

Extension-offered design vocabulary and declared migrations have canonical homes outside the theme document: a plugin declares them as `design-vocabulary` and `migration` contributions whose payloads conform to [`design-vocabulary.schema.json`](../../schemas/design-vocabulary.schema.json) and [`migration.schema.json`](../../schemas/migration.schema.json) (ADR 0012). A theme adopts or remaps contributed vocabulary through its own declared controls and aliases; the contribution never obliges a theme, and `theme.schema.json` is unchanged.

## Semantic design values

Blueprints reference semantic names such as `color.surface.accent`, `spacing.section.large`, or `text.price.prominent`. A theme MUST NOT require a Blueprint to store raw CSS property names, class names, selectors, declaration strings, script, or template source.

Theme tokens intended for user choice include localized labels, categories and constraints. Internal renderer tokens may exist but MUST NOT be referenced by portable Blueprints unless promoted to the public design profile.

## Site style

The optional `siteStyle` object conforms to [the siteStyle definition](../../schemas/theme.schema.json).
A host may supply this same profile separately for multiple pages. A profile contains no page
identity, Entry snapshot, credentials or author-supplied code. The host MUST determine its
scope, permission, revision, persistence, publication and compatibility with the locked theme.
Receiving a profile or advertising a renderer capability never grants edit access.

`typography` holds independent settings for `body` and `h1` through `h6`. Each can define
three roles named `default`, `secondary` and `tertiary`. A role holds concrete font, color and
decoration choices. A missing secondary or tertiary attribute uses that level's default
attribute. An absent default leaves the renderer's normal cascade intact. A named role is
resolved per attribute when rendering, after choosing between block, page and site scope.
Roles cannot reference other roles. Each level may also set desktop, tablet and mobile
font sizes in pixels, unitless line height, letter spacing in pixels, weight, style and rule
geometry. Rule length is a percentage, width and gap are pixels. Font tokens only select
trusted families. Hosts control font assets, origins, availability and fallback stacks.

Global background and link colors, button, card, form and navigation surfaces, spacing,
content width and motion parameters follow the same omission rule. All colors are six-digit
RGB literals prefixed by a hash. Distances use pixels and times use milliseconds. Header,
footer and menu labels are plain text. Menu links admit only a bounded HTTPS address,
root-relative path or fragment. Renderers MUST escape text and attributes. Hosts MUST apply
their own navigation and publication policies. Invalid profiles MUST be rejected before
application. A missing profile keeps existing pages operable.

Each surface, including `headerStyle` and `footerStyle`, supports optional text alignment,
case, letter spacing and border style. These settings change the rendered appearance only.
`modules` holds at most 32 ordered modules. Each entry appears once in its designated
`header`, `footer` or in `both`, preserving the order of matching entries in each region.
Text and heading modules require a plain label of 1 to 120 characters. Links and buttons
require the same label and a URL following menu rules. A divider has no label or URL.
Unused properties are forbidden. A button is a styled link with ordinary navigation.
Modules belong to the shared profile and never enter a page's editable block tree.

### Shared header and footer

A website can supply ordered `headerBlocks` and `footerBlocks` in the shared profile. Each
array contains canonical [Blueprint nodes](blueprint.md), including nested slots, typed
properties, responsive settings and bindings. They can coexist with labels, menus and
modules. Omission or an empty array leaves that region's previous content intact. Changing
a region updates all pages using that profile revision without rewriting the pages.

Each region has its own node IDs. Repeated IDs within one tree are invalid. Region IDs
may match IDs in the other region or the page. The editor and renderer MUST isolate those
identities. Bindings resolve in the current authorized host context on each render.
Never serialize resolved field values into a binding when saving the region.

Version 1 accepts the built-in block catalog at its declared versions. The only permitted
node extension is the exact provenance of a built-in pattern. The host MUST verify block
availability, media and binding access for the target site before persistence or delivery.
Require both `studio.renderer/site-style` and `studio.renderer/site-regions` at `1.0.0`
for hosted region editing. An unsupported consumer MUST preserve the source and refuse
unsupported changes.

A profile occupies at most 524,288 canonical UTF-8 bytes and 64 JSON nesting levels.
Each region allows up to 5,000 nodes, 32 structural levels, 20 slots per block and 1,000
children per slot. Declared block limits and host restrictions may be stricter.

See [ADR 0042](../decisions/0042-shared-site-regions.md),
[ADR 0041](../decisions/0041-site-style.md) and
[command permissions](commands.md#local-style-commands).

## Viewport roles

Viewport roles describe design states, not devices. A theme defines an ordered base role and optional broader roles, with preview widths for authoring. A host renderer maps roles to its media/container-query strategy. Changing preview width does not itself mutate the Blueprint.

Themes MUST define how responsive values inherit. Studio exposes explicit overrides and a way to reset to inherited values. It MUST NOT fabricate breakpoints absent from the theme.

## Size roles

Sizing intent is theme-remappable vocabulary, not stored measurement. A Blueprint node records at most one named size role per layout axis (`inline` or `block`), with responsive overrides per viewport role, instead of widths, column spans, or CSS fragments. The theme declares the available role names as choices of its `size-role` design controls and decides what each role means for a given block and renderer, so a redesign can remap what `half` or `full` resolves to — or carry a renamed role forward through an equivalent-meaning `choice` alias — without migrating stored documents. Whether a stored role names a declared choice is diagnostics-level validation surfaced during authoring and theme switching; the command layer requires only a bounded identifier.

The core layout family additionally requires the named controls `layout-alignment`, `layout-spacing`, `layout-visibility`, and, where applicable, `layout-direction` and `layout-collapse`. Their choices are token references from the closed layout vocabulary. A theme supporting a core layout block declares every control that block names; omission is a compatibility error. The numeric grid/column count remains a bounded semantic property rather than a theme token, while a trusted renderer decides how that count is expressed on its surface.

## Recipes

A recipe is a named combination of renderer behavior and allowed design choices for a block. In `0.1-draft`, it is versioned with its containing theme rather than carrying an independent version. Examples include `product-card`, `hero-split`, and `faq-bordered`. A recipe may narrow block properties and slot rules but may not expand authority beyond the block definition or host policy.

## Template integration

For server rendering, the host maps a theme and block pair to trusted renderer code, such as a Twig component. Renderer paths and executable source remain host/package metadata, not part of portable theme JSON delivered to untrusted authors.

The authoring preview SHOULD use the same renderer and design assets as delivery. If a theme supplies an approximate preview renderer, Studio MUST label the preview as approximate and Gate B conformance MUST test parity limits.

## Switching themes

Under `0.1-draft`, a switch report covers block versions, recipes, design controls, viewport roles, renderers and declared aliases. Gate A extends this report to canonical patterns, accessibility requirements and migrations after their manifest contracts are ratified. The actor explicitly accepts aliases or registered migrations. Missing required semantics block publication; Studio MUST NOT replace them with visually similar guesses.

## Theme security

Theme packages are executable supply-chain inputs when they contain renderers or assets. The host verifies provenance, trust, integrity and allowed asset policy. Portable theme manifests cannot grant permission to execute remote code, fetch arbitrary origins, weaken CSP, or expose private data.
