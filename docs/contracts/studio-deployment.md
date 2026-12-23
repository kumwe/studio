# Studio browser deployment contract

This contract defines how a normal HTML page starts one or more compiled Studio instances, either as a local
standalone page builder or as a client of an authoritative HTTP host. The machine-readable input is
[`studio-deployment.schema.json`](../../schemas/studio-deployment.schema.json); canonical operation bodies and
results remain defined by [`authoring-http.schema.json`](../../schemas/authoring-http.schema.json).

The deployment document contains, but does not replace, the resolved session policy in
[`studio-config.schema.json`](../../schemas/studio-config.schema.json) for hosted operation. Neither document
grants server authority. The deployment tells the browser where and how to start, and the resolved
`session` supplies the PHP/host-authored actor, mode, session state, generation, permissions, limits, protocol,
resource context, and advertised host capabilities needed by the core before the first request. The later
`authoring/start` response supplies the server-accepted authoring snapshot and artifacts.

## Configuration-first mounting

One emitted deployment is one bounded JSON object associated with one ordinary DOM element. Every emitted
object requires `kind: "studio-deployment"`, `mount`, and `release`. `mount` contains a CSS selector and MUST
resolve to exactly one element in the containing document; when an explicit element or discovery association
also supplies the target, the selector MUST identify that same element. A missing target, invalid selector, or
selector that resolves more than once is an initialization error. Studio MUST NOT guess, append a replacement
container, or mount into the first match.

Configless standalone mounting is a distinct API state: the caller passes only an explicit target to
`mountStudio(target)`, or discovery finds a `[data-kumwe-studio]` element whose attribute is empty. In that case
there is no deployment JSON document. An empty or partial JSON object is malformed host output, never shorthand
for configless mounting. Several same-class, no-ID elements can therefore mount configlessly without an
ambiguous selector, while every emitted object remains independently schema-valid.

A host SHOULD emit the object in a non-executable `<script type="application/json">` element and associate that
script with its intended mount. The browser bootstrap MUST read only explicitly associated configuration
elements; it MUST NOT scan arbitrary scripts, infer an endpoint from page URLs, or treat data attributes as
permission. A declarative configuration element ID MUST be unique in the discovery scope and MUST be referenced
by exactly one mount target; sharing one deployment object across targets is invalid. The host MUST serialize
JSON safely for an HTML raw-text element, including escaping `<` so user
content cannot close the script element. Configuration is limited to 2,097,152 decoded UTF-8 bytes, JSON depth 16,
and the schema's member, array, string, URL, token, and selector bounds before any Studio instance is created.

Multiple configurations and mounts on one page are first-class. Each instance owns its draft, history,
selection, focus, lifecycle, local import/export state, transport state, and transient authentication material.
Disposing or failing one MUST NOT change, dispose, delay, or replace another, and a failed configured mount MUST
NOT become a standalone mount. Explicit discovery reports successful handles and per-target failures separately
so callers can dispose the successful set without losing failure diagnostics. A failure report MUST NOT copy or
echo the deployment document, authentication tokens, or session material; target, configuration-element ID,
phase, safe error, and optional instance correlation are sufficient. An optional `instanceId` is
correlation data only; reusing or changing it does not join sessions or grant access.

The optional `contractVersion` member states the exact contract explicitly. Omitting it selects the contract
implemented by the loaded, exactly pinned browser asset; it does not negotiate a newer contract. The `kind`
member is required and frozen as `studio-deployment`.

## Archive release binding

`release` is the exact `{version, corpusManifestDigest}` object copied from the verified
`studio-assets.json.release` beside the browser module. The build projects that object and the browser module's
compiled release identity from the same coordinated release record. After schema validation, the bootstrap
compares both fields before selector resolution, runtime construction, or network access. A cached module and a
configuration emitted for a different release therefore fail closed instead of crossing contract generations.
The bootstrap never fetches the manifest in configless mode.

Canonical deployment examples are necessarily illustrative: they participate in the schema corpus whose
digest produces the release record, so embedding the resulting current corpus digest in those same fixtures
would be circular. Executable tests overlay the release from the current coordinated record, and real PHP host
qualification copies the release directly from the built, verified `studio-assets.json`.

## Minimal standalone defaults

Configless local Studio passes no deployment object:

```ts
await mountStudio(document.querySelector('#studio-page')!);
```

An emitted standalone document remains complete and release-bound; `locale` is an optional bounded BCP 47
request for the local interface:

```json
{
  "kind": "studio-deployment",
  "mount": "#studio-page",
  "release": {
    "version": "0.1.0-beta.2",
    "corpusManifestDigest": "sha256-AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA="
  },
  "locale": "rw"
}
```

An absent `transport`, or an explicit `{ "kind": "standalone" }`, selects standalone behavior. Studio MUST NOT
make a host, authentication, discovery, or persistence request in this profile. Standalone forbids hosted
launch/session/contribution input and always resolves these local defaults:

| Setting               | Standalone default                                 |
| --------------------- | -------------------------------------------------- |
| Start                 | Blank                                              |
| Target                | Built-in standalone page target                    |
| Resource context      | A fresh local-only context scoped to this mount    |
| Initial mode          | Blueprint                                          |
| Initial presentation  | Inline                                             |
| Session state         | Editable                                           |
| Contributions         | The compiled, built-in block and pattern catalogue |
| Host type listing     | Disabled                                           |
| Durable save outcomes | None                                               |
| JSON import/download  | Enabled                                            |

The local context is an isolation and correlation identity, not a server resource. Standalone configuration
forbids `launch`, `session`, and `contributions` because the current local profile has one truthful meaning:
blank built-in authoring followed by explicit import when desired. Accepted configuration is never ignored, and
standalone values cannot be mistaken for host-authorized or durable session input.
The top-level `locale` belongs only to standalone deployment. Hosted deployments continue to obtain their
requested/resolved locale, direction, fallbacks, and time zone exclusively from `session.locale`; a hosted
top-level `locale` is invalid.

Standalone mounting supplies an isolated rendered canvas using the built-in semantic web renderer. It
labels this projection as local, not host-authoritative. The editor uses measured node identity for
selection and movement and preserves the typed document as the source of truth. Responsive preview
widths represent the authored page, not the outer embedding width. Local output, styles, measurements,
and asynchronous rendering are instance-owned and disposed with the mount. No network or host adapter is
required to see the built-in composition. A configured hosted preview failure never selects this path.

For an enabled hosted preview, the embedding application MUST supply a precompiled
`createPreviewBinding(element, port)` mount option. The runtime passes the contextual element and
the configured HTTP PreviewPort after target admission. The binding MUST stage a complete, immutable
snapshot and use that port for rendering and cancellation. It owns the isolated slotted surface and
its cleanup. No callback or credential is serialized. Missing operations, routes or a missing factory
refuse the mount. See [ADR 0047](../decisions/0047-hosted-draft-canvas.md).

A hosted mount whose resolved `session.preview.enabled` is `false` receives the same isolated local canvas
for its admitted contribution generation, labelled local and non-authoritative, with the renderer's
responsive widths. This is an explicit context for a session that declared no host preview; it grants no
authority, performs no request, and does not alter the configured routes, contribution admission, or draft
identity. A session that enables preview MUST continue to bind the host preview channel; when that binding
is absent or fails, the shell shows the textual preview state and MUST NOT substitute the local canvas.

For local editing the hosted mount derives `localFields` only from admitted definitions that the started
target lists in `coreLayout.acceptedChildTypes`. Each field must be a leaf with a closed, empty object
property schema, no slots and exactly one non-multiple `value` port. A required target dependency and
exact session lock precede this projection. Type, version and declared port value type are sufficient
within that generation. The semantic renderer uses the existing local
binding resolver and the current detached Entry. Empty fields keep a selectable outline. This changes
neither slot eligibility nor the handling of authoritative preview.

The low-level shell accepts an explicit trusted browser `localCanvasContext` for local projection and exposes
`canvasReady` for render settlement. Raw HTML is not an input. Ordinary palette insertion works without a host
event listener: `studio-insert-request` is cancelable; an adapter taking ownership must prevent its default
action. The request detail carries the explicit destination: `parentId`, `slot` when the destination is a slot,
and `position`, the index inside that collection, which the shell always sets; an adapter that ignores
`position` keeps end-of-slot placement. A composite insertion (the shell's `2 columns`, `3 columns` and
`4 columns` cards) also carries `operations`, the complete `studio.command/batch` operation list the shell
otherwise executes itself as one command; an adapter that takes ownership executes an equivalent batch
(re-mapping identifiers consistently if it owns them), and an adapter that inserts only `definition` produces a
single columns block. The standalone runtime honours both fields: it clamps `position` into the collection and
executes `operations` as one batch, refusing any operation that is not an `insert-node` of a built-in block,
and then selects the inserted block (the composite's root for `operations`) through the public `selectNode()`
seam; the reference host does the same. A synchronous listener that already changes the command session is not
followed by a second insertion: the shell completes that insertion as it does its own, so the one block the
listener added is selected and the insertion is announced once by name. On wide layouts the new row
takes focus. On narrow layouts inserting a block, columns or a pattern returns to the canvas sheet
and focuses its stage, the selected structural button or the active sheet switch, in that order. An adapter that calls `preventDefault()` owns that feedback for its asynchronous
insertion. A measured drop dispatches `insert-node` for a block, `batch` for a column layout or `apply-pattern`
for a pattern. The destination MUST admit the entire insertion. A drop does not dispatch
`studio-insert-request`. Cancelling the gesture MUST leave the document unchanged. These browser APIs do not change the
portable wire or host authority.

Standalone keeps work in browser memory. It MUST expose two explicit, non-equivalent interchange operations:

- lossless project download/import uses the canonical `AuthoringSessionSnapshot` representation needed to
  reproduce the authored state; and
- save-intent download emits the exact canonical `AuthoringSaveIntent` that a selected host save operation
  would receive.

Import MUST validate contract versions, schema shape, limits, block/contribution admission, and semantic
invariants before replacing any current draft. It MUST NOT execute code or trust authority, endpoints, tokens,
permissions, actor identities, or host revisions found in an imported file. Download is not a durable save,
publication, workflow transition, or proof that a host will accept the intent.

Local project import and download preserve the `studio.pattern/source` coordinates that the core
pattern command adds to each inserted root. Only an exact built-in pattern id, version and revision
on a matching root block type and version are admitted. Node extension payloads share a 1 MiB limit.
Additional keys, unknown coordinates, and other Blueprint, Model and Entry extension data remain
excluded. This marker can survive edits and moves but grants no plugin or execution authority.

## Hosted launch

`transport.kind: "http"` requires a complete `launch` and resolved `session`. `launch` fixes only:

- the qualified target, create/edit intent, and exact resource context;
- an exact existing source for edit, or the preferred initial blank/from-type choice for create;
- initial inline, minimized, maximized, or fullscreen presentation.

The resolved `session` is the one pre-request source for mode, editable/read-only state, actor, permissions,
limits, protocol, feature policy, blocks/plugins, and `hostCapabilities`. Its resource context MUST be
canonically equal to `launch.resourceContext`; a mismatch fails before any network request. The session's
protocol MUST be present in its host-capability protocol versions, and operation routing MUST agree with its
advertised port operations. Studio MUST NOT synthesize any missing session authority from browser defaults.

Launch and session values let Studio render an honest initial interface and form the canonical resolve/start
requests. They remain browser-readable, tamperable inputs rather than grants. The server MUST bind the
authenticated actor, authorize the target and resource, validate every request, and return the canonical
accepted target capabilities, artifacts, values, revisions, diagnostics, session generation, and contribution
generation. Studio MUST narrow its interface to that response. It MUST NOT widen a response to match the DOM
document or accept a modified deployment as authority.

An edit launch resolves its target and starts the exact configured existing source directly. A create launch
first resolves target authority in the same mount. If blank is its only authorized start, Studio starts it
directly. If `from-type` is authorized, Studio calls only the configured `authoring/list-types` route and renders
an accessible blank/exact-type chooser inside that mount, with host-backed search and opaque pagination. The
configured create source is only a preselection when it remains in the returned authorized set. Selecting an
exact type then issues one `authoring/start`; it does not visit another workspace, pre-create a definition, copy
artifacts, or fall back locally. Empty or refused type discovery remains an authoritative empty/failure result.

Content, field rules, dynamic block data, workflow state, and reusable-type catalogues come from canonical host
responses. An optional `contributions` bundle may bootstrap only the six safe declarative payloads:
`block-definition`, `pattern`, `field-adapter`, `inspector`, `design-vocabulary`, and `migration`. It contains a
bounded `generation` and payload array, never JavaScript, callbacks, markup injection, CSS, database access, or
executable migration/control code. Hosted Studio admits only payloads whose owner, ID, version, kind, and
dependency match the resolved target; the bundle generation MUST equal the `AuthoringSessionSnapshot` returned
by start. A mismatch fails closed. Executable custom controls remain precompiled registry injections governed by
host capability and extension lifecycle policy. A field adapter must declare a `requiredCapability`
present in the resolved session before its precompiled control can run. Without a declaration or a
matching grant, the adapter remains available for inspection. A dynamic block declares typed ports and
query or resource bindings. The server resolves and authorizes their data through configured host ports.

A target MAY declare `coreLayout: {acceptedChildTypes, includeProductionContent?, includeProductionPresentation?, rendererRequirements?}`. Hosted Studio then replaces
the four production layout definitions with `createCoreLayoutBlockDefinitions(coreLayout)` for that session.
`acceptedChildTypes` lists at most 64 entries, layout types included. Every listed type other than the layout
family MUST be a `block-definition` the target admits through a `required: true` contribution dependency; a
`studio.*` type outside the layout family is refused. Listing a type makes it part of the derived revision, so
it cannot drop out quietly: a type admitted only through an optional dependency is refused even when it
resolves, and a missing listed type fails the mount instead of narrowing the slots. The schema refuses reserved
`studio.*` entries; the dependency rule is semantic and enforced at mount. A host-core or an extension-owned
target MAY carry the member, which is read only from the target the server returns at start (it must equal the
resolved target) and grants nothing on its own: it takes effect only when the host-authored session locks the
derived revisions, and a lock naming `layout-<name>-r1` fails. The options are fixed when the host builds.
Changing them means regenerating the definitions from the pinned package and migrating stored locks, so a block
activated at runtime cannot join layout slots until then. A production starter pattern whose block dependencies
lock a production layout revision (`layout-<name>-r1`) cannot be admitted beside `coreLayout`; hosted policy
refuses it because its dependency lock is unavailable (ADR 0038).

When `includeProductionContent` is true, the layout slots also accept the pinned production catalog's
ordinary section children. This option never adds definitions to the session. A first-party block still
requires its exact session lock. The target MUST continue to list only host types or layout types in
`acceptedChildTypes`. Omitting the option or setting it to false preserves the original derived revisions.
See ADR 0045.

When `includeProductionPresentation` is true, hosted layouts also expose the production presentation
control and schema, including animation. The host MUST regenerate and migrate its layout locks.
This option changes neither child admission nor renderer authority.

For a target with `includeProductionContent: true`, Studio registers the built-in patterns returned by
`createCoreProductionPatterns(coreLayout)`. Each starter using a layout gets an exact version and revision
derived from that family and locks its hosted layout revisions. Patterns without layouts remain unchanged.
To admit a starter, the target MUST request it through a pattern contribution dependency and the session
MUST lock every block it uses. Hosts SHOULD request the exact returned versions and MUST NOT send duplicate
pattern payloads. Targets without this option continue to resolve the original built-ins. See ADR 0046.

## HTTP routing

Every configured host operation is `POST` with `Content-Type: application/json`, `Accept: application/json`, the
exact canonical request body, and the exact canonical result or host-error body. The closed route vocabulary is
defined once by [`host-operations.schema.json`](../../schemas/host-operations.schema.json). It covers artifact,
authoring, model, resource/dynamic data, preview, media, localization, permission, recovery, and telemetry ports.

An `operation-map` uses those stable route strings as keys and names an exact URL for each available operation,
for example `authoring/resolve-target`, `authoring/start`, `resource/search`, or `media/list`. Unknown keys are
invalid. Resolve-target and start are required for hosted opening. List-types and every other service are
optional; a configured save endpoint requires plan-save. The route set MUST equal the operation capabilities
advertised by `session.hostCapabilities`. Missing optional operations remain unavailable and their controls
remain disabled; an advertised operation without a route is invalid rather than silently synthesized.

A `single-endpoint` sends every operation advertised by `session.hostCapabilities` to its one URL. The body
remains the exact operation request; Studio adds `X-Studio-Operation` with the canonical stable route. The fixed header is a
dispatcher discriminator, not authentication, permission, or an alternate body schema. A server MUST reject an
unknown or mismatched value and validate the body against the selected operation before dispatch.

`authoring/list-types` is optional only for targets that do not offer `from-type`; a resolution that offers
`from-type` without the advertised/configured operation fails closed before start.

Endpoint URL strings are resolved against the containing document URL. Implementations MUST reject a URL that
is not HTTP(S), contains user information or a fragment, resolves outside a policy-approved origin, or conflicts
with browser security policy. Production endpoints MUST use HTTPS except for explicitly isolated loopback
development. The optional timeout defaults to 10,000 milliseconds and the bounded response limit defaults to
67,108,864 bytes. Implementations enforce both while consuming the response, not after buffering an unbounded
body.

Studio MUST NOT derive, probe, or synthesize an omitted endpoint. Once an endpoint is configured, network,
timeout, malformed response, 401, 403, 404, 409, 413, 422, 429, or server failure follows the canonical transport
and host-error rules. It MUST NOT retry a mutation without its original idempotency identity, switch to another
route, manufacture success, or fall back to standalone persistence.

## Authentication transport

Authentication configuration is evaluated for every request so a newly mounted configuration does not become a
permanent credential cache. The three supported serialized profiles are deliberately small:

### Same-origin session and CSRF

`same-origin-session` uses `credentials: "same-origin"`. The server's authentication session MUST remain in a
Secure, HttpOnly, appropriately scoped cookie; the cookie value MUST NOT appear in deployment JSON. The
configuration supplies only the CSRF header name and an unpredictable CSRF token. Studio sends that header on
every configured host POST. The server verifies the authenticated session, CSRF token, exact allowed origin,
request metadata, resource context, and operation permission independently. The Studio AJAX request must carry
the complete `Sec-Fetch-Site: same-origin`, `Sec-Fetch-Mode: cors`, and
`Sec-Fetch-Dest: empty` tuple. A duplicate, partial, or different tuple fails before session-backed work.
The reference browser boundary also rejects a missing tuple; a host that admits a non-browser or legacy client
must select and document a different verifier rather than weakening this browser profile.

The endpoint MUST resolve to the document's origin. SameSite cookies and origin checks supplement rather than
replace the CSRF token. A missing, expired, or rejected token requires a fresh host-issued configuration/session;
Studio does not scrape a cookie, hidden form, or unrelated DOM node to repair it.

### Short-lived bearer token

`bearer-token` uses `credentials: "omit"` and sends `Authorization: Bearer <token>`. `issuedAt` and `expiresAt`
are required RFC 3339 instants. The closed browser-use rule is `issuedAt <= now < expiresAt`, with a strictly
positive lifetime no greater than 15 minutes. Studio rejects malformed, future-issued, expired, zero-length,
or overlong windows before making a request; serialized deployments have no implicit clock-skew grace period.
The token MUST be narrowly scoped to the intended audience, actor session, target/resource, and permitted
operations. A refresh requires an explicit host-controlled remount or a non-serialized runtime credential
provider, and refreshed material must satisfy the same window. No refresh credential belongs in DOM JSON.

### Short-lived custom header token

`header-token` also uses `credentials: "omit"`, requires the identical `issuedAt`/`expiresAt` window, and sends
the raw token under the declared header name. Runtime validation is case-insensitive and MUST reject
browser-controlled or transport-owned names,
including `Accept`, `Content-Type`, `Content-Length`, `Cookie`, `Host`, `Origin`, `Referer`,
`X-Studio-Operation`, and the connection/proxy forwarding header families. This profile exists for established
short-lived session-token conventions; it MUST NOT carry an API key or other durable secret.

The timestamps bound only whether Studio may project the browser-visible credential. They are not signed proof,
permission, or identity: the server independently verifies the token's protected issuance/expiry claims,
signature or entropy, audience, purpose, actor/session, resource, generation, revocation, and operation.

Bearer and custom-header deployments may use an explicitly allowed cross-origin HTTPS endpoint only when that
server's CORS policy names the exact embedding origin, methods, and headers. Wildcard credential policy is not
acceptable.

All three profiles are browser-visible and therefore depend on normal XSS defenses: trusted compiled assets,
strict output encoding, a restrictive Content Security Policy, dependency integrity, and no untrusted executable
plugins. Studio MUST NOT persist, include in undo/history, export, log, diagnose, echo, or send tokens anywhere
except the exact configured operation URL being called. This includes preview, media, resource, or telemetry only
when that operation is explicitly advertised and routed; credentials never flow to renderer frames, webhooks,
asset delivery URLs, upload-grant destinations, redirects, or unrelated origins.

## Server-authoritative round trip

The browser sequence is intentionally conventional:

1. Parse and validate the bounded deployment document, resolve exactly one mount, and compile local defaults or
   an HTTP transport.
2. For HTTP, verify the resolved session/launch context and route/capability agreement, then call
   resolve-target. Existing/edit launches start directly; create launches present authorized blank/exact-type
   choices in the same mount (calling list-types only when advertised) before one exact start.
3. Accept only canonical, schema-valid results whose target, resource context, session generation, operation ID,
   revisions, and capability bounds match the active instance.
4. Apply local commands for immediate authoring feedback while preserving canonical Model, Blueprint, Entry,
   block, rich-text, and save-intent formats.
5. Before a durable action, call plan-save and show the returned affected artifacts and consequences.
6. Submit the selected idempotent save request. Reconcile only the server-accepted revisions and diagnostics.

The PHP or other host chooses storage, authentication implementation, authorization, validation, transactions,
workflow, audit, outbox/webhook behavior, preview and public rendering. Studio chooses none of them. A PHP host
can route every operation through one controller or use a closed operation map; both are equivalent when they preserve
the canonical bodies, results, errors, idempotency, revision, and security semantics above.

## Failure and configuration changes

Invalid configuration fails closed before mounting. A host MAY display a safe localized initialization error,
but MUST NOT include token values, response bodies, internal URLs, stack traces, or policy details. `read-only`
disables mutation locally and the server still rejects mutation independently.

Changing release, mount, resource, target, start source, mode, session state, capability bounds, routing, or
authentication requires a new compiled deployment/session. It MUST NOT silently transplant dirty work or
credentials. Presentation changes within one admitted live session follow the separate continuity contract and
do not require a new deployment.
