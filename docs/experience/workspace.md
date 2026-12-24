# Workspace anatomy

The target Studio interface is an accessible, host-embeddable contextual workspace. A host may place the same
logical session inline, minimized, maximized, or fullscreen within its own navigation, but may not alter
protocol meaning or remove required recovery and accessibility operations (`STUDIO-PROD-007` and
`STUDIO-PROD-013`). See the sole normative [product contract](../product-contract.md).

### Current Studio-side implementation boundary

The contextual shell implements the coordinated Model/Blueprint/Entry snapshot, blank/from-type/existing
starts supplied by its runtime, Entry value editing, the current additive Model-field control, all three save
choices, and inline/minimized/maximized/fullscreen state on one mounted session. Its hosted runtime sends save
plans and accepted choices through the configured authoritative adapter; its standalone runtime downloads the
same bounded intent without claiming persistence.

The Blueprint shell keeps the page mounted across Model, Blueprint and Content modes. Standalone
mounts and hosted sessions without a host preview render the page through the public semantic
renderer in an isolated local canvas. Its caption identifies the rendering as non-authoritative.
The toolbar offers preview widths, commands, undo and redo. A measured host preview also has a
control for selecting and moving rendered blocks.

#### Find a block

On wide screens, the Outline sits beside the page. It shows columns side by side and the
blocks inside each column in order. A **Grid** gets a single row. Open it to see its items,
choose a card to edit it and use **Back** to return to the list. Choose **Arrange items** to
reorder the collection by dragging or choosing a destination.

Hovering links a block and its row. Focusing a row highlights its block on the page. A link
symbol marks dynamic content. Use **Open** to work inside one container, **Back** to return
to its parent or **Show whole tree** to see the page again. To rearrange the page,
drag a row, drag on the editable canvas or select a row and choose a destination. Each block has
a thin outline. Hovering or focusing a movable row reveals its grip. Use **Block actions** (…)
or press **Space** to select a row and stay in the Outline. On touch screens, tap a block and
choose **Back** to reveal its grip. Drag the grip to move the block, or swipe the row to scroll.

#### Add a block

Start an empty local page with a pattern from the active catalog or **Add to page**.
Choose **Add block before**, **Add block after** or a slot's **+** to specify
the exact position. On wide screens this opens a searchable grid of choices. Use **Dock in sidebar**
to keep that position while viewing the page. Blank pages start with the library docked.
An existing layout opens with the Outline. Use **Add blocks** to dock the library beside the
page or **Hide blocks** to give the Outline more room.

**Browse all blocks** expands the docked library. The chooser groups essentials, content, media, layouts
and collections. Filter by layout, media or patterns, or search by name. Search also recognizes
synonyms for images, rich text and buttons. The same insertion rules govern starters, named
destinations and measured drops. A drag label follows the pointer while the indicator marks
the proposed position. The column cards and matching command palette entries create two, three
or four columns with their stack children in a single undo step.

Each empty container has a matching button under the page. Empty slots of pure containers also
offer a dashed band with a **+** on the local canvas and in host preview edit mode. The band
leaves the container itself available for selection.

#### Arrange a section

Open a **Section** and choose **Content → Columns per row**. Choose from 1 to 12 for the
current preview width. For example, select four on desktop to line up four blocks. When you
first split a section, its existing blocks stay together in the first column. Move each block
to the desired column or use **+** to add content. A new desktop layout starts with one
column on mobile and up to two on tablet when those widths are available.

Use **Add column** for another cell. Choosing a smaller count moves extra cells to the next
row and keeps their contents. If a section contains several groups of columns, each has its
own control. Open **Columns** and choose a numbered cell to work inside it. Undo reverses a
layout change in one step.

For a custom split, choose **Add columns** in the library. Select **2 : 1**, open the
first column and choose **Add row → 3 columns**. In an empty cell this leaves a full-width
area above the three new cells. The right-hand column stays intact. Use **Split into columns**
on a cell to divide its current content area, or **Change layout** on an existing row.
**Adjust widths** accepts shares of free space or fixed pixels. Choose a device above the
canvas to edit its layout. **Reverse visual order** reverses the cells for that width without
changing how assistive technology reads the page. For a change to reading order, move
the actual cells in the Outline.

#### Edit a block

Click or tap a row in the Outline, or press **Enter**, to open the editor and focus the first
available field. The page highlights the same block. **Back** reverses the short transition and
restores your place in the Outline. With reduced motion enabled, the panels switch immediately.

On the page, click a block to see its details. Double-click to focus its first available editor. When the
editable page has room, a toolbar beside the selection offers **Edit**, **Duplicate**, **Add
after** and **Delete**. Use **Content** to edit a value or open an item inside a container.
**Back** returns from the item to the parent, then to the Outline. Use **Settings** for presentation
and **Advanced** for field bindings, raw properties and viewport overrides. With a projected
field, **Dynamic content** takes you straight to the binding controls. Each section uses the
existing permissions and keeps edits in the same session.

In **Content**, choose **Font, color & decoration** to go directly to **Settings → Text style**.
On a card, choose **Title** or **Summary** first. Set the font, weight, italic style and decoration.
Pick a color or enter a hex value such as `#1284da`. **Reset** clears overrides for the selected
text part. On a heading, choose H1 to H6 separately in **Settings**.

Set the page's heading and body styles once to give existing and new blocks the same defaults.
For example, a card with a custom title color will still pick up a new page heading font.
Reset the card's title to inherit the page color. Reset the page defaults to return to theme
choices wherever a block has no local override. Other Blueprints keep their own styles.

Use the card's **Content** icon picker to choose a decorative icon. In **Settings**, choose a plain,
bordered or elevated card. To frame an image, select it and open **Caption and display**.
Choose **Crop to fill**, then set **Focal point** to the part you want to keep visible.
**Custom** accepts percentages from the left and top edges. Stretching fills the whole frame
and hides the focal point controls until they apply again. Linked descriptions stay linked.

**Settings → Animation** applies to the whole block across preview widths. Fade, slide and
scale offer duration, delay and easing. Slide and parallax let you choose a direction and
distance. Select **Edit parallax** to add separate stops for movement, scale, rotation, opacity
and blur. Enter values directly or use the sliders. Select the element or its parent as the
scroll target and scroll the canvas in either direction to inspect the effect. **Replay animation**
is available for timed effects. **None** turns off the effect. The page respects the device's
reduced motion preference. Hosted editors expose choices according to the active block,
renderer and permissions.

For example, a product name on the page may come from a field in the current Entry. To rename
that product, edit the value in **Content** and choose **Save item**. The next product still uses
its own name. To change which field supplies the name, open **Dynamic content** and choose a
compatible field. This second action requires permission to change the reusable layout.

The block's Content section is separate from the contextual Content mode. In the contextual
Content and Model modes, the host's docked controls occupy the inspector and **Blueprint** returns
to the structure. **Hide sidebar** gives the page the full workspace width. **Show sidebar** restores
the controls. On narrow screens, **Blocks**, **Outline** and **Inspector** are separate
sheets alongside the **Canvas** choice.

Edits go through typed controls. The rich text toolbar provides descriptive names for its
compact buttons. Rendered markup remains read-only, and the Blueprint contains no editor
geometry or editor CSS.

The complete region and interaction specification below remains the product and qualification boundary.
Implementing a component state is not proof of host navigation continuity, complete field tooling, manual
accessibility, or the integrated `STUDIO-PROD-015` journey (`STUDIO-PROD-014`).

## Target large-screen composition

```mermaid
block-beta
  columns 5
  header["Host bar · target · type/version · locale · workflow · save choice"]:5
  library["Library\nBlocks · patterns · typed fields"]
  workspace["Contextual canvas · values · host preview"]:3
  inspector["Inspector\nContent · binding · design · access"]
  outline["Outline and structure"]
  status["Selection · diagnostics · history · presence"]:3
  actions["Preview widths · undo · publish"]
```

This diagram expresses regions, not fixed pixels. Hosts and design profiles may alter density and placement through declared capabilities. The workspace must remain usable at zoom, with long translated labels, in RTL, and without relying on color or pointer precision.

| Region    | Responsibility                                                                                                                                                                   | Required alternatives                                                                             |
| --------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| Host bar  | Target context, exact type/version, locale, workflow, presentation state, and explicit save choice                                                                               | Standard links and form controls supplied by the host                                             |
| Library   | Searchable blocks, patterns, typed fields, and extension provenance; opened from the structure panel's `Add blocks` control, and opened for an explicit destination by every `+` | Insert-before/after/inside/bind commands and keyboard navigation                                  |
| Canvas    | Direct block/field placement, permitted value editing, resize intent, and host-rendered preview                                                                                  | Outline tree and inspector expose every operation; the empty-container button list under the page |
| Outline   | Complete semantic tree, slots, hidden/unresolved nodes, errors, navigable in layers with the whole tree as the default view                                                      | Move up/down/in/out, duplicate, delete, and select controls                                       |
| Inspector | Typed properties, bindings, responsive roles, design recipes, policy, accessibility metadata                                                                                     | Schema-generated labels, descriptions, errors, and ordinary inputs                                |
| Status    | Validation, compatibility, save state, conflicts, history, and optional collaboration                                                                                            | Persistent textual status and focusable error navigation                                          |

## Narrow screens

On a narrow viewport, the Canvas remains central and Library, Outline, and Inspector become mutually exclusive sheets or routes. Selection and unsaved state persist across region changes. Dragging may be unavailable; explicit structural commands remain complete. Preview width represents the target experience, not the physical editor width.

## Contextual host handoff

The target host may change the workspace among inline, minimized, maximized, and fullscreen presentations
without replacing the authorized target or creating a second draft. Selection, keyboard focus recovery, active
mode, pending field input, unsaved state, history, diagnostics, and preview identity remain continuous. A return
to host chrome is an explicit navigation action; it does not imply save, discard, publish, or session disposal
(`STUDIO-PROD-001`, `STUDIO-PROD-007`, and `STUDIO-PROD-012`).

The contextual shell preserves the same drafts and local state while its presentation value changes. A host
still must prove focus recovery, route/frame handoff, dirty-navigation policy, authority, and deterministic
return context; ordinary custom-element embedding is not complete host-continuity evidence.

## Canvas semantics

The Canvas is not a free-form pixel surface. In the target product it coordinates a block tree, compatible typed
fields, authorized Entry values, and the active design profile without merging their artifacts:

- insertion targets correspond to declared slots;
- compatible blocks and typed fields can be placed or bound through pointer, keyboard, and explicit controls;
- a field placement changes only the authorized Model/Blueprint draft concerns, while value editing changes the
  separately versioned Entry draft;
- sizing controls choose bounded semantic spans or responsive roles;
- color and typography controls use theme choices or the [supported local overrides](../contracts/blueprint.md#local-text-and-motion).
- field chips represent typed bindings, not copied placeholder values;
- missing contributions remain visible as inert, diagnosable nodes with preserved data;
- preview-only identifiers map rendered elements back to blueprint node IDs and are never published.

For a four-column region, the document might express `wide: 4`, `medium: 2`, and `narrow: 1`. A design profile maps those roles to its renderer and styles. The document never stores grid utility classes, media-query pixels, or generated CSS.

## Mode-specific controls

| Concern     | Model                                                             | Blueprint                                            | Content                                         |
| ----------- | ----------------------------------------------------------------- | ---------------------------------------------------- | ----------------------------------------------- |
| Fields      | Create/edit an authorized draft or inspect a published definition | Bind compatible fields to block ports                | Populate fields allowed by the blueprint        |
| Structure   | Describe repeatability and relationships                          | Insert, nest, order, and constrain blocks            | Reorder only where explicitly allowed           |
| Design      | Declare semantic presentation hints only where the host permits   | Select profile recipes, tokens, and responsive roles | Choose only exposed editorial variants          |
| Publication | Publish a new host definition version                             | Publish an immutable blueprint version               | Save or advance the entry through host workflow |

Modes select permitted controls and the artifact targeted by a command. They do not replace the rendered page
with a separate form as the ordinary content-editing experience. The same canvas, selected node, viewport,
history, and unsaved draft remain visible and continuous while compatible content and design controls change.
A bound value edit targets the Entry field; it must not silently replace that binding with a static value in
the Blueprint. Definition-wide changes remain explicitly identified as Model or reusable-type work.

## Explicit save outcomes

The target host bar presents distinct actions rather than an ambiguous universal Save
(`STUDIO-PROD-004`–`STUDIO-PROD-006`):

- **Save item** submits Entry values and permitted composition for the exact hydrated reusable type version.
- **Save as new type** submits separately versioned Model and Blueprint drafts and excludes Entry values.
- **Save new type version** requests new host-governed Model and/or Blueprint successor revisions under
  migration and compatibility policy; it never rewrites a published revision in place.

The host may withhold an action according to context and permission, but Studio never substitutes one action
for another. Before confirmation Studio identifies affected artifacts and consequences; after acceptance it
reconciles the host-returned revisions and the exact successor return context bound into the confirmed plan.
It retains the earlier return context after cancellation or refusal and rejects a result whose return context
does not match that plan. Identity allocation, validation, authorization, persistence,
revisioning, audit, publication, and failure recovery remain host responsibilities (`STUDIO-PROD-006` and
`STUDIO-PROD-010`).

## Preview

The preferred web preview is rendered by the host in a separately secured, same-origin context and coordinated through the versioned preview protocol. Studio sends bounded draft artifacts; the host revalidates, resolves bindings, and renders its real template stack. A static local projection may help while disconnected, but must be labeled non-authoritative.

Standalone mounting must supply a local rendered canvas for its admitted catalog without an application
adapter, persistence service, network request, or reference-host-only initialization. Local rendering is not
an authoritative host preview. Configured hosted failures must never silently create a standalone session,
claim a host save, or display a local projection as accepted host output.

## Observable canvas acceptance

These checks refine the existing `STUDIO-PROD-002`, `003`, `007`, `012`, `013`, and `015` outcomes; they do not
replace the canonical acceptance journey or constitute accepted gate evidence. Run them against the public
mount API and distributed browser entry point, not only a test harness that supplies missing editor behavior.

| Journey                                       | Observable result                                                                                                                            |
| --------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| Open an ordinary standalone mount             | A genuine empty rendered workspace appears, ready to insert into; a structural list is not its visual canvas.                                |
| Insert a section, heading, image, and button  | Palette clicks, keyboard insertion, and palette-to-canvas drops produce visible rendered blocks and the same valid document operations.      |
| Select a nested rendered block                | Canvas, layer tree, parent breadcrumb, and contextual inspector identify the same stable node.                                               |
| Edit a bound value or static block content    | The canvas stays visible, displays the changed value, and preserves binding identity and artifact authority.                                 |
| Move or resize a block                        | Placement respects slots and policy; resizing selects supported semantic values at the active viewport. A cancelled gesture changes nothing. |
| Undo and redo                                 | One completed gesture is one reversible semantic operation; DOM snapshots and pointer coordinates are not saved artifacts.                   |
| Change viewport or presentation               | The intended responsive output changes without losing selection, history, pending edits, or the resource context.                            |
| Export and reopen locally                     | The same visible composition and values return in a fresh isolated instance without network access.                                          |
| Save, reopen, and publish through a real host | Host-accepted artifacts reproduce the authored content, layout, theme, and responsive behavior through the public renderer.                  |
| Refuse a host operation or contribution       | The error is explicit, unsaved work remains recoverable under policy, and no substitute authority or renderer is fabricated.                 |

The representative browser page must contain nested layout and content, not only an empty section. Automated
accessibility checks supplement keyboard, focus, touch, RTL, zoom, and visual review; they do not substitute
for proving the rendered interactions above. Interface-ready status requires an operational canvas or a
usable empty canvas, not merely attachment of a chooser or custom element.
