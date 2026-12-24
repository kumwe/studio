# Advanced authoring controls contract

## Stable control boundary

`@kumwe/studio` resolves first-party port controls through
`StudioAuthoringControlRegistry`. A host supplies an HTML holder, a canonical
value, the port's named profile, and an optional field binding. The returned
handle exposes only `focus`, `destroy`, `readOnly`, and a detached canonical
value. Editor.js, CodeMirror, Chart.js, Mermaid, KaTeX, canvas objects, DOM
nodes, and library configuration are not part of this boundary.

The registered identifiers in this release family are:

- `studio.control/rich-text`
- `studio.control/media-reference`
- `studio.control/media-collection`
- `studio.control/source`
- `studio.control/chart`
- `studio.control/drawing`
- `studio.control/money`
- `studio.control/table`
- `studio.control/scoped-css`

Profiles are closed. Rich text accepts only the named profiles exported by
`@kumwe/studio-rich-text`. Source accepts `studio.source/code`,
`studio.source/latex`, or `studio.source/mermaid`; its canonical value remains
plain bounded text and its mode comes only from the profile. Unknown control or
profile input fails closed.

## Shell discovery and lifecycle

The Studio shell discovers property and port controls only from the active `BlockDefinition`.
`propertyControls` address canonical node properties and `ports[].authoring`
addresses canonical field bindings. The shell mounts a supported control after
Lit has committed its holder, passes the definition's exact profile and current
canonical value, and destroys the handle when the target, registry, selected
node, or shell connection changes. Mount errors and invalid changes produce
stable `studio.authoring/*` diagnostics; they never fall back to a raw
editor-native JSON field.

A valid property change is applied through `studio.command/set-property`. A
valid port change creates or updates a `static-value` binding through
`studio.command/set-binding`; clearing an optional value uses
`studio.command/remove-binding`. This command path preserves Studio validation,
history, dirty state, preview scheduling, and host change events. Non-static
bindings are always mounted read-only. A custom registry may inject host media
and trusted-preview services, but it cannot bypass those rules.

The standalone mount selects Studio's strict CSP surface so a blank rich text control can open
under Trusted Types. An absent rich text value starts with an empty paragraph in the editor.
Opening that editor MUST NOT write the paragraph into the draft. Hosted registries retain the
private Editor.js default. A host with strict style CSP and Trusted Types sets
`strictContentSecurityPolicy: true` when constructing the registry. The registry then
uses Studio's sink-free rich-text surface with the same profiles, canonical document, tools, and
authoring lifecycle. This option is a Studio security capability: it neither exposes an editor
vendor nor permits a host to configure one. It does not weaken the page policy or create a Trusted
Types `default` policy.

`studio.control/scoped-css` is the sole non-persisting property-control
exception. Its valid change emits `studio-scoped-style-change` with the target
node ID and structured sheet. The host may place that sheet in trusted renderer
context; the shell never dispatches `set-property` for it and never stores it in
the Blueprint.

When a directly composed backendless/local shell omits `blockDefinitions`, it
uses Studio's full first-party production catalog. When `patterns` is also
absent, it uses the compatible first-party starter patterns. Explicit arrays
are exact overrides, and an explicit catalog does not implicitly acquire
first-party patterns. `createStudioStandaloneSetup` is the supported additive
bootstrap for this standalone composition path.

Those defaults do not apply to a configured hosted mount. Hosted Studio receives
exact block type/version/revision locks in the resolved session. A lock must
resolve to a matching compiled first-party definition or to a block both
target-admitted and exact-lock-matched in the active contribution generation.
Hosted patterns must be target-admitted and every exact block dependency must
match a session lock. The opened Blueprint's dependency locks must be an exact
subset of that catalog, and every node must use a session-locked type/version.
Missing, duplicate, stale, or mismatched locks fail closed; the runtime never
repairs hosted policy by exposing the full catalog or default patterns. Normal
hosts use `mountStudio()` so this policy is applied before the control registry
or shell is exposed.

## Layout and collection editing

The Outline MUST show the effective column count at the chosen viewport and preserve the
document's reading order. A core Grid occupies one row in the page structure. Opening it reveals
its ordered items. A card and its actions keep their own IDs, binding controls and destinations.
An item MUST be reachable by keyboard and have a return path to its collection.

Section controls reuse the admitted Columns and Stack definitions. A section without a direct
Columns child starts as one column. Its first layout change creates a Columns row and moves
existing content in order into the first Stack. With existing rows, each control addresses one row
and leaves siblings in place. A width change sets the row's `columns` property for the applicable
viewport and supplies missing cells. Reducing the count wraps cells without deleting them.
Adding a column appends a Stack. One gesture MUST be one undoable batch and respect slot, mode,
permission and resource limits. A batch that cannot fit MUST leave the original section intact.

## Local appearance controls

Node-level controls use the [local style commands](commands.md#local-style-commands) and the
[renderer mapping](renderer-web.md#local-appearance). The shell MUST limit the choices to
supported parts and applicable effect parameters. Controls MUST expose units, accept keyboard
input and preserve other choices. Changing typography MUST NOT replace a binding, rewrite rich
text or change the heading level. Resetting a block's style reveals inherited page choices.
Resetting page defaults leaves local overrides intact. Previewing an effect MUST NOT create
a history entry.

## Contextual Entry field adapters

An extension control requires an explicit Model field control and a precompiled implementation.
In hosted Studio, the same target-admitted adapter must declare a granted capability and accept the
field kind in `fieldKinds`. Built-in kinds use `studio.field/<kind>` and qualified extension kinds
match verbatim. A missing or mismatched grant leaves that adapter inert.

An absent single-valued `string` opens the admitted extension control with an empty string for
display. Opening, switching panels or saving another field MUST leave the member absent. An existing
value takes precedence. Explicit null and other absent scalar kinds do not receive this string
fallback. The host remains responsible for applying any actual defaults. Controls provide accessible
labels and keyboard input, honor `readOnly` and emit valid changes only for user edits. Studio accepts
changes through `studio.command/set-field-value` only from the current editable handle. Initialization,
disposal and stale callbacks cannot change the Entry. Existing field declarations and save documents
require no migration.

## Implemented guided controls

The source control uses a Studio-neutral code-field adapter, with an accessible
textarea fallback. A trusted preview adapter is invoked only after an explicit
Preview action, receives an abort signal, and cannot change the canonical
source. Code is inert text. LaTeX and Mermaid are rendered only by trusted,
lazy renderer adapters.

The chart control edits the canonical chart schema through a keyboard-operable
table. Chart type, title, labels, series, and finite values retain the protocol
limits. It never exposes Chart.js options. The money control edits an exact
decimal string and an uppercase three-letter currency without a binary-float
conversion. Invalid transient input preserves and reports the last valid
canonical value.

The table control edits only `studio.table/canonical` values through labelled
caption, heading, cell, row, and column controls. It preserves the schema's
column and row bounds, keeps every cell as inert text, and never persists DOM
table markup or executable content.

`studio.control/scoped-css` is a trusted host styling control, not a Blueprint
field. It parses only named node parts and the renderer's fixed property/value
ceiling into `StudioScopedStyleSheet`. Selectors, at-rules, URLs, active values,
and arbitrary declarations are rejected before compilation. Portable persisted
appearance remains semantic design intent governed by the theme contract.

Media and drawing controls use the same registry identifiers but require their
dedicated Studio-owned services. Media persists only canonical references;
asset bytes and delivery URLs remain host-owned. If the optional media service is absent, the
shell explains the missing connection at the field. A failure from a configured service MUST still
follow the control's error path. Drawing persists only the bounded canonical vector document
and never SVG, canvas commands, or data URLs.

## Binding and accessibility rules

Within `StudioAuthoringControlRegistry`, only a `static-value` binding is
mutable. Entry, context, resource, and query bindings are read-only regardless
of a host's requested option. The dedicated resource-binding browser described
below is the sole opt-in exception and never mounts through that value-control
registry. These rules govern binding mutation. The contextual shell can edit an authorized
Entry value through its separate Entry adapter while preserving the binding.
Every guided operation has a labelled native control and a keyboard path. Read-only controls remain
inspectable, previews are opt-in, destructive actions are explicit, and invalid input never replaces
the last valid value.

## Resource discovery and opt-in selection

A port with `valueType: resource` is never edited through the legacy raw JSON
binding field. When the resolved session advertises
`studio.port/resource` with `studio.operation/resource.search` and the host
injects `StudioResourceSearchService`, the shell mounts Studio's accessible
resource browser. The service supplies an allowlisted, labelled resource-type
inventory and accepts bounded `ResourceSearchQuery` values plus an abort
signal. Results remain protocol `ResourceSearchPage` values; database objects,
transport types, Core classes, URLs, and credentials do not cross this seam.

Search may be submitted explicitly or after a bounded debounce. A newer search
aborts and supersedes the earlier request. The browser exposes searching,
cancelled, empty, failed/retry, and paginated states through labelled native
controls and polite status regions. Adapter errors are not rendered. Every
result is revalidated for its requested qualified resource type, stable ID,
bounded message reference, uniqueness, page limit, and opaque cursor before it
is shown.

The first-party `content-reference` and `content-collection` ports deliberately
declare `authoring.readOnly: true` under ADR 0026. Their browser therefore
supports authorized discovery and inspection but never offers Select, Replace,
Clear, or binding removal. A host extension may explicitly opt a resource port
into selection by omitting that flag. Only then may the browser create, replace,
or clear a binding, and the only emitted source is
`{ kind: 'resource-reference', id, resourceType }`, wrapped by the shell in the
canonical empty-transform binding policy. A query, context, entry-field, or
other non-resource source remains inspect-only even on an opt-in port.

## Website design

The Website panel edits a [site style](theme.md#site-style) in a separate, mount-scoped draft.
Its history, import and export are independent of page history, selection, field bindings and
save intents. Studio MUST NOT change the locked theme reference or its revision. An integrating
host supplies the active profile and authorizes the dedicated save independently of page edits.
The site editor requires an editable Blueprint context, a local authoring canvas and explicit
`studio.renderer/site-style` support. Host previews and public delivery remain host decisions.
A failed host save MUST retain the unsaved draft and MUST NOT report local success.

Website is an optional navigation panel within the current editor. It MUST NOT
intercept a host launch or grant access to other resources. Pages uses destinations
supplied by the embedding application and the current page's permitted overrides.
Templates uses only admitted patterns. New header and footer content uses the shared
block editor. Its detached region draft uses Studio's portable layout revisions, even
when the page's own layouts admit host fields. The host's allowed block types, versions
and pattern selection still apply. Existing `modules` entries remain editable through the corresponding
region's Appearance controls. The editor MUST preserve their order and shared placement
when editing unrelated settings. See [ADR 0044](../decisions/0044-website-sidebar.md).

Style → Typography edits the defaults and two alternate choices for Body and each heading
level. Pages → This page only exposes optional page overrides. Without a website editor,
an authorized page can expose the same disclosure on its outline. A block can reset to inherited choices or
follow a named role explicitly. Moving between design and block editing MUST preserve the
page selection. Keyboard users can return using Back, and reduced motion applies throughout.
Standalone sites use separate validated JSON and local history. The embedding application
owns page navigation and any storage across reloads. See [ADR 0041](../decisions/0041-site-style.md).

### Shared layout editing

In a writable local Blueprint session with a website design, a host advertising
both `studio.renderer/site-style` and `studio.renderer/site-regions` at `1.0.0` can
offer a separate block workspace for the header or footer. A host advertising only
the original site style capability retains the surface and saved item controls. An
unsupported editor must not load a shared block layout as editable page content.

The editor MUST isolate selection, command history and node identity from the page,
including when the same node ID appears in both places. It MUST reuse the active
session's permissions, limits and admitted built-in catalog. A successful edit
updates only the chosen region in the website draft. A rejected edit leaves the
last valid design intact. Layout opens the selected region directly. Its appearance controls
share the site draft. Leaving the editor restores the calling context.
[ADR 0043](../decisions/0043-website-navigation.md) describes the navigation.
Site save remains an explicit, separately authorized operation. Page JSON, page
undo and page save never absorb shared blocks. Bound values resolve in the
current page context and never become literal site content through editing.

### Local field names in the builder

For a host-declared local field block with an Entry-bound value, the outline may use the
visible Model field label to distinguish fields of the same type. An empty local projection
may show this label as an editing hint. Hidden fields and unresolved bindings supply no
hint. The hint never supplies an Entry default, a binding fallback or published content.

### Nested layout controls

The Add columns picker offers equal, weighted and fixed layouts. A section or stack can
wrap its content in a new row or append a row. Within a row, the inspector can select a
cell, adjust its width, change the layout and reverse visual order at the active viewport.
Show weighted controls only with the [tracks capability](commands.md#column-tracks).
Reducing a count reflows extra children. The outline mirrors the selected viewport and
preserves access to all cells. Escape closes the picker without a change.
