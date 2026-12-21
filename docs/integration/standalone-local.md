# Standalone local Studio

## Try a working page

Open [studio.kumwe.net](https://studio.kumwe.net/) without installing a package or signing in.
The [playground](https://github.com/kumwe/studio-playground) loads a sample project into a local
Studio mount. An unconfigured mount in your own application starts blank.

1. In **Content**, edit a sample field and press Tab. In **Blueprint**, check the bound text.
2. Select a block in **Outline**. Use Alt+Up Arrow or Alt+Down Arrow to change its position among
   its siblings, then try **Undo**.
3. Under **Project files**, choose **Download project JSON**. Reload and use **Import project JSON** to reopen
   your file in the same release.

The playground's [PHP preview](https://studio.kumwe.net/guides/runtime/) runs Producer in the
browser. It uses local draft data, has no access to a host's private records and cannot publish.
For an application integration, see the [host guide](generic-host.md). For automation, read the
[release metadata](https://studio.kumwe.net/release.json) and [guide index](https://studio.kumwe.net/guides.json).

## Mount a local editor

Standalone local mode mounts the same contextual Model/Blueprint/Entry page builder without creating a
`HostAdapter`, calling a route, or inventing a server identity. It is a browser-session workspace for trying the
built-in block catalog and patterns. It is not an authenticated content session and cannot save, publish, upload,
resolve protected resources, or make any other durable change.

Standalone mounting renders the page it is composing: the built-in semantic web renderer draws the
current Blueprint, resolved against the in-memory Entry values, into an isolated canvas inside the mount,
with measured selection, palette-to-canvas insertion, block movement, and Mobile/Tablet/Desktop widths. The
canvas is labelled as local rendering, not an authoritative host preview, and needs no network request,
adapter, or reference-host initialization.

Normal integrations enter local mode through the same canonical deployment API as hosted Studio. Omitting the
configuration selects the blank standalone profile:

```ts
import { mountStudio } from '@kumwe/studio';

const target = document.querySelector<HTMLElement>('#studio');
if (target !== null) {
  await mountStudio(target);
}
```

To request a local interface locale, emit or pass a complete standalone deployment. Its required `release` is
the exact object copied from the verified `studio-assets.json`, and its required selector still identifies the
same target:

```ts
await mountStudio(target, {
  kind: 'studio-deployment',
  locale: 'rw',
  mount: '#studio',
  release: verifiedStudioAssetManifest.release,
});
```

`locale` is bounded to the canonical BCP 47-style form and defaults to `en`. Standalone resolves direction
deterministically and retains English as its built-in fallback. A top-level locale is forbidden for hosted
deployments, whose complete locale context comes only from `session.locale`. Configless mounting means no
configuration document; `{}` is not a valid deployment.

An external browser module may instead call `autoMountStudio()` for explicitly opted-in
`<div data-kumwe-studio></div>` elements. Each canonical mount creates an isolated blank page with the full
contextual Model, Blueprint, and Entry surfaces. State is kept only by that mounted element. Reloading or
closing the page, replacing the mount target, or disposing the handle discards it. Local mode deliberately does
not use `localStorage`, cookies, IndexedDB, a service worker, or a hidden in-memory `HostAdapter`.

## Share a website style across pages

In **Blueprint**, open **Website → Style → Typography**. Select Body or H1–H6.
Choose the default font, colour and decoration for that level. Set Secondary and Tertiary
to offer alternatives. Choosing a role on a block keeps it linked to that level when
the design changes. A direct override affects only the property you selected.
From a heading, **Edit global typography** opens the matching level. Back returns to the heading.

**Layout** controls the header, footer and page width. **Menus** manages navigation
links. **Templates**
opens the available patterns. **Pages** lists the destinations supplied by the embedding
application. Search by name, or expand **This page only** to override the
website typography on the current page.

Open **Website → Layout → Footer** to arrange blocks. Choose a ready-made
layout, start with empty columns or add a single block. **Appearance** sets the
background, spacing and border. Use **Menus** for shared links and add regular blocks
for text, buttons and other content. An imported profile with existing `modules`
shows **Shared items** under **Appearance** for the relevant region. An item set
to appear in both places updates the header and footer together.
The same controls are available under **Header**. Return to **Layout** to see the
result on your page. Click a shared area on the canvas to reopen it. The shared layout belongs to the website style. Reuse the
same profile on each page to keep all pages in sync. To change text from an
Entry field, edit that page's Content.

A site has its own undo history. **Website → Settings** imports, resets or downloads
`kumwe-site-style.json`. Keep it alongside each page's project file. Importing a
project into the same mount preserves the current website style.

On the standalone element, assign `siteStyle` to load a validated profile and start
a fresh history. Read `siteStyle` to get a detached snapshot. An edit, undo, redo
or import emits `studio-site-style-change` with the detached profile in `detail`.
The embedding application can set `sitePages` to an array of `{ id, label }` and
handle `studio-site-page` with the selected ID in `detail`. Check for unsaved
work before navigating. Supply approved fonts through the host stylesheet. Use
`siteBaseFont` and `siteBaseColors` to describe the host's underlying font and
heading and body colours in the inspector.

## Project and save-intent downloads

The local toolbar labels the two formats separately:

| Action                    | Canonical root             | Contents                                                                | Reopenable | Durable effect |
| ------------------------- | -------------------------- | ----------------------------------------------------------------------- | ---------- | -------------- |
| Download project JSON     | `AuthoringSessionSnapshot` | Model, Blueprint, Entry, coordinates, dirty state, presentation, target | Yes        | None           |
| Download save-intent JSON | `AuthoringSaveIntent`      | Exactly one selected host save outcome                                  | No         | None           |

`Download project JSON` is the lossless local checkpoint. `Import project JSON` accepts that same canonical
snapshot after schema, relationship, size, depth, and complete built-in-catalog validation. Importing replaces
only the current element's in-memory project.

`Download save-intent JSON` demonstrates the exact dataset host mode would submit for the selected outcome. A
new blank local project exposes only `save-as-new-type`, because it has neither an existing Entry nor a reusable
type to update. A canonical imported from-type or existing project may expose only the additional outcomes that
its start state and artifact relationships can represent. The outcomes are intentionally not merged:
`save-item` carries Entry data and an authorized item Blueprint when applicable, while the reusable-type
outcomes carry Model and Blueprint data. Generating or downloading an intent does not plan, confirm, persist,
version, authorize, or publish anything.

The contextual shell's existing Save buttons have the same local behavior: the wrapper captures the exact emitted
intent and downloads it instead of forwarding it to a host. The permanent no-persistence notice and live status
region make that boundary explicit to keyboard, screen-reader, touch, and pointer users.

## Programmatic interchange

`mountStudioStandalone()` and `createStudioStandaloneRuntime()` are advanced direct-composition APIs for an
application that intentionally owns the local runtime lifecycle. Normal deployment uses `mountStudio()` or
`autoMountStudio()` above. The lower-level runtime exposes the same canonical interchange operations:

```ts
import {
  createStudioStandaloneRuntime,
  parseStudioStandaloneProject,
  serializeStudioStandaloneProject,
} from '@kumwe/studio';

const studio = createStudioStandaloneRuntime();
document.querySelector('#studio')?.append(studio);

const json = studio.exportProjectJson();
studio.importProjectJson(parseStudioStandaloneProject(json));

const saveIntent = studio.exportSaveIntentJson('save-as-new-type');
```

Serialization is deterministic canonical JSON. Node and command allocation is instance-local and deterministic,
so identical actions on separate blank mounts produce identical portable projects without sharing state.
