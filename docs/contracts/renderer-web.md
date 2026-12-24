# Semantic web renderer contract

The `studio.profile/renderer-web` surface is the portable output contract for Studio's first-party
catalog. Its implementation is `@kumwe/studio-renderer-web`; a host-native implementation conforms
only when it replays the same corpus.

## Inputs and authority

- The Blueprint supplies bounded structure, semantic properties, and binding sources.
- The host resolves every non-static binding and media reference before delivery. Resource and query
  blocks are read-only projections; the renderer has no host port and no fetch authority.
- A safe-markup projection is a structural allowlisted tree, never a raw HTML string.
- A scoped stylesheet is trusted, structured host input and is not stored in the Blueprint.

## Required output

- Every value is escaped for its exact HTML/attribute/SVG context.
- Responsive grid and columns inherit compact → medium → expanded values and support a deterministic
  one/two/four-column composition without storing media queries.
- Accordions, dialogs, popovers, tabs, and slideshows expose all content before enhancement. Keyboard behavior and
  reduced-motion policy apply after the trusted enhancer activates.
- Charts retain an accessible data table; math and diagrams retain their escaped source; drawings are
  rendered from bounded point/stroke data.
- Portable rich text renders every governed block, inline node, and mark as semantic HTML. Callout and
  highlight tones remain bounded `data-studio-tone` values; checklist state and depth render as
  labelled native checkboxes in nested lists with explicit accessible levels; table headers, hard
  breaks, and inert code language/source remain explicit in the output.
- Styles are node-scoped through a bounded, lossless encoding of the schema-valid node ID, so distinct
  nodes cannot share CSS or trusted enhancement targets. Public scope input and a CSP nonce are
  validated before either is emitted. No authored JavaScript, handler, URL-bearing CSS, SVG source, or
  library configuration is accepted.
- The closed presentation intent maps to renderer-owned CSS. Motion remains a semantic/server-rendered
  projection with visible reduced-motion-aware output when JavaScript is absent. Controlled authoring-preview,
  library, and test integrations may exercise the disposable `enhanceStudioWeb` motion seam, but `motion`
  cannot authorize the published enhancement runtime. Only [bounded motion parameters](blueprint.md#local-text-and-motion)
  may adjust the renderer's effects.
- The public enhancement set is exactly `tabs`, `dialog`, `popover`, `notice`, `slideshow`, `lightbox`,
  `countdown`, `navigation` and `parallax`. Native disclosure, links, ordered content, semantic time, and data tables
  remain useful before enhancement.
- The sole per-page need signal is whether the closed `enhancements` output intersects that exact nine-family
  set. An empty intersection forbids loading the public runtime; a non-empty intersection authorizes the host
  to include Studio's one release-manifest-pinned, content-hashed, self-contained IIFE with `defer`. `chart`,
  `diagram`, `math`, and `motion` never authorize it.
- The public IIFE activates only from the bounded `data-studio-*` attributes emitted by the renderer contract.
  It does not fetch configuration or content, and no host script, adapter, frontend framework, or alternate
  bundle may supply behavior inside published Studio output. Chart, diagram, math, and motion remain
  semantic/server output or controlled authoring-preview, library, and test seams.
- `allowBlobMedia` defaults to false. When explicitly enabled it applies only to a trusted media
  resolver's syntactically bounded `blob:https?` result. Active SVG/HTML media and all `data:` URLs
  still fail closed; ordinary resource, embed, and action URL sinks never inherit this authority.
- Root and slot traversal is deterministic. Async host binding or media resolution cannot reorder the
  returned HTML, scoped CSS, or trusted enhancement jobs relative to Blueprint document order.

## Site appearance

A supporting host supplies the same validated `siteStyle` from its active
[theme](theme.md) to `renderStudioWeb` for every affected page, including the live canvas.
A renderer MUST reject malformed site input before resolving content. Omission or an empty
object leaves existing output unchanged. Saving a page MUST NOT apply or save a site edit.
A host that changes a site style must invalidate rendered output for all dependent pages.

- Resolve each font, color and decoration independently. A concrete block choice wins
  over page defaults. A role choice at either layer instead references that level of
  the shared style. Missing secondary or tertiary values use the default at that level.
  Unassigned values inherit the host presentation. The renderer never downloads fonts.
  Hosts supply approved faces under the selected family names.
- Use the actual H1–H6 element level, including dynamic titles. Article titles use H2,
  cards, tabs, notices and callouts use H3, and accordion summaries share the H3 settings.
  Other text uses the body group. Mobile size applies below 48 rem and tablet size from
  48 to below 75 rem. Unspecified breakpoint sizes inherit the desktop size.
- Line draws rules in the remaining inline space before and after text, clipped to its
  column. Start, center and end alignment and text direction control the visible sides.
  Bullet draws a leading vertical accent. These decorations contribute no readable text.
  Rule defaults are current text color, 2 px thickness, 12 px gap and 100 percent length
  (of the text container for a line and of one em for an accent).
- Approved site surfaces style buttons, cards, form controls and navigation. Spacing
  supplies a default layout gap. Motion defaults apply only to an animated block and
  leave its explicit parameters in place. A site cannot introduce script authority.
- Render header and footer around the root blocks, each with its optional label, matching
  modules in source order, the assigned menu and then its shared blocks. Escape every
  label, URL and link text.
  Modules use spans, H2 headings, ordinary links, links styled as buttons and horizontal
  rules. A divider occupies a separate line. Site H2 choices apply to heading modules.
  Surface alignment controls both text alignment and the placement of items in the bars.
  The menu defaults to the header. Compact disclosure uses native details unless wrap
  was requested. The label, modules and menu require no enhancement runtime. Site rules
  target only the rendered content. Hosts isolate separate sites in separate documents
  or shadow roots.

### Shared header and footer

The `studio.renderer/site-regions` capability enables `headerBlocks` and `footerBlocks`.
Use the same semantic block renderer and enhancement rules for each region. Resolve
in header, page, footer order, preserving order within each tree. A shared section
can contain its own columns, stacks, media, text, links and interactive blocks.
The site appearance applies throughout. The current page's typography defaults
and node-scoped styles apply only to its own tree.

Page node IDs and IDs in each region are independent. Keep page markers as
`data-studio-node`. Emit `data-studio-region-node` for shared blocks and prefix their
encoded scopes with `header-` or `footer-`. Scope CSS, enhanced controls and ARIA
references by that complete identity. The public runtime need signal includes
enhancements from all three trees, even on an empty page.

Use the host's `resolveRegionBinding(region, node, port)` for shared content. In its
absence only static values resolve. Never consult an ID-indexed page binding map for
a shared node. Pass the region as the second argument to `resolveMedia` for shared
blocks. The host enforces access to references on every render.

For local authoring only, `editingRegion` accepts `header` or `footer`. Render the
submitted working roots in that region alone, with the matching label, modules,
menu and appearance. Do not include saved copies of the site trees. Only the
working roots and their descendants receive `data-studio-node` for direct editing.
Region identity and resolver behavior stay the same as in delivery.

## Local appearance

Resolve [page defaults and local styles](blueprint.md#local-text-and-motion) per attribute for
each supported text part. Page defaults apply to the current Blueprint. Local overrides apply
only to the named node. Unsupported parts and malformed style records MUST NOT produce CSS.
Dynamic values pass through normal host resolution and escaping before rendering.

- Heading styles apply to headings, article titles, accordion summaries and tab titles. Body
  styles apply to rich text, calls to action, attachments, badges and labels. Cards, callouts
  and notices support both parts. A parent's text choices MUST leave child blocks independent.
- The original five font presets use local system, Arial, Georgia, Times New Roman and monospace stacks for
  `system`, `sans`, `serif`, `classic` and `mono`, respectively. Regular, medium and bold map to
  weights 400, 500 and 700. Color, italic style and decoration resolve from the bounded choices.
- Fade, slide and scale use duration, delay and easing. Defaults are 450 ms, 0 ms and ease-out.
  Slide and parallax use direction and distance, defaulting to up and 24 px. Direction names
  the direction of travel. A parallax node emits the `parallax` job and `data-studio-parallax`
  containing escaped JSON of merged motion. Basic movement keeps its CSS fallback. With custom
  tracks content remains at rest without script. Reduced motion MUST leave content visible.
- Scroll progress starts at target entry and ends at exit, measured before the effect. Positive
  start offsets delay the start and positive end offsets advance the end. Clamp progress to
  0–1, treating a collapsed interval as a step. Easing zero is linear. Positive easing raises
  progress to the power 1 + easing/25. Negative easing mirrors the positive curve in time.
  Interpolate each track linearly between stops, converting translations to pixels first.
  Compose translation, rotation and scale around the selected origin. Use the parent for
  progress only when requested. Breakpoints compare the simulated viewport width in an editor.
  A canvas calls `createStudioParallax(root).update({top,height,width,scale})` before hit testing.
  The top is in client coordinates, height and width in unscaled CSS pixels. Dispose on replacement.
- Layout blocks honor their supported spacing, alignment and visibility choices. Stack direction
  controls the flow of its children. Action and badge appearances, message tones, divider styles
  and spinner sizes use renderer-owned rules scoped to the current block.
- Plain, bordered and elevated cards differ by their surface, border or shadow. A decorative
  core Icon at the start of the card's `actions` slot with a recognized library name renders
  once before the media. Other actions remain in order after the summary. Icon paths belong
  to the renderer. A Blueprint carries the name only.
- The [media fit and focal point](media.md#author-assistance) determine image framing. The
  reference fit overrides the Image block's fit. A fit or focal point uses a 16∶9 frame on
  images, card media and gallery images. Cover retains its own frame. With no focal point the
  renderer centers the image. A resolved card caption renders as a figure caption.

## Local field projection

The optional trusted `localFields` render context is only for local authoring. It carries exact admitted
type and version pairs and each field's `valueType`. First-party blocks keep their normal renderer.
Without a matching pair or for an unsupported value type, the existing unsupported-block status remains.
No Blueprint property, binding or type name can grant this projection.

Resolve only the `value` port. Render `text`, `date` and `date-time` strings as text, booleans as
`true` or `false`, safe integers as digits, and decimal strings or finite numbers as text. For `media`
and `resource`, use the string or the first string member in the order `label`, `alt`, `title`, `id`.
For `rich-text`, concatenate text from strings, arrays and the `text` and `content` of nodes. Ignore
markup, attributes and marks. Absent or incompatible values yield empty text. Escape the first 100,000
Unicode code points in a `data-studio-part="value"` paragraph, or an article for rich text. Emit no
links, media requests, enhancement jobs or additional style bytes. Public rendering and standalone
mounts supply no such context.

## Normative conformance corpus

The JSON vectors in `schemas/conformance/renderer-web` are the language-neutral rendering contract,
not examples. Their `coverage.behaviors` union is exactly the native accordion behavior plus the nine public
enhancement families. Separately, `expect.enhancements` covers the non-authorizing `chart`, `diagram`, `math`,
and `motion` jobs as well as the nine public jobs. Declared coverage must also remain exhaustive across all 45
canonical block types, ten presentation capabilities, and five security fallbacks. CI rejects a coverage claim
whose block does not occur in that vector and rejects any catalog or capability that disappears from the union.

Every renderer implementation, including Producer's PHP realization or another server-side adapter, must
replay these vectors against its own output. It may use host-native templates internally, but it must preserve
the required semantic elements, `studio-block` classes, exact `data-studio-*` markers, progressive fallback,
responsive rules, enhancement list and need-signal result, escaping, and fail-closed URL/media behavior.
Producer must prove both the vector result and the emitted attribute boundary at its deliberate Studio pin.
Every vector binds the exact canonical HTML through `htmlBytes` and `htmlSha256`; `activationMarkers` remains a
readable closed-vocabulary diagnostic, while the HTML digest closes element relationships and marker topology.
A host must not infer or redefine those rules independently.

For published delivery, the renderer's compact `css` bytes are the materialization input. A host MUST preserve
their deterministic bytes, write them to a content-hashed minified stylesheet, record SHA-256 SRI, byte size,
and a reviewed size budget in its immutable delivery manifest, and link that exact asset with integrity. The
nonce-bearing `styleElement` is a controlled authoring-preview/library convenience; it is not the published
stylesheet contract and cannot create an inline-CSS deployment track.

The browser-assets manifest's `publicRenderer.style` record is the machine-readable materialization rule:
Producer writes the exact UTF-8 `renderer-web.css` bytes without another host-selected transform, derives the
16-hex filename suffix and SRI from SHA-256, and enforces the 262,144-byte ceiling. Every renderer-web vector
publishes exact `htmlBytes`/`htmlSha256` and `cssBytes`/`cssSha256`, so a PHP replay proves canonical markup
topology and stylesheet byte identity rather than only matching selected fragments or declarations. The
presentation vector carries a schema-bounded `context.scopedStyles` input, so the same proof also closes the
trusted host-style declaration ordering and node-scoping algorithm.
The rule's `outputSchema` points to the published `$defs.publicStyleAsset` closed shape. Each renderer vector's
exact `expect.publicStyleAsset` proves the required cross-field derivation from that vector's CSS bytes; schema
validation alone cannot prove that a filename prefix, full digest, SRI, and byte count all describe the same
content. Producer must replay both layers. Producer records that
exact `{ path, role, mediaType, bytes, budgetBytes, contentHash, integrity, minified }` object in the host's
immutable per-page delivery manifest; a locally invented asset record is not conforming.

## Controlled preview and library adapters

The Chart.js 4.5.1, Mermaid 11.17.1, and KaTeX 0.18.4 subpaths are optional lazy peers. Version
mismatch fails closed. Mermaid runs strict mode and its returned SVG is parsed and inspected before
DOM insertion. Event attributes and external references are refused on the SVG root and every descendant;
safe root labels and local fragment references are preserved. KaTeX disables trust and uses strict parsing. Chart.js receives a newly built options
object from a parsed `StudioChartSpec`; an artifact cannot override it.

Those adapters and `enhanceStudioWeb` exist only for controlled authoring-preview, direct library, and test
integrations. They are not public delivery artifacts, do not change the nine-family need signal, and MUST NOT
be bundled or loaded as an alternate source of behavior on a published page.

See [ADR 0028](../decisions/0028-portable-semantic-web-renderer.md).

### Column tracks

For a Columns node carrying [tracks](blueprint.md#responsive-column-tracks), use the compact,
medium and expanded plans at 0, 48 and 75 rem. Positive widths use zero-minimum fractional
tracks. Bound each fixed track to the smaller of its pixel width and floor(80 / fixed track count) percent
of the row to keep room for the other tracks. Apply visual reversal to direct children only,
resetting order at other breakpoints. DOM order, focus order, nested rows and sibling layouts
are independent. The same CSS applies on the authoring canvas and without script.
