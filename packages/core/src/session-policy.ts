import type {
  BlueprintBatchOperation,
  BlueprintCommand,
  BlueprintDocument,
  BlueprintNode,
  ContentModelDocument,
  EntryDocument,
  HostCapabilities,
  JsonObject,
  JsonValue,
  QualifiedName,
  StudioLimits,
  StudioTypography,
} from '@kumwe/studio-protocol';
import { utf8ByteLength } from './canonical.js';
import { cloneContractValue } from './clone.js';
import { applyOperation, StudioCommandError } from './commands.js';
import {
  parseStudioTracks,
  parseStudioMotion,
  parseStudioTypography,
} from './production-values.js';

export type StudioCommandPolicyLimits = Pick<
  StudioLimits,
  | 'maxChildrenPerSlot'
  | 'maxCommandBatch'
  | 'maxDepth'
  | 'maxExtensionBytes'
  | 'maxNodes'
  | 'maxPropertyBytes'
  | 'maxRichTextBytes'
  | 'maxRichTextDepth'
  | 'maxSlotsPerNode'
>;

export interface StudioSessionPolicyOptions {
  /** Omit only for an unconfigured local session. */
  hostCapabilities?: Pick<HostCapabilities, 'capabilities'>;
  /** Command-time resource policy. Omitted members use immutable protocol maxima. */
  limits?: Readonly<Partial<StudioCommandPolicyLimits>>;
  /** Exact resolved permission projection used by per-node authoring policy. */
  permissions?: readonly QualifiedName[];
}

export interface ResolvedStudioSessionPolicy {
  limits: Readonly<StudioCommandPolicyLimits>;
  permissions: ReadonlySet<QualifiedName>;
  motion: boolean;
  parallax: boolean;
  tracks: boolean;
  pageTypography: boolean;
  siteStyle: boolean;
  typography: boolean;
}

/** Configured hosts opt into each optional renderer contract independently. */
export const STUDIO_PAGE_TYPOGRAPHY_CAPABILITY: Readonly<{
  id: 'studio.renderer/page-typography';
  version: '1.0.0';
}> = Object.freeze({
  id: 'studio.renderer/page-typography',
  version: '1.0.0',
});

export const STUDIO_SITE_STYLE_CAPABILITY: Readonly<{
  id: 'studio.renderer/site-style';
  version: '1.0.0';
}> = Object.freeze({
  id: 'studio.renderer/site-style',
  version: '1.0.0',
});

export const STUDIO_SITE_REGIONS_CAPABILITY: Readonly<{
  id: 'studio.renderer/site-regions';
  version: '1.0.0';
}> = Object.freeze({
  id: 'studio.renderer/site-regions',
  version: '1.0.0',
});

export function supportsStudioSiteRegions(host: Pick<HostCapabilities, 'capabilities'>): boolean {
  return supportsStudioSiteStyle(host) && supportsRenderer(host, STUDIO_SITE_REGIONS_CAPABILITY.id);
}

export function supportsStudioSiteStyle(host: Pick<HostCapabilities, 'capabilities'>): boolean {
  return supportsRenderer(host, STUDIO_SITE_STYLE_CAPABILITY.id);
}

function supportsRenderer(
  host: Pick<HostCapabilities, 'capabilities'>,
  id: QualifiedName,
): boolean {
  return host.capabilities.some((feature) => feature.id === id && feature.version === '1.0.0');
}

export function supportsStudioMotion(host: Pick<HostCapabilities, 'capabilities'>): boolean {
  return supportsRenderer(host, 'studio.renderer/motion') || supportsStudioParallax(host);
}

export function supportsStudioParallax(host: Pick<HostCapabilities, 'capabilities'>): boolean {
  return host.capabilities.some(
    ({ id, version }) => id === 'studio.renderer/motion' && version === '1.1.0',
  );
}

export function supportsStudioTracks(host: Pick<HostCapabilities, 'capabilities'>): boolean {
  return supportsRenderer(host, 'studio.renderer/tracks');
}

export function supportsStudioPageTypography(
  host: Pick<HostCapabilities, 'capabilities'>,
): boolean {
  return supportsRenderer(host, STUDIO_PAGE_TYPOGRAPHY_CAPABILITY.id);
}

export function supportsStudioTypography(host: Pick<HostCapabilities, 'capabilities'>): boolean {
  return supportsRenderer(host, 'studio.renderer/typography');
}

/** Immutable protocol ceilings used when a low-level session has no host configuration. */
export const STUDIO_PROTOCOL_MAXIMUM_COMMAND_POLICY_LIMITS: Readonly<StudioCommandPolicyLimits> =
  Object.freeze({
    maxChildrenPerSlot: 10_000,
    maxCommandBatch: 10_000,
    maxDepth: 128,
    maxExtensionBytes: 10_485_760,
    maxNodes: 100_000,
    maxPropertyBytes: 10_485_760,
    maxRichTextBytes: 10_485_760,
    maxRichTextDepth: 128,
    maxSlotsPerNode: 100,
  });

const LIMIT_MINIMUMS: Readonly<Record<keyof StudioCommandPolicyLimits, number>> = Object.freeze({
  maxChildrenPerSlot: 0,
  maxCommandBatch: 1,
  maxDepth: 1,
  maxExtensionBytes: 0,
  maxNodes: 1,
  maxPropertyBytes: 0,
  maxRichTextBytes: 1,
  maxRichTextDepth: 1,
  maxSlotsPerNode: 0,
});

interface LocatedNode {
  node: BlueprintNode;
  parent?: BlueprintNode;
}

interface NodeFrame {
  depth: number;
  node: BlueprintNode;
}

interface RichTextFrame {
  depth: number;
  node: JsonObject;
}

export function resolveStudioSessionPolicy(
  options: Readonly<StudioSessionPolicyOptions> = {},
): ResolvedStudioSessionPolicy {
  const supplied = options.limits ?? {};
  const limits: StudioCommandPolicyLimits = {
    maxChildrenPerSlot: resolveLimit('maxChildrenPerSlot', supplied.maxChildrenPerSlot),
    maxCommandBatch: resolveLimit('maxCommandBatch', supplied.maxCommandBatch),
    maxDepth: resolveLimit('maxDepth', supplied.maxDepth),
    maxExtensionBytes: resolveLimit('maxExtensionBytes', supplied.maxExtensionBytes),
    maxNodes: resolveLimit('maxNodes', supplied.maxNodes),
    maxPropertyBytes: resolveLimit('maxPropertyBytes', supplied.maxPropertyBytes),
    maxRichTextBytes: resolveLimit('maxRichTextBytes', supplied.maxRichTextBytes),
    maxRichTextDepth: resolveLimit('maxRichTextDepth', supplied.maxRichTextDepth),
    maxSlotsPerNode: resolveLimit('maxSlotsPerNode', supplied.maxSlotsPerNode),
  };
  return Object.freeze({
    limits: Object.freeze(limits),
    permissions: new Set(options.permissions ?? []),
    parallax:
      options.hostCapabilities === undefined || supportsStudioParallax(options.hostCapabilities),
    motion:
      options.hostCapabilities === undefined || supportsStudioMotion(options.hostCapabilities),
    tracks:
      options.hostCapabilities === undefined || supportsStudioTracks(options.hostCapabilities),
    siteStyle:
      options.hostCapabilities === undefined || supportsStudioSiteStyle(options.hostCapabilities),
    pageTypography:
      options.hostCapabilities === undefined ||
      supportsStudioPageTypography(options.hostCapabilities),
    typography:
      options.hostCapabilities === undefined || supportsStudioTypography(options.hostCapabilities),
  });
}

/**
 * Checks the complete projected Blueprint before history commits it. The
 * reducer has already accepted the command, so this function may inspect both
 * sides of a valid transition without changing either one.
 */
export function assertBlueprintCommandPolicy(
  before: BlueprintDocument,
  command: BlueprintCommand,
  after: BlueprintDocument,
  policy: Readonly<ResolvedStudioSessionPolicy>,
): void {
  if (
    command.type === 'studio.command/batch' &&
    command.payload.operations.length > policy.limits.maxCommandBatch
  ) {
    throw resourceLimit(
      'maxCommandBatch',
      command.payload.operations.length,
      policy.limits.maxCommandBatch,
    );
  }
  assertCommandPermissions(before, command, policy);
  assertBlueprintWithinSessionPolicy(after, policy.limits);
}

export function assertBlueprintWithinSessionPolicy(
  document: BlueprintDocument,
  limits: Readonly<StudioCommandPolicyLimits>,
): void {
  let extensionBytes = extensionMapBytes(document.extensions);
  if (extensionBytes > limits.maxExtensionBytes) {
    throw resourceLimit('maxExtensionBytes', extensionBytes, limits.maxExtensionBytes);
  }
  let nodeCount = 0;
  let propertyBytes = 0;
  const stack: NodeFrame[] = document.roots.map((node) => ({ depth: 1, node }));
  while (stack.length > 0) {
    const frame = stack.pop();
    if (frame === undefined) break;
    nodeCount += 1;
    if (nodeCount > limits.maxNodes) {
      throw resourceLimit('maxNodes', nodeCount, limits.maxNodes);
    }
    if (frame.depth > limits.maxDepth) {
      throw resourceLimit('maxDepth', frame.depth, limits.maxDepth);
    }
    const slotEntries = Object.entries(frame.node.slots);
    if (slotEntries.length > limits.maxSlotsPerNode) {
      throw resourceLimit('maxSlotsPerNode', slotEntries.length, limits.maxSlotsPerNode);
    }
    propertyBytes += jsonMapPayloadBytes(frame.node.properties);
    propertyBytes += jsonMapPayloadBytes(frame.node.responsive);
    if (propertyBytes > limits.maxPropertyBytes) {
      throw resourceLimit('maxPropertyBytes', propertyBytes, limits.maxPropertyBytes);
    }
    extensionBytes += extensionMapBytes(frame.node.extensions);
    if (extensionBytes > limits.maxExtensionBytes) {
      throw resourceLimit('maxExtensionBytes', extensionBytes, limits.maxExtensionBytes);
    }
    for (const [, children] of slotEntries) {
      if (children.length > limits.maxChildrenPerSlot) {
        throw resourceLimit('maxChildrenPerSlot', children.length, limits.maxChildrenPerSlot);
      }
      for (const child of children) stack.push({ depth: frame.depth + 1, node: child });
    }
  }
  assertRichTextLimits(document as unknown as JsonValue, limits);
}

export function assertEntryWithinSessionPolicy(
  entry: EntryDocument,
  limits: Readonly<StudioCommandPolicyLimits>,
): void {
  const extensionBytes = extensionMapBytes(entry.extensions);
  if (extensionBytes > limits.maxExtensionBytes) {
    throw resourceLimit('maxExtensionBytes', extensionBytes, limits.maxExtensionBytes);
  }
  assertRichTextLimits(entry as unknown as JsonValue, limits);
}

export function assertModelWithinSessionPolicy(
  model: ContentModelDocument,
  limits: Readonly<StudioCommandPolicyLimits>,
): void {
  let extensionBytes = extensionMapBytes(model.extensions);
  for (const relationship of model.relationships) {
    extensionBytes += extensionMapBytes(relationship.extensions);
  }
  const fields = [...model.fields];
  while (fields.length > 0) {
    const field = fields.pop();
    if (field === undefined) break;
    extensionBytes += extensionMapBytes(field.extensions);
    fields.push(...(field.fields ?? []));
  }
  if (extensionBytes > limits.maxExtensionBytes) {
    throw resourceLimit('maxExtensionBytes', extensionBytes, limits.maxExtensionBytes);
  }
  assertRichTextLimits(model as unknown as JsonValue, limits);
}

function resolveLimit<TKey extends keyof StudioCommandPolicyLimits>(
  key: TKey,
  supplied: StudioCommandPolicyLimits[TKey] | undefined,
): StudioCommandPolicyLimits[TKey] {
  const maximum = STUDIO_PROTOCOL_MAXIMUM_COMMAND_POLICY_LIMITS[key];
  const value = supplied ?? maximum;
  if (!Number.isSafeInteger(value) || value < LIMIT_MINIMUMS[key] || value > maximum) {
    throw new RangeError(
      `${key} must be an integer between ${String(LIMIT_MINIMUMS[key])} and ${String(maximum)}.`,
    );
  }
  return value;
}

function assertCommandPermissions(
  document: BlueprintDocument,
  command: BlueprintCommand,
  policy: Readonly<ResolvedStudioSessionPolicy>,
): void {
  const { permissions } = policy;
  if (command.type === 'studio.command/batch') {
    const trial = cloneContractValue(document);
    for (const operation of command.payload.operations) {
      assertOperationPermissions(trial, operation, policy);
      applyOperation(trial, operation);
    }
    return;
  }
  if (command.type === 'studio.command/apply-pattern') {
    assertDestinationPermission(document, command.payload.destination.parentNodeId, permissions);
    for (const node of command.payload.nodes) assertSubtreePermission(node, policy, 'create');
    return;
  }
  if (command.type === 'studio.command/reset-inherited-property') {
    assertLocatedNodePermission(document, command.payload.nodeId, permissions);
    return;
  }
  assertOperationPermissions(document, command, policy);
}

function assertOperationPermissions(
  document: BlueprintDocument,
  operation: BlueprintBatchOperation,
  policy: Readonly<ResolvedStudioSessionPolicy>,
): void {
  const { permissions } = policy;
  switch (operation.type) {
    case 'studio.command/insert-node':
    case 'studio.command/restore-node':
      assertDestinationPermission(
        document,
        operation.payload.destination.parentNodeId,
        permissions,
      );
      assertSubtreePermission(operation.payload.node, policy, 'create');
      return;
    case 'studio.command/remove-node': {
      const location = requireLocatedNode(document, operation.payload.nodeId);
      assertNodePermission(location.parent, permissions);
      assertSubtreePermission(location.node, policy, 'existing');
      return;
    }
    case 'studio.command/move-node': {
      const location = requireLocatedNode(document, operation.payload.nodeId);
      assertNodePermission(location.parent, permissions);
      assertSubtreePermission(location.node, policy, 'existing');
      assertDestinationPermission(
        document,
        operation.payload.destination.parentNodeId,
        permissions,
      );
      return;
    }
    case 'studio.command/duplicate-node': {
      const location = requireLocatedNode(document, operation.payload.nodeId);
      assertNodePermission(location.parent, permissions);
      assertSubtreePermission(location.node, policy, 'create');
      assertDestinationPermission(
        document,
        operation.payload.destination?.parentNodeId,
        permissions,
      );
      return;
    }
    case 'studio.command/reorder-children':
      assertDestinationPermission(document, operation.payload.parentNodeId, permissions);
      for (const nodeId of operation.payload.order) {
        assertLocatedNodePermission(document, nodeId, permissions);
      }
      return;
    case 'studio.command/set-motion':
      assertLocatedNodePermission(document, operation.payload.nodeId, permissions);
      assertStyleSupported(policy, 'motion');
      if (operation.payload.motion?.parallax) assertStyleSupported(policy, 'parallax');
      return;
    case 'studio.command/set-tracks':
      assertLocatedNodePermission(document, operation.payload.nodeId, permissions);
      assertStyleSupported(policy, 'tracks');
      return;
    case 'studio.command/set-page-typography':
      assertStyleSupported(policy, 'pageTypography');
      assertSiteVocabulary(policy, operation.payload.typography);
      return;
    case 'studio.command/set-typography':
      assertLocatedNodePermission(document, operation.payload.nodeId, permissions);
      assertStyleSupported(policy, 'typography');
      assertSiteVocabulary(policy, operation.payload.typography);
      return;
    case 'studio.command/remove-binding':
    case 'studio.command/set-binding':
    case 'studio.command/set-property':
    case 'studio.command/set-size-role':
    case 'studio.command/unset-property':
    case 'studio.command/unset-size-role':
      assertLocatedNodePermission(document, operation.payload.nodeId, permissions);
      return;
  }
}

function assertDestinationPermission(
  document: BlueprintDocument,
  parentNodeId: string | undefined,
  permissions: ReadonlySet<QualifiedName>,
): void {
  if (parentNodeId !== undefined) assertLocatedNodePermission(document, parentNodeId, permissions);
}

function assertLocatedNodePermission(
  document: BlueprintDocument,
  nodeId: string,
  permissions: ReadonlySet<QualifiedName>,
): void {
  assertNodePermission(requireLocatedNode(document, nodeId).node, permissions);
}

function assertStyleSupported(
  policy: Readonly<ResolvedStudioSessionPolicy>,
  feature: 'parallax' | 'tracks' | 'motion' | 'pageTypography' | 'siteStyle' | 'typography',
): void {
  if (!policy[feature]) {
    throw new StudioCommandError(
      'unsupported-command',
      `This host does not support ${feature === 'pageTypography' ? 'page typography' : feature === 'siteStyle' ? 'site style' : feature} overrides.`,
    );
  }
}

// Existing hosts still accept their original, smaller text vocabulary.
function assertSiteVocabulary(
  policy: Readonly<ResolvedStudioSessionPolicy>,
  typography: StudioTypography | undefined,
): void {
  if (policy.siteStyle || typography === undefined) return;
  for (const part of [typography.body, typography.heading]) {
    if (
      (part?.color !== undefined && !part.color.startsWith('#')) ||
      (part?.font !== undefined &&
        !['system', 'sans', 'serif', 'classic', 'mono'].includes(part.font)) ||
      (part?.decoration !== undefined &&
        !['none', 'underline', 'line-through', 'overline'].includes(part.decoration))
    ) {
      assertStyleSupported(policy, 'siteStyle');
    }
  }
}

function assertSubtreePermission(
  root: BlueprintNode,
  policy: Readonly<ResolvedStudioSessionPolicy>,
  action: 'create' | 'existing',
): void {
  const stack = [root];
  while (stack.length > 0) {
    const node = stack.pop();
    if (node === undefined) break;
    assertNodePermission(node, policy.permissions);
    // A host can lose a capability. Existing styled blocks remain movable without data loss.
    if (action === 'create' && node.tracks !== undefined) {
      assertStyleSupported(policy, 'tracks');
      if (node.type !== 'studio.core/columns')
        throw new StudioCommandError('unsupported-command', 'Tracks require a Columns block.');
      parseStudioTracks(node.tracks);
    }
    if (action === 'create' && node.motion !== undefined) {
      assertStyleSupported(policy, 'motion');
      if (parseStudioMotion(node.motion).parallax) assertStyleSupported(policy, 'parallax');
    }
    if (action === 'create' && node.typography !== undefined) {
      assertStyleSupported(policy, 'typography');
      assertSiteVocabulary(policy, parseStudioTypography(node.typography));
    }
    for (const children of Object.values(node.slots)) stack.push(...children);
  }
}

function assertNodePermission(
  node: BlueprintNode | undefined,
  permissions: ReadonlySet<QualifiedName>,
): void {
  const required = node?.authoring.requiredPermission;
  if (required !== undefined && !permissions.has(required)) {
    throw new StudioCommandError(
      'permission-forbidden',
      `Node ${String(node?.id)} requires the ${required} permission for this command.`,
    );
  }
}

function requireLocatedNode(document: BlueprintDocument, nodeId: string): LocatedNode {
  const located = findLocatedNode(document.roots, nodeId);
  if (located === undefined) {
    throw new StudioCommandError('node-not-found', `Node ${nodeId} does not exist.`);
  }
  return located;
}

function findLocatedNode(
  nodes: readonly BlueprintNode[],
  nodeId: string,
  parent?: BlueprintNode,
): LocatedNode | undefined {
  for (const node of nodes) {
    if (node.id === nodeId) return parent === undefined ? { node } : { node, parent };
    for (const children of Object.values(node.slots)) {
      const found = findLocatedNode(children, nodeId, node);
      if (found !== undefined) return found;
    }
  }
  return undefined;
}

function assertRichTextLimits(root: JsonValue, limits: Readonly<StudioCommandPolicyLimits>): void {
  const stack: JsonValue[] = [root];
  while (stack.length > 0) {
    const value = stack.pop();
    if (value === undefined || value === null || typeof value !== 'object') continue;
    if (Array.isArray(value)) {
      stack.push(...value);
      continue;
    }
    if (value.type === 'doc' && Array.isArray(value.content)) {
      const bytes = jsonBytes(value);
      if (bytes > limits.maxRichTextBytes) {
        throw resourceLimit('maxRichTextBytes', bytes, limits.maxRichTextBytes);
      }
      const depth = richTextDepth(value);
      if (depth > limits.maxRichTextDepth) {
        throw resourceLimit('maxRichTextDepth', depth, limits.maxRichTextDepth);
      }
      continue;
    }
    for (const child of Object.values(value)) stack.push(child);
  }
}

function richTextDepth(document: JsonObject): number {
  let maximum = 1;
  const stack: RichTextFrame[] = [{ depth: 1, node: document }];
  while (stack.length > 0) {
    const frame = stack.pop();
    if (frame === undefined) break;
    maximum = Math.max(maximum, frame.depth);
    const content = frame.node.content;
    if (!Array.isArray(content)) continue;
    for (const child of content) {
      if (isJsonObject(child)) stack.push({ depth: frame.depth + 1, node: child });
    }
  }
  return maximum;
}

function extensionMapBytes(value: Record<QualifiedName, JsonValue> | undefined): number {
  return jsonMapPayloadBytes(value);
}

function jsonMapPayloadBytes(value: JsonObject | undefined): number {
  if (value === undefined || Object.keys(value).length === 0) return 0;
  return Math.max(0, jsonBytes(value) - 2);
}

function jsonBytes(value: JsonValue): number {
  let serialized: string;
  try {
    const candidate = JSON.stringify(value);
    if (candidate === undefined) throw new TypeError('The value is not JSON serializable.');
    serialized = candidate;
  } catch {
    throw new StudioCommandError(
      'resource-limit',
      'The command value cannot be measured within the finite JSON resource boundary.',
    );
  }
  return utf8ByteLength(serialized);
}

function isJsonObject(value: JsonValue): value is JsonObject {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function resourceLimit(
  name: keyof StudioCommandPolicyLimits,
  actual: number,
  maximum: number,
): StudioCommandError {
  return new StudioCommandError(
    'resource-limit',
    `${name} permits at most ${String(maximum)}, but the projected command requires ${String(actual)}.`,
  );
}
