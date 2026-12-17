# Media contract

## Responsibility split

Studio provides a coherent media user experience. The host owns media identity, binary custody, authorization, quotas, processing, malware scanning, metadata persistence, retention, URLs and publication policy.

The host's media catalogue projection conforms to [`media-asset.schema.json`](../../schemas/media-asset.schema.json). The much smaller value persisted in a Studio artifact conforms to [`media-reference.schema.json`](../../schemas/media-reference.schema.json). These are deliberately different contracts.

## Stable references

An artifact stores a closed, bounded media reference containing the opaque stable asset ID, optional pinned asset revision, semantic usage, optional rendition/focal/crop intent, and accessibility semantics for that particular use. It MUST NOT copy the MediaAsset catalogue projection into the entry or Blueprint.

The reference's accessibility value is exactly one of informative text with optional caption, explicit decorative state, or bindings to entry fields that supply alternative text and optional caption. This usage-specific value takes precedence over any catalogue default suggested by a MediaAsset projection. A crop rectangle uses normalized coordinates; semantic validation additionally requires it to remain inside the source bounds.

References MUST NOT store a URL, expiring signed URL, filesystem/object-store path, binary/base64 data, upload session, credential, arbitrary transform command, or delivery parameter. The host resolves delivery URLs and renderer resources at render time.

The safety-critical `0.1-draft` MediaReference has no generic extension map. Extension-specific presentation data belongs in the containing content field, block property, or other typed value whose registered schema can bound and validate it; it MUST NOT be smuggled into a media reference as arbitrary metadata.

A stable asset identity may be accepted while its binary is still being scanned or transformed. Identity, processing readiness, actor access, and permission to use an asset on a particular surface are separate decisions. Holding a reference never proves that preview, save, publication, or delivery is allowed.

## Standard operations

The media port supports negotiated subsets of:

- permission-aware browse, search, filter and cursor pagination;
- upload initialization, chunk transfer, resume, cancellation and completion;
- processing-status subscription or polling;
- asset metadata read and authorized update;
- rendition and crop/focal-point preview;
- replace-with-new-revision without silently changing historical output;
- explicit external import when host policy permits;
- usage/dependency inspection before archive or deletion.

## Upload lifecycle

1. Studio requests an upload with filename, declared media type, byte size and content purpose.
2. The host authorizes and returns a bounded upload plan.
3. Transfer follows the plan; browser-supplied media type is not trusted.
4. The host verifies size, signature/type, dimensions or duration, malware policy and processing constraints.
5. After durable commit, the host returns an accepted stable asset identity in `processing`, `ready`, `rejected`, or `quarantined` state. Processing may continue asynchronously under that identity.
6. Studio MAY preserve or create a binding to an accepted stable identity while it is `processing`, so work and references survive processing latency.
7. Before previewing a rendition, saving a use that requires readiness, publishing, or delivering, Studio asks the host to apply the current actor, field/block, processing, moderation, and surface policy. A stable identity does not bypass that decision.

Failed or abandoned upload sessions do not create an accepted asset identity. A rejected or quarantined accepted asset remains stably identifiable for diagnostics and authorized replacement, but is not thereby usable or publishable.

The upload controller checks the returned plan against the existing closed plan shape and integer bounds
in `media-upload-session.schema.json` before entering `authorized` or transferring bytes. A malformed plan
produces the generic `studio.media/upload-failed` refusal without transfer or completion. The accepted
plan is detached from the host response so later adapter mutation cannot change the active byte budget.

## Canonical policy vectors

Upload policy behaviour carries canonical vectors in [`schemas/vectors/media/`](../../schemas/vectors/media/), published verbatim through `@kumwe/studio-testkit` under `vectors/media/`. A vector fixes one host-declared upload policy, one upload request, and either the deterministic policy-derived upload plan or a stable failure code from the closed media failure vocabulary; vectors additionally fix cancellation legality per session state and retry-under-a-fresh-session legality. Rejection vectors may pin raw request values — byte counts, declared media types, filenames — that the user-facing failure message MUST NOT echo; oversize byte counts travel only as machine-readable diagnostic parameters. The TypeScript reference replays the whole corpus (`packages/media/test/media-vectors.test.ts`); every conforming implementation, in any language, MUST reproduce the same outcomes.

## Upload operations on the wire

The upload lifecycle is addressable, not merely described. The media port carries
`authorize-upload`, `complete-upload`, `abort-upload`, `upload-status` and `import-external` alongside
`get` and `list`, each bound to its route and capability identifier by the
[operation registry](../../schemas/host-operations.schema.json).

Bytes never cross the JSON port. `authorize-upload` applies host policy **before any byte moves** and
returns a [media upload grant](../../schemas/media-upload-grant.schema.json): a short-lived, bounded,
single-purpose https destination the host controls, with the chunk plan and any headers the client must
send verbatim. The client transfers directly to that destination, so custody, quotas and storage
placement stay host-owned and a large body never traverses the port transport (ADR 0015).

For the browser integration, successful receipt of the `authorize-upload` result is the grant's effective
issuance point. The exact usability rule is `issuedAt <= now < expiresAt`, and `expiresAt - issuedAt` MUST be
positive and no greater than 15 minutes. The requested byte size and the returned plan's `maximumBytes` MUST
each be no greater than the active session's exact `limits.maxMediaUploadBytes`; a grant MUST also cover the
exact requested size. Header count, names and values retain the grant schema bounds. The raw transfer seam sees
only that validated grant, bytes and grant-relative offset. It receives no Studio session identity and cannot
authorize, complete or abort. A terminal byte-transfer or completion failure best-effort calls `abort-upload`,
clears the grant locally and reauthorizes before retry.

`complete-upload` closes the transfer. The host verifies what it actually received — a client-declared
media type or checksum is never trusted — and mints the stable asset identity, which may still be
`processing` or `quarantined`. `upload-status` polls an accepted asset whose processing has not
settled, `abort-upload` releases a grant the client will not use without deleting an accepted asset,
and `import-external` fetches a candidate under the host runtime hardening its threat obligations
require: the lexical URL policy is necessary but not sufficient, so redirect re-validation, DNS
rebinding defence, response verification and size bounds remain the host's.

## Author assistance

For informative images, Studio requires an accessible text alternative or a binding to a field that will provide one. Decorative media requires an explicit decorative choice. Automated suggestions are labeled suggestions and require human confirmation where content meaning is involved.

Studio exposes focal point, crop previews, intrinsic dimensions, rendition warnings, caption and credit/license metadata when supported. It warns when chosen media is too small, excessively large, unsupported, still processing, or inaccessible to the publication context.

`StudioMediaFieldController` implements the host-neutral authoring state machine for browse, bounded
search, cursor pagination, selection, replacement, paste/drop/file upload, progress, cancellation,
retry, accessibility, focal point, rendition intent, and orphan recovery. The controller receives a
host `MediaProvider` and optional upload transport; it owns no storage or delivery authority.
Dynamic entry, context, resource, and query bindings are read-only. Only static bindings can be
replaced or edited.

`@kumwe/studio` mounts that state machine through `studio.control/media-reference` and
`studio.control/media-collection`. The single-reference control exposes labelled browse, search,
pagination, file/paste/drop upload, progress, cancel/retry, replace, orphan, alternative-text,
decorative, caption, focal-point, and rendition controls. The collection control adds bounded
multi-selection, metadata editing, removal, and explicit keyboard-operable ordering. Both require a
host-injected provider, preserve the last schema-valid reference during invalid transient input, and
reject unknown members so catalogue metadata, bytes, paths, and URLs cannot enter a canonical value.

Image framing MUST preserve the media reference and any linked description. The nine focal
positions and custom coordinates use the same normalized `focalPoint`. Divide percentages from
the left and top by 100 when writing `x` and `y`. Stretching an image leaves the focal point
unused and MUST preserve it for a later fit change. A reference's explicit `renditionIntent.fit`
takes precedence over the block fit. Returning to automatic fit removes only that override.
The rendition role remains a request to the host's delivery policy.

## Privacy and security

Media search results, thumbnails, metadata and counts are authorization-filtered by the host. Upload filenames are display metadata, not storage paths. SVG, HTML, PDF, video and other active formats follow host sanitization and content-disposition policy. EXIF/location and other sensitive metadata handling is explicit.

Remote URL import is disabled by default and, when enabled, is performed by a hardened host fetcher with SSRF, redirect, DNS rebinding, size, timeout and content checks. Studio never fetches arbitrary author URLs with privileged browser or host credentials.

## External sources

When host policy enables remote URL import or embed resolution, every author-supplied external source URL MUST pass the canonical external-URL policy exported by `@kumwe/studio-core` (`validateExternalUrl` with `STUDIO_DEFAULT_URL_POLICY`) before the host fetches anything. The default policy admits only `https:` URLs of bounded length and rejects, with a stable reason, malformed candidates, embedded credentials, disallowed schemes, and hosts naming loopback, private, link-local, carrier-grade NAT, unspecified, or broadcast addresses in any numeric encoding the URL parser accepts — including IPv6 special ranges and IPv4-mapped forms — as well as `localhost`, `.localhost`, `.local`, `.internal`, and `.home.arpa` names. Ordinary public hosts, punycode/IDN hosts included, are accepted lexically.

The policy is deliberately lexical and performs no DNS resolution. DNS-rebinding defence, refusing to follow redirects across a policy boundary, re-validating every redirect target against the same policy, response content-type and size verification, and timeout enforcement are host runtime obligations of the hardened fetcher and are not claimed by the policy.

## Repository boundary

`@kumwe/studio-media` exposes `MediaProvider`, cancellation-safe `MediaLibrary`, the canonical upload
controller, and `StudioMediaFieldController`. Canonical MediaAsset and MediaReference schemas are
owned and packaged by `@kumwe/studio-protocol`, not the media package. Visual presentation remains
the responsibility of the Studio shell/custom field using this headless state machine. Evidence for
complete browser accessibility and host-specific media-policy conformance remains a release-gate
obligation and is not inferred from this implementation.

Kumwe App will expose authoritative media operations from its media application services through Producer's
PHP realization. Producer translates the pinned Studio contract but owns neither media authority nor storage.
A separate media repository is unnecessary unless a future independent media service develops a lifecycle and
audience beyond Studio; generic hosts may implement the same public media contract without Producer.
