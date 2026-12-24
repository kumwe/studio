import {
  css,
  html,
  LitElement,
  nothing,
  svg,
  type CSSResult,
  type PropertyValues,
  type TemplateResult,
} from 'lit';
import { ref } from 'lit/directives/ref.js';
import { guard } from 'lit/directives/guard.js';
import {
  BlockRegistry,
  CORE_LAYOUT_BLOCK_TYPES,
  CORE_PRODUCTION_BLOCK_TYPES as block,
  CORE_PRODUCTION_CONTROL_IDS,
  RECIPE_MARKER_PROPERTY,
  coreProductionInitialProperties,
  createCoreProductionBlockDefinitions,
  createCoreProductionPatterns,
  isCoreProductionBlockType,
  permittedCommandTypes,
  planColumnsInsertion,
  projectBlueprintFieldBindings,
  recipeSelectionOperations,
  resolveSessionMode,
  supportsStudioSiteStyle,
  supportsStudioSiteRegions,
  supportsStudioMotion,
  supportsStudioTracks,
  supportsStudioParallax,
  supportsStudioTypography,
  supportsStudioPageTypography,
  StudioCommandError,
  StudioSession,
  validateBlueprint,
  type StudioCommandErrorCode,
  type StudioSessionOptions,
  type BlueprintFieldBindingProjection,
  type FieldBindingCandidate,
  type FieldBindingPortProjection,
} from '@kumwe/studio-core';
import type {
  BlockDefinition,
  ApplyPatternCommand,
  BatchCommand,
  BlueprintBatchOperation,
  BlueprintCommand,
  BlueprintDocument,
  BlueprintNode,
  BlockType,
  CommandDestination,
  ContentModelDocument,
  EntryDocument,
  DuplicateNodeCommand,
  ExperimentalShellConfiguration,
  FieldBinding,
  FieldDefinition,
  InsertNodeCommand,
  JsonValue,
  JsonSchema,
  LocalName,
  MessageReference,
  MoveNodeCommand,
  NodeId,
  PatternDocument,
  PreviewMarkerRect,
  PreviewMessage,
  QualifiedName,
  RemoveBindingCommand,
  RemoveNodeCommand,
  ReorderChildrenCommand,
  ReorderChildrenPayload,
  ResourceReferenceBindingSource,
  ResetInheritedPropertyCommand,
  RestoreNodeCommand,
  Revision,
  SetBindingCommand,
  SetPropertyCommand,
  SetPropertyPayload,
  SetSizeRoleCommand,
  SetSizeRolePayload,
  SizeRoleAxis,
  StudioContractVersion,
  StudioDiagnostic,
  StudioCommand,
  StudioSessionMode,
  StudioTypography,
  StudioTrackPlan,
  StudioSiteStyle,
  StudioSiteTextPart,
  ThemeDesignChoice,
  ThemeDesignControl,
  ThemeDocument,
  ThemeViewport,
  UnsetPropertyCommand,
  UnsetPropertyPayload,
  UnsetSizeRoleCommand,
  UnsetSizeRolePayload,
} from '@kumwe/studio-protocol';
import {
  StudioLocalCanvas,
  STUDIO_LOCAL_CANVAS_VIEWPORTS,
  type StudioLocalCanvasContext,
} from './local-canvas.js';
import {
  isScalarControlSchema,
  renderScalarControl,
  type StudioEntryValueAdapter,
} from './scalar-controls.js';
import { renderBlockPreview, renderColumnsPreview, renderPatternPreview } from './block-preview.js';
import { builderIcon } from './builder-icon.js';
import { builderStyles } from './builder-styles.js';
import {
  studioTextParts,
  studioCardIcon,
  isStudioCardIconName,
  STUDIO_CARD_ICONS,
} from '@kumwe/studio-renderer-web';
import { renderSitePanel, sitePanelStyles, type SiteView } from './site-panel.js';
import type { StudioSiteDesign } from './site-design.js';
import { siteControlStyles } from './site-controls.js';
import { siteTypographyStyles } from './site-typography-styles.js';
import { renderTextStyle } from './text-style.js';
import { mediaStyles } from './media-styles.js';
import { renderMotionControls } from './motion-controls.js';
import { inspectorStyles } from './inspector-styles.js';
import {
  applyColumnPlan,
  columnMap,
  columnOperations,
  columnPlan,
  renderColumnPicker,
  renderTrackControls,
  sectionColumnStyles,
  type ColumnPicker,
} from './section-columns.js';
import { mapStyles } from './map-styles.js';
import { canvasWorkspaceStyles } from './workspace-styles.js';
import { messageText, type StudioMessageKey, type StudioMessageOverrides } from './messages.js';
import {
  allocateDuplicateIdMap,
  collectDocumentIds,
  findAncestry,
  findOutlineLocation,
} from './outline.js';
import {
  afterDestination,
  beforeDestination,
  columnPosition,
  destinationEntries,
  emptySlotBand,
  emptySlots,
  insertedRootIds,
  isDestinationCurrent,
  levelSlots,
  pageEndDestination,
  slotEndDestination,
} from './insertion-destinations.js';
import {
  hasListedChildren,
  isNodeListed,
  listedAncestorOf,
  listingScopeFor,
  parentScopeOf,
  scopeChildren,
} from './panel-navigation.js';
import {
  StudioPreviewSurface,
  type StudioPreviewBinding,
  type StudioPreviewGeometry,
  type StudioPreviewState,
} from './preview-surface.js';
import {
  MediaServicesRequiredError,
  STUDIO_AUTHORING_CONTROL_IDS,
  StudioAuthoringControlRegistry,
  type StudioAuthoringControlChange,
  type StudioAuthoringControlHandle,
  type StudioAuthoringControlId,
  type StudioAuthoringControlOptions,
} from './authoring-controls.js';
import {
  isStudioResourceReference,
  mountStudioResourceBindingControl,
  type StudioResourceBindingChange,
  type StudioResourceBindingControlHandle,
  type StudioResourceSearchService,
} from './resource-authoring-control.js';

export interface StudioDocumentChangeDetail {
  command: BlueprintCommand | null;
  document: BlueprintDocument;
  source: 'command' | 'redo' | 'undo';
}

export interface StudioInsertRequestDetail {
  definition: BlockDefinition;
  parentId: string | null;
  /**
   * Present for a composite insertion (the column cards): the shell's default
   * action is one `studio.command/batch` of exactly these operations. A host
   * that inserts only `definition` produces a single block.
   */
  operations?: BlueprintBatchOperation[];
  /**
   * The explicit index inside the parent slot (or the document roots). The
   * shell always sets it; a host that ignores it keeps end-of-slot placement.
   */
  position?: number;
  slot?: string;
}

/** One empty container slot the page offers an add control for. */
interface AddZone {
  destination: CommandDestination;
  node: BlueprintNode;
  slot: string;
}

export interface StudioDirtyChangedDetail {
  dirty: boolean;
}

export interface StudioViewportChangeDetail {
  viewport: ThemeViewport;
}

/** Trusted styling remains host context and is never written to a Blueprint. */
export interface StudioScopedStyleChangeDetail {
  nodeId: NodeId;
  value: JsonValue;
}

interface ShellCommandEnvelope {
  artifactId: string;
  baseStateVersion: number;
  contractVersion: StudioContractVersion;
  id: string;
  kind: 'command';
  sessionGeneration: Revision;
}

interface CommandPaletteEntry {
  disabled: boolean;
  id: string;
  label: string;
  run: () => void;
}

interface CanvasDragState {
  active: boolean;
  capture?: Element;
  label: string;
  nodeId: NodeId;
  order: NodeId[];
  parentNodeId?: NodeId;
  pointerId: number;
  slot?: string;
  sourceIndex: number;
  targetIndex: number;
}

interface RemovedNodeRecord {
  destination: CommandDestination;
  label: string;
  node: BlueprintNode;
}

interface MoveDestinationOption {
  destination: CommandDestination;
  id: string;
  label: string;
  order?: NodeId[];
}

interface MoveCollection {
  collection: readonly BlueprintNode[];
  label: string;
  parentNodeId?: NodeId;
  slot?: string;
  specificity: number;
}

interface CanvasDropTarget extends MoveDestinationOption {
  distanceX: number;
  distanceY: number;
  indicator: PreviewMarkerRect;
  specificity: number;
}

interface MapDrop {
  edge: 'before' | 'after' | 'inside';
  nodeId: NodeId;
  option: MoveDestinationOption;
  slot: string | undefined;
}

interface PreviewCanvasDragState {
  map?: { document: BlueprintDocument; destinations: MoveDestinationOption[]; drop?: MapDrop };
  active: boolean;
  capture?: Element;
  label: string;
  nodeId: NodeId;
  originX: number;
  originY: number;
  pointerId: number;
  target?: CanvasDropTarget;
}

const libraryFilters = {
  all: 'studio.shell/library-all',
  layout: 'studio.shell/library-layout',
  media: 'studio.shell/library-media',
  patterns: 'studio.shell/patterns-heading',
} as const;
type LibraryFilter = keyof typeof libraryFilters;
const mediaTypes: readonly string[] = [
  block.image,
  block.gallery,
  block.video,
  block.audio,
  block.icon,
  block.attachment,
  block.embed,
  block.drawing,
];
const frequentTypes: readonly string[] = [
  block.heading,
  block.richText,
  block.image,
  block.callToAction,
  block.section,
  block.divider,
];
const libraryKeywords = new Map<string, StudioMessageKey>([
  [block.callToAction, 'studio.shell/library-button-keywords'],
  [block.image, 'studio.shell/library-image-keywords'],
  [block.richText, 'studio.shell/library-rich-text-keywords'],
]);

type PaletteItem =
  | { kind: 'block' }
  | { kind: 'columns'; count: number }
  | { kind: 'pattern'; pattern: PatternDocument };

/** A card and its first root definition, carried over one unchanged draft. */
interface PaletteDragState {
  active: boolean;
  cancelled: boolean;
  capture?: Element;
  definition: BlockDefinition;
  document: BlueprintDocument;
  item: PaletteItem;
  label: string;
  originX: number;
  originY: number;
  pointerId: number;
  target?: CanvasDropTarget;
}

interface MountedAuthoringControl {
  handle: StudioAuthoringControlHandle;
  holder: HTMLElement;
  signature: string;
}

interface MountedResourceBindingControl {
  handle: StudioResourceBindingControlHandle;
  holder: HTMLElement;
  signature: string;
}

interface InspectorAuthoringTarget {
  binding?: FieldBinding;
  control: QualifiedName;
  key: string;
  kind: 'port' | 'property';
  label: string;
  name: string;
  nodeId: NodeId;
  profile?: string;
  readOnly: boolean;
  value: unknown;
}

interface InspectorResourceBindingTarget {
  binding?: FieldBinding;
  key: string;
  label: string;
  multiple: boolean;
  nodeId: NodeId;
  port: string;
  readOnly: boolean;
}

export class KumweStudioElement extends LitElement {
  public static override properties = {
    announcement: { attribute: false, state: true },
    authoringControlRegistry: { attribute: false },
    canvasDirectManipulation: { attribute: false, state: true },
    canvasGeometry: { attribute: false, state: true },
    commandSession: { attribute: false },
    configuration: { attribute: false },
    contentModel: { attribute: false },
    designControls: { attribute: false },
    document: { attribute: false },
    inspectorMode: { attribute: false },
    entryValues: { attribute: false },
    focusedEntryNodeId: { attribute: false, state: true },
    hoveredNodeId: { attribute: false, state: true },
    libraryOpen: { attribute: false, state: true },
    libraryQuery: { attribute: false, state: true },
    libraryFilter: { attribute: false, state: true },
    activePane: { attribute: false, state: true },
    localCanvasContext: { attribute: false },
    localCanvasState: { attribute: false, state: true },
    messages: { attribute: false },
    patterns: { attribute: false },
    paletteFilter: { attribute: false, state: true },
    paletteOpen: { attribute: false, state: true },
    panelScopeId: { attribute: false, state: true },
    panelView: { attribute: false, state: true },
    pendingInsertDestination: { attribute: false, state: true },
    previewBinding: { attribute: false },
    previewEntry: { attribute: false },
    previewState: { attribute: false, state: true },
    resourceSearchService: { attribute: false },
    selectedNodeId: { attribute: false, state: true },
    siteDesign: { attribute: false },
    siteView: { attribute: false, state: true },
    theme: { attribute: false },
    viewports: { attribute: false },
  };

  public static override styles: CSSResult = css`
    :host {
      --studio-border: #d7dce2;
      --studio-panel: #f7f8fa;
      --studio-primary: #3157d5;
      color: #18202a;
      display: block;
      font:
        400 0.9375rem/1.45 system-ui,
        sans-serif;
      min-height: 30rem;
    }

    .workspace {
      display: grid;
      grid-template-columns:
        minmax(10rem, 13rem) minmax(18rem, 1fr) minmax(11rem, 15rem)
        minmax(12rem, 16rem);
      min-height: inherit;
    }

    .panel,
    .canvas {
      border: 1px solid var(--studio-border);
      min-inline-size: 0;
      padding: 1rem;
    }

    .panel {
      background: var(--studio-panel);
    }

    h2 {
      font-size: 0.8125rem;
      letter-spacing: 0.05em;
      margin: 0 0 0.75rem;
      text-transform: uppercase;
    }

    button {
      background: white;
      border: 1px solid var(--studio-border);
      border-radius: 0.375rem;
      color: inherit;
      cursor: pointer;
      font: inherit;
      padding: 0.5rem 0.625rem;
      text-align: left;
    }

    button:disabled {
      cursor: not-allowed;
      opacity: 0.55;
    }

    button:focus-visible {
      outline: 0.1875rem solid color-mix(in srgb, var(--studio-primary), transparent 55%);
      outline-offset: 0.125rem;
    }

    /* The structure panel's focused row is its cursor: after a pointer-driven
       layer change the row is focused by script, which the platform does not
       paint as :focus-visible, so it carries the same dashed focused
       indicator the page shows for it. */
    button.outline-entry:focus:not(:focus-visible) {
      outline: 0.125rem dashed var(--studio-primary);
      outline-offset: -0.125rem;
    }

    button[aria-pressed='true'] {
      border-color: var(--studio-primary);
      box-shadow: inset 0.1875rem 0 0 var(--studio-primary);
    }

    .palette,
    .tree {
      display: grid;
      gap: 0.5rem;
      list-style: none;
      margin: 0;
      padding: 0;
    }

    .toolbar {
      display: flex;
      gap: 0.5rem;
      justify-content: flex-end;
      margin-bottom: 1rem;
    }

    .command-palette-toggle {
      font-size: 0.8125rem;
      margin-bottom: 0.75rem;
      padding: 0.375rem 0.5rem;
    }

    .command-palette {
      background: var(--studio-panel);
      border: 1px solid var(--studio-border);
      border-radius: 0.375rem;
      display: grid;
      gap: 0.5rem;
      margin-bottom: 1rem;
      padding: 0.75rem;
    }

    .command-palette input {
      border: 1px solid var(--studio-border);
      border-radius: 0.375rem;
      box-sizing: border-box;
      font: inherit;
      inline-size: 100%;
      min-inline-size: 0;
      padding: 0.5rem 0.625rem;
    }

    .command-palette .hint {
      margin: 0;
    }

    .command-results {
      display: grid;
      gap: 0.375rem;
      list-style: none;
      margin: 0;
      padding: 0;
    }

    .command-empty {
      color: #5d6671;
      margin: 0;
    }

    .canvas-chip {
      touch-action: none;
    }

    .drop-indicator {
      border: 1px dashed var(--studio-primary);
      border-radius: 0.375rem;
      font-weight: 550;
      margin: 0 0 0.75rem;
      padding: 0.375rem 0.5rem;
    }

    .node-children {
      border-inline-start: 1px solid var(--studio-border);
      margin: 0.5rem 0 0 0.75rem;
      padding-inline-start: 0.75rem;
    }

    .empty {
      color: #5d6671;
      padding: 3rem 1rem;
      text-align: center;
    }

    .hint {
      color: #5d6671;
      font-size: 0.75rem;
      margin: 0 0 0.75rem;
      overflow-wrap: anywhere;
    }

    .unresolved {
      background: #fbe9e9;
      border: 1px solid #e5b6b6;
      border-radius: 0.25rem;
      color: #7c1d1d;
      font-size: 0.75rem;
      padding: 0 0.25rem;
    }

    .canvas-add-zones button {
      font-size: 0.8125rem;
      padding: 0.375rem 0.5rem;
    }

    .viewport-switcher {
      display: flex;
      flex-wrap: wrap;
      gap: 0.375rem;
      margin-bottom: 0.75rem;
    }

    .viewport-switcher button {
      font-size: 0.8125rem;
      padding: 0.375rem 0.5rem;
    }

    .preview-region {
      background: white;
      border: 0;
      border-radius: 0;
      display: flex;
      flex: 1 0 auto;
      flex-direction: column;
      margin: 0;
      padding: 0;
    }

    .preview-status {
      background: #f6f8fb;
      border-block-end: 1px solid var(--studio-border);
      color: var(--studio-muted, #5d6671);
      font-size: 0.75rem;
      margin: 0;
      padding: 0.25rem 0.75rem;
    }

    .preview-surface-slot {
      display: block;
      max-inline-size: 100%;
      overflow: visible;
    }

    .preview-stage {
      flex: 1 0 auto;
      isolation: isolate;
      overflow: auto;
      position: relative;
    }

    .preview-stage:focus-visible {
      outline: 0.1875rem solid color-mix(in srgb, var(--studio-primary), transparent 55%);
      outline-offset: 0.125rem;
    }

    .preview-surface-slot::slotted(iframe) {
      border: 0;
      display: block;
      inline-size: 100%;
      min-block-size: 20rem;
    }

    .preview-canvas-overlay {
      inset-block-start: 0;
      inset-inline-start: 0;
      max-inline-size: none;
      overflow: hidden;
      pointer-events: none;
      position: absolute;
      z-index: 1;
    }

    .preview-canvas-region {
      fill: transparent;
      pointer-events: all;
      stroke: transparent;
      stroke-width: 2;
      vector-effect: non-scaling-stroke;
    }

    .preview-canvas-overlay[data-interactive='false'] .preview-canvas-region {
      pointer-events: none;
    }

    .preview-canvas-overlay[data-interactive='true'] {
      pointer-events: auto;
    }

    /* Let pointer events reach shared areas between page hit targets. */
    .local-canvas-region[data-shared] .preview-canvas-overlay {
      pointer-events: none;
    }
    .preview-canvas-add-zone circle {
      pointer-events: all;
    }

    .canvas-edit-toggle {
      margin: 0;
    }

    .preview-canvas-region[data-hovered='true'] {
      fill: color-mix(in srgb, var(--studio-primary), transparent 92%);
      stroke: color-mix(in srgb, var(--studio-primary), transparent 35%);
    }

    .preview-canvas-region[data-focused='true'] {
      stroke: var(--studio-primary);
      stroke-dasharray: 6 4;
      stroke-width: 2;
    }

    /* Selection keeps its solid stroke while the entry also holds focus. */
    .preview-canvas-region[data-selected='true'] {
      fill: color-mix(in srgb, var(--studio-primary), transparent 88%);
      stroke: var(--studio-primary);
      stroke-dasharray: none;
      stroke-width: 3;
    }

    .preview-canvas-drop-indicator {
      fill: color-mix(in srgb, var(--studio-primary), transparent 72%);
      pointer-events: none;
      stroke: var(--studio-primary);
      stroke-width: 2;
      vector-effect: non-scaling-stroke;
    }

    .preview-canvas-status {
      background: white;
      border: 1px dashed var(--studio-primary);
      border-radius: 0.375rem;
      font-size: 0.8125rem;
      font-weight: 550;
      margin: 0.5rem 0 0;
      padding: 0.375rem 0.5rem;
    }

    .breadcrumb ol {
      align-items: center;
      display: flex;
      flex-wrap: wrap;
      gap: 0.375rem;
      list-style: none;
      margin: 0 0 0.75rem;
      padding: 0;
    }

    .breadcrumb li + li::before {
      content: '\\203A';
      margin-inline-end: 0.375rem;
    }

    .breadcrumb button {
      font-size: 0.8125rem;
      padding: 0.25rem 0.375rem;
    }

    .breadcrumb-current {
      font-weight: 550;
    }

    .diagnostics {
      grid-column: 1 / -1;
    }

    .diagnostics-list {
      display: grid;
      gap: 0.5rem;
      list-style: none;
      margin: 0;
      padding: 0;
    }

    .diagnostics-empty {
      color: #5d6671;
      margin: 0;
    }

    .diagnostic-severity {
      font-size: 0.75rem;
      font-weight: 550;
      letter-spacing: 0.04em;
      text-transform: uppercase;
    }

    .diagnostic-severity::after {
      content: ':';
    }

    .statusbar {
      align-items: center;
      border: 1px solid var(--studio-border);
      display: flex;
      gap: 0.5rem;
      grid-column: 1 / -1;
      padding: 0.5rem 1rem;
    }

    .save-state[data-dirty='true'] {
      color: #7c4a03;
    }

    .assistive {
      block-size: 1px;
      clip-path: inset(50%);
      inline-size: 1px;
      margin: -1px;
      overflow: hidden;
      padding: 0;
      position: absolute;
      white-space: nowrap;
    }

    dl {
      display: grid;
      gap: 0.75rem;
      margin: 0;
    }

    dt {
      color: #5d6671;
      font-size: 0.75rem;
      text-transform: uppercase;
    }

    dd {
      margin: 0.125rem 0 0;
      overflow-wrap: anywhere;
    }

    .inspector-section {
      margin-top: 1rem;
    }

    .inspector-section h3 {
      font-size: 0.75rem;
      letter-spacing: 0.05em;
      margin: 0 0 0.5rem;
      text-transform: uppercase;
    }

    .inspector-rows {
      display: grid;
      gap: 0.5rem;
      list-style: none;
      margin: 0 0 0.5rem;
      padding: 0;
    }

    .inspector-row {
      align-items: center;
      display: flex;
      flex-wrap: wrap;
      gap: 0.375rem;
    }

    .inspector-authoring-row {
      display: grid;
      gap: 0.375rem;
    }

    .inspector-authoring-control,
    .inspector-resource-control {
      border: 1px solid var(--studio-border);
      border-radius: 0.375rem;
      min-inline-size: 0;
      overflow: auto;
      padding: 0.5rem;
    }

    .inspector-authoring-control :is(input, select, textarea, button),
    .inspector-resource-control :is(input, select, textarea, button) {
      font: inherit;
      max-inline-size: 100%;
    }

    .inspector-authoring-control textarea {
      box-sizing: border-box;
      inline-size: 100%;
    }

    .studio-resource-search {
      display: grid;
      gap: 0.375rem;
      grid-template-columns: minmax(0, 1fr);
    }

    .studio-resource-current,
    .studio-resource-status {
      color: #5d6671;
      font-size: 0.75rem;
      overflow-wrap: anywhere;
    }

    .studio-resource-results {
      display: grid;
      gap: 0.375rem;
      list-style: none;
      padding: 0;
    }

    .studio-resource-results li {
      align-items: center;
      display: flex;
      flex-wrap: wrap;
      gap: 0.375rem;
      justify-content: space-between;
      overflow-wrap: anywhere;
    }

    .inspector-name {
      font-size: 0.8125rem;
      font-weight: 550;
      overflow-wrap: anywhere;
    }

    .inspector input {
      border: 1px solid var(--studio-border);
      border-radius: 0.375rem;
      flex: 1 1 6rem;
      font: inherit;
      min-inline-size: 0;
      padding: 0.375rem 0.5rem;
    }

    .inspector input:disabled {
      background: var(--studio-panel);
      cursor: not-allowed;
      opacity: 0.55;
    }

    .inspector select {
      border: 1px solid var(--studio-border);
      border-radius: 0.375rem;
      flex: 1 1 6rem;
      font: inherit;
      min-inline-size: 0;
      padding: 0.375rem 0.5rem;
    }

    .inspector select:disabled {
      background: var(--studio-panel);
      cursor: not-allowed;
      opacity: 0.55;
    }

    .inspector textarea {
      border: 1px solid var(--studio-border);
      border-radius: 0.375rem;
      flex: 1 1 6rem;
      font: inherit;
      min-block-size: 3rem;
      min-inline-size: 0;
      padding: 0.375rem 0.5rem;
      resize: vertical;
    }

    .inspector-binding-model {
      border: 1px solid var(--studio-border);
      border-radius: 0.375rem;
      display: grid;
      gap: 0.375rem;
      padding: 0.5rem;
    }

    .inspector-binding-control {
      align-items: center;
      background: white;
      border-inline-start: 0.1875rem solid var(--studio-border);
      display: grid;
      flex-basis: 100%;
      gap: 0.25rem;
      padding: 0.375rem 0.5rem;
    }

    .inspector-binding-control > :is(input, select, textarea) {
      inline-size: 100%;
    }

    .inspector-binding-path,
    .inspector-binding-status {
      color: #5d6671;
      flex-basis: 100%;
      font-size: 0.75rem;
      overflow-wrap: anywhere;
    }

    .inspector-provenance {
      color: #5d6671;
      flex-basis: 100%;
      font-size: 0.75rem;
    }

    .outline-slot-label {
      color: #5d6671;
      display: block;
      font-size: 0.75rem;
      margin: 0.25rem 0;
    }

    .inspector button {
      font-size: 0.8125rem;
      padding: 0.375rem 0.5rem;
    }

    .inspector-binding-value {
      font-size: 0.75rem;
      overflow-wrap: anywhere;
    }

    .inspector-empty {
      color: #5d6671;
      margin: 0 0 0.5rem;
    }

    @media (max-width: 60rem) {
      .workspace {
        grid-template-columns: minmax(16rem, 1fr);
      }
    }

    ${canvasWorkspaceStyles}
    ${mapStyles}
    ${inspectorStyles}
    ${mediaStyles}
    ${sectionColumnStyles}
    ${builderStyles}
    .workspace[hidden] {
      display: none;
    }
    .region-workspace {
      display: grid;
      grid-template-rows: auto minmax(0, 1fr);
      block-size: var(--studio-workspace-height, clamp(32rem, 74vh, 62rem));
    }
    .region-workspace:has([role='alert']) {
      grid-template-rows: auto auto minmax(0, 1fr);
    }
    .region-workspace > kumwe-studio {
      --studio-workspace-height: 100%;
      min-block-size: 0;
      min-inline-size: 0;
    }
    .region-toolbar,
    .region-heading {
      display: flex;
      align-items: center;
      gap: 0.65rem;
      flex-wrap: wrap;
    }
    .region-heading {
      font: inherit;
      font-size: 0.92rem;
      font-weight: 550;
      margin: 0;
      color: var(--studio-primary);
    }
    .region-toolbar {
      padding: 0.5rem 0.875rem;
      border-block-end: 1px solid var(--studio-border);
      background: var(--studio-panel);
      font-size: 0.82rem;
      color: var(--studio-muted);
    }
    .region-toolbar button {
      margin-inline-start: auto;
      padding: 0.45rem 1rem;
      background: var(--studio-primary);
      color: white;
      border: 0;
    }
    .region-workspace > [role='alert'] {
      margin: 0.25rem 1rem;
      color: #942317;
    }
    ${sitePanelStyles}
    ${siteControlStyles}
    ${siteTypographyStyles}

    /* SR-019: no chrome motion is essential, so a reduced-motion preference
       zeroes every animation and transition the shell declares now or later. */
    @media (prefers-reduced-motion: reduce) {
      :host,
      *,
      *::before,
      *::after {
        animation-delay: 0s !important;
        animation-duration: 0s !important;
        animation-iteration-count: 1 !important;
        scroll-behavior: auto !important;
        transition-delay: 0s !important;
        transition-duration: 0s !important;
      }
    }
  `;

  declare public configuration: ExperimentalShellConfiguration | undefined;
  declare public authoringControlRegistry: StudioAuthoringControlRegistry | undefined;
  /**
   * Optional pre-existing core session used by a composed host runtime. When
   * present, commands and history operate on that exact session instead of a
   * second shell-owned draft.
   */
  declare public commandSession: StudioSession | undefined;
  declare public contentModel: ContentModelDocument | undefined;
  declare public designControls: ThemeDesignControl[] | undefined;
  declare public document: BlueprintDocument | undefined;
  /** Presentation only; command policy remains owned by the configured session. */
  declare public inspectorMode: 'blueprint' | 'content' | 'model' | undefined;
  declare public entryValues: StudioEntryValueAdapter | undefined;
  declare protected libraryQuery: string;
  declare protected libraryFilter: LibraryFilter;
  #lastEmittedSelection: NodeId | undefined;
  declare protected activePane: 'canvas' | 'library' | 'outline' | 'inspector';
  /** Explicit local projection. It never enables or substitutes for a host preview. */
  declare public localCanvasContext: StudioLocalCanvasContext | undefined;
  declare protected localCanvasState: 'current' | 'rendering' | 'unavailable' | undefined;
  #localCanvas: StudioLocalCanvas | undefined;
  #localCanvasHolder: HTMLElement | undefined;
  #localCanvasViewport: string | undefined;
  declare public messages: StudioMessageOverrides | undefined;
  declare public patterns: PatternDocument[] | undefined;
  declare public siteDesign: StudioSiteDesign | undefined;
  declare protected siteView: SiteView | undefined;
  declare public theme: ThemeDocument | undefined;
  /** Entry identity invalidates an in-flight render even when the layout digest did not change. */
  declare public previewEntry: Readonly<EntryDocument> | undefined;
  declare public previewBinding: StudioPreviewBinding | undefined;
  declare public resourceSearchService: StudioResourceSearchService | undefined;
  declare public viewports: ThemeViewport[] | undefined;
  declare protected announcement: string | undefined;
  declare protected canvasDirectManipulation: boolean | undefined;
  declare protected canvasGeometry: StudioPreviewGeometry | undefined;
  /** The outline entry that holds keyboard focus; drawn as a dashed page rect, distinct from hover. */
  declare protected focusedEntryNodeId: NodeId | undefined;
  /** Shared by overlay rects and outline entries so hovering either surface marks the other. */
  declare protected hoveredNodeId: NodeId | undefined;
  /** Whether the block library disclosure is open at wide widths. */
  declare protected libraryOpen: boolean;
  declare protected paletteFilter: string | undefined;
  declare protected paletteOpen: boolean | undefined;
  /**
   * The container the structure view is opened into; `undefined` is the page
   * level, which lists the whole tree. A scope survives a details round trip.
   */
  declare protected panelScopeId: NodeId | undefined;
  /** Which layer the structure column shows: the tree or the selected block's details. */
  declare protected panelView: 'structure' | 'details';
  /**
   * The explicit destination chosen through a `+` control, which the add
   * layer names and every card, command-palette insert and pattern honours
   * until a block is inserted or the author's intent ends.
   */
  declare protected pendingInsertDestination: CommandDestination | undefined;
  declare protected previewState: StudioPreviewState | 'unavailable' | undefined;
  declare protected selectedNodeId: string | undefined;

  #activeViewportId: string | undefined;
  /** The empty-container zones of the render in progress, shared by the list and the bands. */
  #addZoneCache: AddZone[] | undefined;
  readonly #authoringControls = new Map<string, MountedAuthoringControl>();
  #authoringControlsReady: Promise<void> = Promise.resolve();
  readonly #authoringDiagnostics = new Map<string, StudioDiagnostic>();
  readonly #defaultAuthoringControlRegistry = new StudioAuthoringControlRegistry();
  #announcementPending = false;
  #commandSequence = 0;
  #bindingProjection: BlueprintFieldBindingProjection | undefined;
  readonly #defaultDefinitions = createCoreProductionBlockDefinitions();
  readonly #defaultPatterns = createCoreProductionPatterns();
  #diagnostics: StudioDiagnostic[] = [];
  #drag: CanvasDragState | undefined;
  #internalDocumentUpdate = false;
  #lastDirty = false;
  #libraryWasOpen = false;
  /** The last layer announced, so a repeated transition to the same layer stays silent. */
  #announcedLayer: string | undefined;
  /** The row the hover indicator marks in the current structure listing (computed per render). */
  #hoveredRowId: NodeId | undefined;
  #paletteInvoker: HTMLElement | undefined;
  #pendingFocusNodeId: NodeId | undefined;
  /** The entries of the pending destination's collection when the `+` chose it. */
  #pendingInsertEntries: readonly NodeId[] | undefined;
  #pendingPaletteFocus = false;
  readonly #onDocumentKeydown = (event: KeyboardEvent): void => {
    if (
      event.key === 'Escape' &&
      (this.#drag !== undefined ||
        this.#previewDrag !== undefined ||
        this.#paletteDrag !== undefined) &&
      this.#cancelDrag()
    ) {
      event.preventDefault();
      event.stopPropagation();
    }
  };
  readonly #pendingPreviewAnnouncements: string[] = [];
  #activePreviewBinding: StudioPreviewBinding | undefined;
  #previewBindingGeneration: Revision | undefined;
  #previewSurface: StudioPreviewSurface | undefined;
  #previewDrag: PreviewCanvasDragState | undefined;
  #paletteDrag: PaletteDragState | undefined;
  #carryPoint: { x: number; y: number } | undefined;
  /** A completed palette drop must not also run the button's click insertion. */
  #suppressPaletteClick = false;
  readonly #removedNodes: RemovedNodeRecord[] = [];
  #registry: BlockRegistry | undefined;
  readonly #resourceBindingControls = new Map<string, MountedResourceBindingControl>();
  #session: StudioSession | undefined;
  #sessionGeneration: Revision = '';

  public constructor() {
    super();
    this.libraryQuery = '';
    this.libraryFilter = 'all';
    this.activePane = 'canvas';
    this.libraryOpen = true;
    this.panelView = 'structure';
    this.panelScopeId = undefined;
    this.pendingInsertDestination = undefined;
  }

  public get activeViewport(): ThemeViewport | undefined {
    const ordered = this.#orderedViewports();
    if (ordered.length === 0) {
      return undefined;
    }
    const chosen = ordered.find((viewport) => viewport.id === this.#activeViewportId);
    const initial = ordered.find(
      (viewport) => viewport.id === this.configuration?.session.preview.initialViewport,
    );
    return chosen ?? initial ?? ordered.find((viewport) => viewport.base) ?? ordered[0];
  }

  public get stateVersion(): number {
    return this.#session?.stateVersion ?? 0;
  }

  /** Detached dirty projection for composed shells; host authority is unchanged. */
  public get dirty(): boolean {
    return this.#session?.dirty ?? false;
  }

  /** Detached validation projection for composed shells and host status chrome. */
  public get diagnostics(): readonly StudioDiagnostic[] {
    return [...this.#diagnostics, ...this.#authoringDiagnostics.values()].map((entry) =>
      structuredClone(entry),
    );
  }

  /** Detached selection projection retained by the existing Blueprint session. */
  public get selection(): readonly NodeId[] {
    return this.#session?.selection ?? [];
  }

  /** Resolves after the latest imperative custom-field lifecycle pass settles. */
  public get authoringReady(): Promise<void> {
    return this.#authoringControlsReady;
  }

  /** Resolves when the latest local visual projection has settled. */
  public get canvasReady(): Promise<void> {
    return this.#localCanvas?.ready ?? Promise.resolve();
  }

  /** The single mode resolved from the wire configuration for this session. */
  public get sessionMode(): StudioSessionMode | undefined {
    return this.#session?.mode;
  }

  public execute(command: BlueprintCommand): BlueprintDocument {
    if (this.configuration?.session.sessionState === 'read-only') {
      const message = 'The current Studio session is read-only.';
      this.#announce('studio.shell/announce-conflict', { message });
      throw new Error(message);
    }
    const session = this.#session;
    if (session === undefined) {
      throw new Error('Load a blueprint document before executing a command.');
    }
    let next: BlueprintDocument;
    try {
      next = session.execute(command);
    } catch (error) {
      if (error instanceof StudioCommandError && CONFLICT_ERROR_CODES.has(error.code)) {
        this.#announce('studio.shell/announce-conflict', { message: error.message });
      } else {
        this.#announce('studio.shell/announce-command-failed', {
          message: error instanceof Error ? error.message : String(error),
        });
      }
      throw error;
    }
    this.#assignInternalDocument(next);
    this.selectedNodeId = session.selection[0];
    this.#emitDocumentChange({ command, document: next, source: 'command' });
    this.#syncDirty();
    return next;
  }

  /**
   * Select one host-known document node, or clear selection after a host-owned interaction.
   *
   * Hosts that allocate node identifiers execute the accepted command through `execute()` and then
   * use this seam to give palette insertion the same Inspector, outline and preview-selection parity
   * as commands Studio can construct locally. Invalid identifiers are refused by the core session.
   */
  public revealInspector(): void {
    // Host-driven and silent: a host that completes an insertion after
    // `preventDefault` announces it itself. Focus that
    // sits in a region the details view hides moves to the Back control.
    const leaving = this.#focusInsideStructureRegions();
    this.activePane = 'inspector';
    this.panelView = 'details';
    if (leaving) {
      void this.updateComplete.then(() => {
        if (this.panelView === 'details') {
          this.#focusPanelBack();
        }
      });
    }
  }

  public selectNode(nodeId: NodeId | undefined): void {
    const session = this.#session;
    if (session === undefined) {
      throw new Error('Load a blueprint document before selecting a node.');
    }
    if (nodeId === undefined) {
      session.clearSelection();
    } else {
      session.select([nodeId]);
    }
    if (nodeId !== this.selectedNodeId) {
      // As for a selection the author makes: a `+` destination never
      // outlives the selection it was chosen under.
      this.#clearInsertDestination();
    }
    this.selectedNodeId = nodeId;
    this.#previewSurface?.selectNode(nodeId);
  }

  /**
   * Accept a host save acknowledgement without replacing the local session.
   * Pass the state version captured with the saved snapshot when the host can
   * settle after newer edits; those edits remain dirty on the accepted base.
   */
  public markSaved(revision?: Revision, stateVersion?: number): void {
    const session = this.#session;
    if (session === undefined) {
      return;
    }
    session.markSaved(revision ?? session.savedRevision, stateVersion);
    this.#assignInternalDocument(session.document);
    this.#syncDirty();
  }

  /**
   * Ask the bound preview channel to refresh volatile marker geometry after
   * a host-observed resize, scroll, zoom or late-loading asset settlement.
   */
  public refreshPreviewGeometry(): void {
    this.#previewSurface?.refreshGeometry();
    this.#localCanvas?.refreshGeometry();
  }

  /**
   * Closes the bound preview channel without changing authoring state or
   * focus. A later preview session requires a fresh binding.
   */
  public teardownPreview(reason: QualifiedName): void {
    if (this.#previewSurface === undefined) {
      return;
    }
    this.#queuePreviewAnnouncement('studio.shell/announce-preview-torn-down', { reason });
    this.#previewSurface.teardown(reason);
  }

  public override disconnectedCallback(): void {
    this.siteDesign?.removeEventListener('update', this.#siteUpdated);
    this.#disposeLocalCanvas();
    this.#destroyAuthoringControls();
    this.#destroyResourceBindingControls();
    this.ownerDocument.removeEventListener('keydown', this.#onDocumentKeydown, true);
    this.teardownPreview('studio.preview/surface-disconnected');
    super.disconnectedCallback();
  }

  public override connectedCallback(): void {
    super.connectedCallback();
    this.siteDesign?.addEventListener('update', this.#siteUpdated);
    this.ownerDocument.addEventListener('keydown', this.#onDocumentKeydown, true);
    this.requestUpdate();
  }

  /**
   * Consumes preview channel messages a host forwards (for example from
   * `PreviewClient.onMessage`). Renderer reload and channel teardown are
   * announced through the single polite live region with their qualified
   * reason, via the message catalog. The handler never moves focus and never
   * touches the document or session: a preview restart is presentation-only.
   * Read-only sessions announce identically. All other message types are
   * ignored here.
   */
  public notifyPreviewMessage(message: PreviewMessage): void {
    if (message.type === 'studio.preview/reload') {
      this.#queuePreviewAnnouncement('studio.shell/announce-preview-reloaded', {
        reason: message.payload.reason,
      });
    } else if (message.type === 'studio.preview/teardown') {
      this.#queuePreviewAnnouncement('studio.shell/announce-preview-torn-down', {
        reason: message.payload.reason,
      });
    }
  }

  public redo(): BlueprintDocument | undefined {
    const session = this.#session;
    if (this.#isReadOnly() || session?.canRedo !== true) {
      return this.document;
    }
    this.#captureOutlineFocus();
    const next = session.redo();
    this.#assignInternalDocument(next);
    this.selectedNodeId = session.selection[0];
    this.#emitDocumentChange({ command: null, document: next, source: 'redo' });
    this.#syncDirty();
    this.#announce('studio.shell/announce-redid');
    return next;
  }

  public undo(): BlueprintDocument | undefined {
    const session = this.#session;
    if (this.#isReadOnly() || session?.canUndo !== true) {
      return this.document;
    }
    this.#captureOutlineFocus();
    const next = session.undo();
    this.#assignInternalDocument(next);
    this.selectedNodeId = session.selection[0];
    this.#emitDocumentChange({ command: null, document: next, source: 'undo' });
    this.#syncDirty();
    this.#announce('studio.shell/announce-undid');
    return next;
  }

  protected override willUpdate(changed: PropertyValues<this>): void {
    if (changed.has('siteDesign')) {
      changed.get('siteDesign')?.removeEventListener('update', this.#siteUpdated);
      if (this.isConnected) this.siteDesign?.addEventListener('update', this.#siteUpdated);
      this.siteView = undefined;
    }
    // A host can replace the card holding capture before pointerup reaches it.
    if (
      (this.#paletteDrag?.cancelled === false || this.#previewDrag?.map !== undefined) &&
      (changed.has('document') ||
        changed.has('configuration') ||
        changed.has('commandSession') ||
        changed.has('patterns'))
    ) {
      this.#cancelDrag();
    }
    if (changed.has('viewports') || changed.has('theme')) {
      this.#activeViewportId = undefined;
    }
    this.#alignPanelToPendingFocus();
    if (changed.has('inspectorMode') && this.inspectorMode !== undefined) {
      // Model and Content controls dock in the inspector, so choosing one of
      // those modes on a narrow screen brings that sheet forward; Blueprint
      // returns to the page. Wide layouts show every region regardless.
      this.activePane = this.inspectorMode === 'blueprint' ? 'canvas' : 'inspector';
    }
    // The pane is protected state, outside `keyof this` as Lit types it.
    const changedKeys: ReadonlyMap<PropertyKey, unknown> = changed;
    if (changedKeys.has('selectedNodeId')) {
      this.#stylePart = 'heading';
      if (this.#returnedNodeId !== this.selectedNodeId) this.#returnedNodeId = undefined;
      this.#inspectorSection = 'content';
    }
    if (this.panelView !== 'details' || this.#detailPath.at(-1)?.child !== this.selectedNodeId) {
      this.#detailPath = [];
    }
    if (this.#pendingFocusNodeId !== undefined || changed.has('inspectorMode')) {
      this.#sidebarHidden = false;
    }
    if (
      changedKeys.has('activePane') ||
      (changed.has('inspectorMode') && this.inspectorMode !== undefined)
    ) {
      // The Outline and Inspector sheets are the structure and details layers,
      // and the contextual tabs follow the same rule: docked Content and Model
      // panels live in the details layer, Blueprint returns to the structure.
      const previous = this.panelView;
      if (this.activePane === 'outline') {
        this.panelView = 'structure';
      } else if (this.activePane === 'inspector') {
        this.panelView = 'details';
      } else if (changed.has('inspectorMode') && this.inspectorMode === 'blueprint') {
        this.panelView = 'structure';
      }
      if (this.panelView !== previous) {
        this.#announcedLayer = undefined;
      }
    }
    if (
      this.panelView !== 'details' ||
      changed.has('inspectorMode') ||
      changedKeys.has('selectedNodeId')
    )
      this.siteView = undefined;
    if (changed.has('configuration')) {
      this.#rebuildRegistry();
    }
    if (changed.has('configuration') || changed.has('previewBinding')) {
      this.#synchronizePreviewSurface();
    }
    if (changed.has('document') || changed.has('configuration') || changed.has('commandSession')) {
      if (this.#internalDocumentUpdate) {
        this.#internalDocumentUpdate = false;
      } else {
        this.#rebuildSession();
      }
    }
    if (changed.has('document') || changed.has('configuration') || changed.has('contentModel')) {
      this.#revalidate();
    }
    // A destination chosen through a `+` is shown by the add layer, which the
    // structure view holds; it ends when that view leaves, and it ends when
    // its collection changes in any way (a move, an undo or redo, a removal,
    // a host update), so a stored position never reaches an insertion
    // anywhere other than the place the `+` named.
    const destination = this.pendingInsertDestination;
    if (
      destination !== undefined &&
      (this.panelView !== 'structure' ||
        !isDestinationCurrent(this.document?.roots ?? [], destination) ||
        (changed.has('document') && !this.#pendingInsertEntriesUnchanged(destination)))
    ) {
      this.#clearInsertDestination();
    }
    if (this.siteView && !this.#canEditSite()) this.siteView = undefined;
    if (this.#region && (!this.#canBuildRegion() || changed.has('siteDesign')))
      this.#region = undefined;
    if (!this.libraryOpen || this.panelView !== 'structure') this.#chooserExpanded = false;
  }

  protected override updated(changed: PropertyValues<this>): void {
    this.#synchronizeLocalCanvas(changed);
    this.#transitionPanel(changed);
    if (this.selectedNodeId !== this.#lastEmittedSelection) {
      this.#lastEmittedSelection = this.selectedNodeId;
      this.dispatchEvent(
        new CustomEvent<{ nodeId: NodeId | undefined }>('studio-selection-change', {
          bubbles: true,
          composed: true,
          detail: { nodeId: this.selectedNodeId },
        }),
      );
    }
    if (changed.has('authoringControlRegistry')) {
      this.#destroyAuthoringControls();
    }
    if (changed.has('resourceSearchService')) {
      this.#destroyResourceBindingControls();
    }
    for (const select of this.shadowRoot?.querySelectorAll<HTMLSelectElement>(
      'select[data-current-value]',
    ) ?? []) {
      const current = select.dataset.currentValue;
      if (current !== undefined && select.value !== current) {
        select.value = current;
      }
    }
    // The announcement rendered; a preview lifecycle announcement deferred
    // behind it now takes the slot on the next update, so both are spoken.
    this.#announcementPending = false;
    const deferred = this.#pendingPreviewAnnouncements.shift();
    if (deferred !== undefined && deferred !== this.announcement) {
      this.announcement = deferred;
      this.#announcementPending = true;
    }
    if (this.#pendingPaletteFocus) {
      this.#pendingPaletteFocus = false;
      this.shadowRoot?.querySelector<HTMLInputElement>('.command-palette input')?.focus();
    }
    if (this.libraryOpen && !this.#libraryWasOpen) {
      // A reopened disclosure starts at its heading and search field.
      const library = this.shadowRoot?.querySelector('aside.library');
      if (library !== null && library !== undefined) {
        library.scrollTop = 0;
      }
    }
    this.#libraryWasOpen = this.libraryOpen;
    // Entries are rendered in place, so a focused entry can be re-bound to
    // another node without a focus event; the page indicator follows the
    // node the focused entry now shows.
    const activeEntry = this.#shadowActiveElement();
    const focusedId =
      activeEntry instanceof HTMLElement && activeEntry.classList.contains('outline-entry')
        ? activeEntry.dataset.nodeId
        : undefined;
    if (focusedId !== this.focusedEntryNodeId) {
      this.focusedEntryNodeId = focusedId;
    }
    // A select's user-chosen value survives re-renders, so every update
    // re-aligns each size-role select with the assignment it renders.
    for (const select of this.shadowRoot?.querySelectorAll<HTMLSelectElement>(
      'select.layout-role-select',
    ) ?? []) {
      select.value = select.dataset.role ?? '';
    }
    if (
      changed.has('document') ||
      changed.has('configuration') ||
      changed.has('previewBinding') ||
      changed.has('previewEntry') ||
      changed.has('contentModel') ||
      changed.has('theme') ||
      changed.has('viewports')
    ) {
      this.#schedulePreview();
    }
    this.#authoringControlsReady = this.#authoringControlsReady
      .catch(() => undefined)
      .then(async () => {
        await this.#synchronizeAuthoringControls();
        this.#synchronizeResourceBindingControls();
      });
    const nodeId = this.#pendingFocusNodeId;
    if (nodeId === undefined) {
      return;
    }
    this.#pendingFocusNodeId = undefined;
    // The Outline is hidden while the Canvas sheet is active. Target the
    // visible stage, its structural equivalent or the active sheet switch.
    if (this.activePane === 'canvas' && this.#sheetsActive()) {
      const target =
        this.shadowRoot?.querySelector<HTMLElement>('.preview-stage') ??
        this.shadowRoot?.querySelector<HTMLElement>('.canvas-chip[aria-pressed="true"]') ??
        this.shadowRoot?.querySelector<HTMLElement>('.pane-switcher button[aria-pressed="true"]');
      target?.focus();
      return;
    }
    this.#focusOutlineEntry(nodeId);
  }

  protected override render(): TemplateResult {
    this.#addZoneCache = undefined;
    const session = this.#session;
    const readOnly = this.#isReadOnly();
    const roots = this.document?.roots ?? [];
    const selected =
      this.document === undefined || this.selectedNodeId === undefined
        ? undefined
        : findOutlineLocation(this.document.roots, this.selectedNodeId)?.node;
    const diagnostics = [...this.#diagnostics, ...this.#authoringDiagnostics.values()].sort(
      (left, right) => SEVERITY_RANK[left.severity] - SEVERITY_RANK[right.severity],
    );
    const definitions = this.#activeDefinitions();
    const patterns = this.#activePatterns();
    const visiblePatterns =
      this.libraryFilter === 'patterns' || this.libraryFilter === 'all'
        ? patterns.filter((entry) => this.#matchesLibrary(referenceText(entry.label)))
        : [];
    const picker = this.#tracksEnabled() ? this.#columnsCatalog() : undefined;
    const listed = definitions.filter((entry) => {
      if (this.libraryFilter === 'patterns') return false;
      if (this.libraryFilter === 'layout' && entry.slots.length === 0) return false;
      if (this.libraryFilter === 'media' && !mediaTypes.includes(entry.type)) return false;
      const keywords = libraryKeywords.get(entry.type);
      return (
        (entry === picker?.columns &&
          this.#matchesLibrary(this.#text('studio.shell/layout-add'))) ||
        this.#matchesLibrary(referenceText(entry.label)) ||
        (keywords !== undefined && this.#matchesLibrary(this.#text(keywords)))
      );
    });
    if (this.#builderControls()) {
      const priority = (type: string): number => {
        const rank = frequentTypes.indexOf(type);
        return rank < 0 ? frequentTypes.length : rank;
      };
      listed.sort((a, b) => priority(a.type) - priority(b.type));
    }
    const columnsCards =
      this.libraryFilter === 'all' || this.libraryFilter === 'layout'
        ? this.#renderColumnsCards()
        : nothing;
    const expanded = this.#chooserExpanded && this.libraryOpen && this.panelView === 'structure';
    const count =
      listed.length + visiblePatterns.length + (columnsCards === nothing ? 0 : columnsCards.length);
    const group = (entry: BlockDefinition): StudioMessageKey => {
      if (this.libraryFilter === 'all' && frequentTypes.includes(entry.type))
        return 'studio.shell/chooser-common';
      if (mediaTypes.includes(entry.type)) return 'studio.shell/library-media';
      if (entry.slots.length === 0) return 'studio.shell/chooser-basic';
      return Object.values<string>(CORE_LAYOUT_BLOCK_TYPES).includes(entry.type)
        ? 'studio.shell/library-layout'
        : 'studio.shell/chooser-groups';
    };
    // Keep card identity and keyboard order stable across docking and expanding.
    const order = [
      'studio.shell/chooser-common',
      'studio.shell/chooser-basic',
      'studio.shell/library-media',
      'studio.shell/library-layout',
      'studio.shell/chooser-groups',
    ];
    listed.sort((left, right) => order.indexOf(group(left)) - order.indexOf(group(right)));
    const noMatches =
      listed.length === 0 &&
      visiblePatterns.length === 0 &&
      (columnsCards === nothing || columnsCards.length === 0);

    return html`
      <div
        class="workspace"
        ?hidden=${!!this.#region}
        data-pane=${this.activePane}
        data-chooser=${expanded ? 'expanded' : 'docked'}
        data-carrying=${String(this.#paletteDrag?.active === true && !this.#paletteDrag.cancelled)}
        data-sidebar=${this.#sidebarHidden ? 'hidden' : 'shown'}
        data-contextual=${this.inspectorMode === undefined ? 'false' : 'true'}
        data-library=${this.libraryOpen ? 'open' : 'closed'}
        data-panel-view=${this.panelView}
        data-site-panel=${this.siteView ?? nothing}
        data-panel-scope=${this.panelScopeId ?? nothing}
        @pointerdown=${(event: PointerEvent): void => {
          if (event.pointerId === this.#cancelledPointerId) this.#cancelledPointerId = undefined;
        }}
        @keydown=${(event: KeyboardEvent): void => {
          this.#onWorkspaceKeydown(event);
        }}
      >
        <nav class="pane-switcher" aria-label=${this.#text('studio.shell/workspace-panels')}>
          ${(['canvas', 'library', 'outline', 'inspector'] as const).map(
            (pane) =>
              html` <button
                type="button"
                aria-pressed=${this.activePane === pane ? 'true' : 'false'}
                @click=${(): void => {
                  this.activePane = pane;
                }}
              >
                ${this.#text(PANE_LABELS[pane])}
              </button>`,
          )}
        </nav>
        ${this.#renderCommandPalette()} ${this.#renderCarryLabel()}
        ${expanded ? html`<div class="chooser-shade" @click=${(): void => this.#dockLibrary()}></div>` : nothing}
        <aside
          @focusout=${(event: FocusEvent): void => {
            if (
              this.#chooserExpanded &&
              event.relatedTarget instanceof Node &&
              event.currentTarget instanceof HTMLElement &&
              !event.currentTarget.contains(event.relatedTarget)
            ) {
              this.#chooserExpanded = false;
              this.#returnToOutline = false;
              this.requestUpdate();
            }
          }}
          class="panel library"
          id="library"
          aria-label=${this.#text('studio.shell/palette-label')}
          @pointermove=${(event: PointerEvent): void => {
            this.#onPaletteBlockPointerMove(event);
          }}
          @pointerup=${(event: PointerEvent): void => {
            this.#onPaletteBlockPointerUp(event);
          }}
          @pointercancel=${(event: PointerEvent): void => {
            this.#onPaletteBlockPointerCancel(event);
          }}
        >
          <div class="library-tools">
            <div class="library-heading">
              <h2>${this.#text('studio.shell/palette-heading')}</h2>
              ${expanded ? html`<span class="chooser-count">${this.#text('studio.shell/chooser-count', { count: String(count) })}</span>` : nothing}
              <button
                type="button"
                class="chooser-toggle"
                @click=${(): void => {
                  if (expanded) this.#dockLibrary();
                  else this.#expandLibrary();
                }}
              >
                ${builderIcon(expanded ? 'collapse' : 'expand')}
                ${this.#text(expanded ? 'studio.shell/chooser-dock' : 'studio.shell/chooser-expand')}
              </button>
              <button
                type="button"
                class="chooser-close"
                title=${this.#text('studio.shell/chooser-close')}
                aria-label=${this.#text('studio.shell/chooser-close')}
                @click=${(): void => this.#toggleLibrary()}
              >
                ${builderIcon('close')}
              </button>
            </div>
            <label class="library-search">
              ${builderIcon('search')}
              <span class="assistive">${this.#text('studio.shell/library-search')}</span>
              <input
                type="search"
                placeholder=${this.#text('studio.shell/library-search')}
                aria-describedby=${this.pendingInsertDestination === undefined ? nothing : 'library-destination'}
                .value=${this.libraryQuery}
                @input=${(event: Event): void => {
                  if (event.currentTarget instanceof HTMLInputElement)
                    this.libraryQuery = event.currentTarget.value;
                }}
              />
            </label>
            <div
              class="library-filters"
              role="group"
              aria-label=${this.#text('studio.shell/library-filter')}
            >
              ${(Object.keys(libraryFilters) as LibraryFilter[]).map((filter) =>
                filter === 'patterns' && patterns.length === 0
                  ? nothing
                  : html`<button
                      type="button"
                      aria-pressed=${this.libraryFilter === filter ? 'true' : 'false'}
                      @click=${(): void => {
                        this.#filterLibrary(filter);
                      }}
                    >
                      ${this.#text(libraryFilters[filter])}
                    </button>`,
              )}
            </div>
            ${this.#renderLibraryDestination()}
          </div>
          ${
            noMatches
              ? html`<p class="hint" role="status">
                    ${this.#text('studio.shell/library-no-results')}
                  </p>
                  <button
                    class="library-reset"
                    type="button"
                    @click=${(): void => {
                      this.libraryQuery = '';
                      this.#filterLibrary('all');
                      this.shadowRoot
                        ?.querySelector<HTMLInputElement>('.library-search input')
                        ?.focus();
                    }}
                  >
                    ${this.#text('studio.shell/library-reset')}
                  </button>`
              : this.#isReadOnly()
                ? nothing
                : html`<p class="hint library-guide">
                    <span class="library-drag" ?hidden=${this.canvasGeometry === undefined}
                      >${this.#text('studio.shell/library-hint')}</span
                    >
                    <span
                      class="library-tap"
                      data-measured=${String(this.canvasGeometry !== undefined)}
                      >${this.#text('studio.shell/library-hint-small')}</span
                    >
                  </p>`
          }
          <ul class="palette">
            ${listed.map(
              (definition, index) => html`
                ${
                  expanded &&
                  (index === 0 || group(listed[index - 1] ?? definition) !== group(definition))
                    ? html`<li class="chooser-group"><h3>${this.#text(group(definition))}</h3></li>`
                    : nothing
                }
                <li>
                  <button
                    type="button"
                    class="palette-block"
                    data-block-type=${definition.type}
                    ?disabled=${!this.#canInsertDefinition(definition)}
                    @click=${(): void => this.#requestInsert(definition)}
                    @pointerdown=${(event: PointerEvent): void => {
                      this.#onPaletteBlockPointerDown(event, definition);
                    }}
                  >
                    ${expanded ? builderIcon(definition.type, 'block-symbol') : renderBlockPreview(definition.type)}
                    ${definition === picker?.columns ? this.#text('studio.shell/layout-add') : referenceText(definition.label)}
                  </button>
                </li>
                ${definition.type === CORE_LAYOUT_BLOCK_TYPES.columns ? columnsCards : nothing}
              `,
            )}
            ${listed.some((entry) => entry.type === CORE_LAYOUT_BLOCK_TYPES.columns) ? nothing : columnsCards}
          </ul>
          ${
            visiblePatterns.length === 0
              ? nothing
              : html`
                  <h2 class="pattern-heading">${this.#text('studio.shell/patterns-heading')}</h2>
                  <ul class="palette pattern-palette">
                    ${visiblePatterns.map(
                      (pattern) => html`
                        <li>
                          <button
                            type="button"
                            class="pattern-apply"
                            data-pattern-id=${pattern.id}
                            ?disabled=${this.#patternDestination(pattern) === undefined}
                            @click=${(): void => {
                              if (!this.#consumePaletteClick()) this.#applyPattern(pattern);
                            }}
                            @pointerdown=${(event: PointerEvent): void => {
                              const first = pattern.roots[0];
                              if (first !== undefined) {
                                this.#onPaletteBlockPointerDown(
                                  event,
                                  this.#findDefinition(first),
                                  {
                                    kind: 'pattern',
                                    pattern,
                                  },
                                );
                              }
                            }}
                          >
                            ${renderPatternPreview(pattern.id)}${referenceText(pattern.label)}
                          </button>
                        </li>
                      `,
                    )}
                  </ul>
                `
          }
        </aside>

        <aside
          class="panel outline"
          aria-label=${this.#text('studio.shell/outline-heading')}
          tabindex="0"
        >
          ${this.#siteLaunch()} ${this.#renderPanelHeader('structure')}
          ${this.#renderOutline(roots)}
          <div class="outline-tools">
            <details class="outline-keys">
              <summary>${this.#text('studio.shell/outline-keys')}</summary>
              <p class="hint">${this.#text('studio.shell/outline-hint')}</p>
            </details>
            ${this.#canEditSite() ? nothing : this.#pageOptions()}
          </div>
        </aside>

        <aside
          class="panel inspector"
          aria-label=${this.#text('studio.shell/inspector-heading')}
          tabindex="-1"
        >
          ${this.siteView ? this.#sitePanel() : this.#renderPanelHeader('details')}
          ${this.siteView ? nothing : this.#renderBreadcrumb()}
          <slot class="inspector-slot" name="contextual-inspector"></slot>
          <div
            class="inspector-default"
            ?hidden=${this.siteView !== undefined || (this.inspectorMode !== undefined && this.inspectorMode !== 'blueprint')}
          >
            ${
              selected === undefined
                ? html`<p>${this.#text('studio.shell/inspector-empty')}</p>`
                : this.#renderInspector(selected)
            }
          </div>
        </aside>

        <main
          class="canvas"
          tabindex="-1"
          aria-label=${this.#text('studio.shell/canvas-label')}
          data-empty=${roots.length === 0 ? 'true' : 'false'}
          data-viewport=${this.activeViewport?.id ?? nothing}
          @pointermove=${(event: PointerEvent): void => {
            this.#onCanvasPointerMove(event);
          }}
          @pointerup=${(event: PointerEvent): void => {
            this.#onCanvasPointerUp(event);
          }}
          @pointercancel=${(event: PointerEvent): void => {
            this.#onCanvasPointerCancel(event);
          }}
        >
          <div class="canvas-toolbar">
            <button
              class="sidebar-toggle"
              type="button"
              aria-expanded=${String(!this.#sidebarHidden)}
              aria-label=${this.#text(this.#sidebarHidden ? 'studio.shell/side-show' : 'studio.shell/side-hide')}
              title=${this.#text(this.#sidebarHidden ? 'studio.shell/side-show' : 'studio.shell/side-hide')}
              @click=${(): void => {
                this.#sidebarHidden = !this.#sidebarHidden;
                this.requestUpdate();
              }}
            >
              ${builderIcon(this.#sidebarHidden ? 'expand' : 'collapse')}
            </button>
            ${this.#renderViewportSwitcher()}
            <button
              type="button"
              class="command-palette-toggle"
              aria-expanded=${this.paletteOpen === true ? 'true' : 'false'}
              @click=${(event: Event): void => {
                this.#togglePalette(event);
              }}
            >
              ${builderIcon('search')} ${this.#text('studio.shell/command-palette-toggle')}
            </button>
            <div
              class="toolbar"
              role="group"
              aria-label=${this.#text('studio.shell/history-label')}
            >
              <button
                type="button"
                title=${this.#text('studio.shell/undo')}
                ?disabled=${session?.canUndo !== true || readOnly}
                @click=${(): void => {
                  this.undo();
                }}
              >
                ${builderIcon('undo')}<span class="toolbar-label"
                  >${this.#text('studio.shell/undo')}</span
                >
              </button>
              <button
                type="button"
                title=${this.#text('studio.shell/redo')}
                ?disabled=${session?.canRedo !== true || readOnly}
                @click=${(): void => {
                  this.redo();
                }}
              >
                ${builderIcon('redo')}<span class="toolbar-label"
                  >${this.#text('studio.shell/redo')}</span
                >
              </button>
            </div>
            ${this.#renderCanvasEditToggle()}
          </div>
          ${roots.length === 0 && !this.#usesLocalCanvas() ? this.#renderEmptyPageZone() : nothing}
          ${this.#renderPreview()} ${this.#renderAddZoneList()} ${this.#renderDropIndicator()}
          ${
            roots.length === 0
              ? nothing
              : this.#usesLocalCanvas() ||
                  (this.#previewCapabilityAvailable() && this.previewBinding !== undefined)
                ? nothing
                : html`<ul class="tree structural-canvas-fallback">
                    ${roots.map((node) => this.#renderCanvasNode(node))}
                  </ul>`
          }
        </main>

        <section
          class="panel diagnostics"
          data-empty=${diagnostics.length === 0 ? 'true' : 'false'}
          aria-label=${this.#text('studio.shell/diagnostics-heading')}
        >
          <h2>${this.#text('studio.shell/diagnostics-heading')}</h2>
          ${
            diagnostics.length === 0
              ? html`<p class="diagnostics-empty">
                  ${this.#text('studio.shell/diagnostics-empty')}
                </p>`
              : html`<ul class="diagnostics-list">
                  ${diagnostics.map((entry) => this.#renderDiagnostic(entry))}
                </ul>`
          }
        </section>

        <footer class="statusbar" aria-label=${this.#text('studio.shell/status-label')}>
          ${
            session === undefined
              ? nothing
              : html`<span class="save-state" data-dirty=${session.dirty ? 'true' : 'false'}>
                  ${this.#text(
                    session.dirty
                      ? 'studio.shell/save-state-unsaved'
                      : 'studio.shell/save-state-saved',
                  )}
                </span>`
          }
          <p class="assistive" aria-live="polite">${this.announcement ?? ''}</p>
        </footer>
      </div>
      ${this.#renderRegion()}
      ${
        this.#columnPicker
          ? renderColumnPicker(
              this.#columnPicker,
              (key, parameters) => this.#text(key, parameters),
              () => {
                this.shadowRoot?.querySelector<HTMLDialogElement>('.layout-picker')?.close();
                this.#columnPicker = undefined;
                this.requestUpdate();
              },
            )
          : nothing
      }
    `;
  }

  #expandLibrary(): void {
    this.#chooserExpanded = !this.#sheetsActive();
    this.requestUpdate();
    void this.updateComplete.then(() => {
      if (this.#chooserExpanded)
        this.shadowRoot?.querySelector<HTMLElement>('.library-search input')?.focus();
    });
  }

  #dockLibrary(): void {
    this.#returnToOutline = false;
    this.#chooserExpanded = false;
    this.requestUpdate();
    void this.updateComplete.then(() => {
      this.shadowRoot?.querySelector<HTMLElement>('.library-search input')?.focus();
    });
  }

  #filterLibrary(filter: LibraryFilter): void {
    this.libraryFilter = filter;
    const library = this.shadowRoot?.querySelector('aside.library');
    if (library) library.scrollTop = 0;
  }

  #matchesLibrary(label: string): boolean {
    return label.toLocaleLowerCase().includes(this.libraryQuery.trim().toLocaleLowerCase());
  }

  #addOverride(node: BlueprintNode, viewport: ThemeViewport): void {
    const nameInput =
      this.shadowRoot?.querySelector<HTMLInputElement>('input.inspector-add-override-name') ?? null;
    const valueInput =
      this.shadowRoot?.querySelector<HTMLInputElement>('input.inspector-add-override-value') ??
      null;
    if (nameInput === null || valueInput === null) {
      return;
    }
    const property = nameInput.value.trim();
    if (property.length === 0) {
      this.#announce('studio.shell/announce-name-required');
      return;
    }
    const parsed = this.#parseJsonInput(valueInput.value, property);
    if (parsed === undefined) {
      return;
    }
    if (this.#setNodeProperty(node, property, parsed.value, viewport)) {
      nameInput.value = '';
      valueInput.value = '';
    }
  }

  #addProperty(node: BlueprintNode): void {
    const nameInput =
      this.shadowRoot?.querySelector<HTMLInputElement>('input.inspector-add-property-name') ?? null;
    const valueInput =
      this.shadowRoot?.querySelector<HTMLInputElement>('input.inspector-add-property-value') ??
      null;
    if (nameInput === null || valueInput === null) {
      return;
    }
    const property = nameInput.value.trim();
    if (property.length === 0) {
      this.#announce('studio.shell/announce-name-required');
      return;
    }
    const parsed = this.#parseJsonInput(valueInput.value, property);
    if (parsed === undefined) {
      return;
    }
    if (this.#setNodeProperty(node, property, parsed.value, undefined)) {
      nameInput.value = '';
      valueInput.value = '';
    }
  }

  #announce(key: StudioMessageKey, parameters?: Readonly<Record<string, string>>): void {
    this.announcement = messageText(key, this.messages, parameters);
    this.#announcementPending = true;
  }

  #assignInternalDocument(document: BlueprintDocument): void {
    this.#internalDocumentUpdate = true;
    this.document = document;
  }

  /**
   * The size role assigned in the targeted responsive context: the base
   * assignment without a viewport, the viewport override otherwise.
   */
  #assignedSizeRole(
    node: BlueprintNode,
    axis: SizeRoleAxis,
    viewport: ThemeViewport | undefined,
  ): string | undefined {
    return viewport === undefined
      ? node.sizeRoles?.[axis]
      : node.responsiveSizeRoles?.[axis]?.[viewport.id];
  }

  #axisText(axis: SizeRoleAxis): string {
    return this.#text(AXIS_MESSAGE_KEYS[axis]);
  }

  /**
   * Abandons an in-progress canvas drag without touching the document.
   * Returns whether a drag was actually pending, so keyboard handling can
   * consume the Escape key only when it cancelled something.
   */
  #cancelDrag(): boolean {
    const previewDrag = this.#previewDrag;
    if (previewDrag !== undefined) {
      this.#previewDrag = undefined;
      // Escape releases capture before pointerup. Do not let an empty-slot
      // disc under that abandoned drag interpret its release as a fresh add.
      this.#cancelledPointerId = previewDrag.pointerId;
      this.#releasePreviewDragCapture(previewDrag);
      if (previewDrag.active) {
        this.#announce('studio.shell/announce-drag-cancelled', { label: previewDrag.label });
      }
      this.requestUpdate();
      return true;
    }
    const paletteDrag = this.#paletteDrag;
    if (paletteDrag !== undefined && !paletteDrag.cancelled) {
      // The state survives until pointerup so the click that completes the
      // cancelled gesture is recognised and does not insert.
      this.#cancelledPointerId = paletteDrag.pointerId;
      paletteDrag.cancelled = true;
      delete paletteDrag.target;
      this.#releasePaletteDragCapture(paletteDrag);
      if (paletteDrag.active) {
        this.#announce('studio.shell/announce-drag-cancelled', { label: paletteDrag.label });
      }
      this.requestUpdate();
      return true;
    }
    const drag = this.#drag;
    if (drag === undefined) {
      return false;
    }
    this.#drag = undefined;
    this.#releaseDragCapture(drag);
    if (drag.active) {
      this.#announce('studio.shell/announce-drag-cancelled', { label: drag.label });
    }
    this.requestUpdate();
    return true;
  }

  #captureOutlineFocus(): void {
    const active = this.shadowRoot?.activeElement;
    if (
      active instanceof HTMLElement &&
      active.classList.contains('outline-entry') &&
      active.dataset.nodeId !== undefined
    ) {
      this.#pendingFocusNodeId = active.dataset.nodeId;
    }
  }

  #closePalette(restoreFocus: boolean): void {
    this.paletteOpen = false;
    this.paletteFilter = '';
    const invoker = this.#paletteInvoker;
    this.#paletteInvoker = undefined;
    if (restoreFocus && invoker?.isConnected === true) {
      invoker.focus();
    }
  }

  #commandEnvelope(document: BlueprintDocument, session: StudioSession): ShellCommandEnvelope {
    this.#commandSequence += 1;
    return {
      artifactId: document.id,
      baseStateVersion: session.stateVersion,
      contractVersion: document.contractVersion,
      id: `studio-shell-command-${this.#commandSequence}`,
      kind: 'command',
      sessionGeneration: this.#sessionGeneration,
    };
  }

  #currentInspectorNode(nodeId: NodeId): BlueprintNode | undefined {
    return this.document === undefined
      ? undefined
      : findOutlineLocation(this.document.roots, nodeId)?.node;
  }

  #deleteNode(node: BlueprintNode, preserveSelection = false): void {
    const session = this.#session;
    const document = this.document;
    if (
      session === undefined ||
      document === undefined ||
      !this.#canMutateNode(node, 'studio.command/remove-node')
    ) {
      return;
    }
    const location = findOutlineLocation(document.roots, node.id);
    if (location === undefined) {
      return;
    }
    const previousSiblingId =
      location.index > 0 ? location.collection[location.index - 1]?.id : undefined;
    const parentId = location.parentNodeId;
    const label = this.#nodeLabel(node);
    const destination: CommandDestination = { position: location.index };
    if (location.parentNodeId !== undefined && location.slot !== undefined) {
      destination.parentNodeId = location.parentNodeId;
      destination.slot = location.slot;
    }
    const removedNode = structuredClone(location.node);
    const command: RemoveNodeCommand = {
      ...this.#commandEnvelope(document, session),
      payload: { nodeId: node.id },
      type: 'studio.command/remove-node',
    };
    if (this.#runShellCommand(command)) {
      this.#removedNodes.push({ destination, label, node: removedNode });
      const maximumHistoryEntries = this.configuration?.session.limits.maxHistoryEntries ?? 100;
      if (this.#removedNodes.length > maximumHistoryEntries) {
        this.#removedNodes.splice(0, this.#removedNodes.length - maximumHistoryEntries);
      }
      const focusTarget = previousSiblingId ?? parentId ?? this.document?.roots[0]?.id;
      if (!preserveSelection && focusTarget !== undefined) {
        this.#selectNode(focusTarget);
        this.#pendingFocusNodeId = focusTarget;
      }
      this.#announce('studio.shell/announce-deleted', { label });
    }
  }

  #restoreLastNode(): void {
    const session = this.#session;
    const document = this.document;
    const record = this.#lastRestorableNode();
    const destination = record === undefined ? undefined : this.#restoreDestination(record);
    if (
      session === undefined ||
      document === undefined ||
      record === undefined ||
      destination === undefined ||
      !this.#permits('studio.command/restore-node')
    ) {
      return;
    }
    const command: RestoreNodeCommand = {
      ...this.#commandEnvelope(document, session),
      payload: {
        destination,
        node: structuredClone(record.node),
      },
      type: 'studio.command/restore-node',
    };
    if (this.#runShellCommand(command)) {
      this.#removedNodes.splice(this.#removedNodes.lastIndexOf(record), 1);
      this.#selectNode(record.node.id);
      this.#pendingFocusNodeId = record.node.id;
      this.#announce('studio.shell/announce-restored', { label: record.label });
    }
  }

  #lastRestorableNode(): RemovedNodeRecord | undefined {
    const document = this.document;
    if (document === undefined) {
      return undefined;
    }
    const ids = collectDocumentIds(document.roots);
    for (let index = this.#removedNodes.length - 1; index >= 0; index -= 1) {
      const record = this.#removedNodes[index];
      if (
        record === undefined ||
        [...collectDocumentIds([record.node])].some((id) => ids.has(id))
      ) {
        continue;
      }
      if (this.#restoreDestination(record) === undefined) {
        continue;
      }
      return record;
    }
    return undefined;
  }

  #restoreDestination(record: RemovedNodeRecord): CommandDestination | undefined {
    const document = this.document;
    if (document === undefined) {
      return undefined;
    }
    const parentId = record.destination.parentNodeId;
    if (parentId === undefined) {
      if (this.#session?.mode === 'hybrid') {
        return undefined;
      }
      return { position: Math.min(record.destination.position, document.roots.length) };
    }
    const slotName = record.destination.slot;
    const parent = findOutlineLocation(document.roots, parentId)?.node;
    const declared = this.#findDefinition(parent ?? record.node)?.slots.find(
      (slot) => slot.id === slotName,
    );
    if (
      parent === undefined ||
      slotName === undefined ||
      declared?.accepts.types.includes(record.node.type) !== true
    ) {
      return undefined;
    }
    const children = parent.slots[slotName] ?? [];
    if (children.length >= declared.maximum) {
      return undefined;
    }
    if (this.#session?.mode === 'hybrid') {
      const allowed =
        parent.authoring.slots?.[slotName]?.allowedBlocks ?? parent.authoring.allowedBlocks;
      if (
        !this.#isComposableSlot(parent, slotName) ||
        allowed?.includes(record.node.type) === false
      ) {
        return undefined;
      }
    }
    return {
      parentNodeId: parentId,
      position: Math.min(record.destination.position, children.length),
      slot: slotName,
    };
  }

  #duplicateNode(node: BlueprintNode): void {
    const session = this.#session;
    const document = this.document;
    if (
      session === undefined ||
      document === undefined ||
      !this.#canMutateNode(node, 'studio.command/duplicate-node')
    ) {
      return;
    }
    const idMap = allocateDuplicateIdMap(document.roots, node);
    const copyId = idMap[node.id];
    if (copyId === undefined) {
      return;
    }
    const command: DuplicateNodeCommand = {
      ...this.#commandEnvelope(document, session),
      payload: { idMap, nodeId: node.id },
      type: 'studio.command/duplicate-node',
    };
    if (this.#runShellCommand(command)) {
      this.#selectNode(copyId);
      this.#pendingFocusNodeId = copyId;
      this.#announce('studio.shell/announce-duplicated', { label: this.#nodeLabel(node) });
    }
  }

  #emitDocumentChange(detail: StudioDocumentChangeDetail): void {
    this.dispatchEvent(
      new CustomEvent<StudioDocumentChangeDetail>('studio-document-change', {
        bubbles: true,
        composed: true,
        detail,
      }),
    );
  }

  #filteredPaletteEntries(): CommandPaletteEntry[] {
    const filter = (this.paletteFilter ?? '').trim().toLowerCase();
    const entries = this.#paletteEntries();
    if (filter.length === 0) {
      return entries;
    }
    return entries.filter((entry) => entry.label.toLowerCase().includes(filter));
  }

  #activeDefinitions(): readonly BlockDefinition[] {
    return this.configuration?.blockDefinitions ?? this.#defaultDefinitions;
  }

  #activePatterns(): readonly PatternDocument[] {
    return (
      this.patterns ??
      (this.configuration?.blockDefinitions === undefined ? this.#defaultPatterns : [])
    );
  }

  #findDefinition(node: BlueprintNode): BlockDefinition | undefined {
    return this.#activeDefinitions().find(
      (candidate) => candidate.type === node.type && candidate.version === node.version,
    );
  }

  #returnRow: { nodeId: NodeId; offset: number } | undefined;

  #focusOutlineEntry(nodeId: NodeId): void {
    const origin = this.#returnRow;
    this.#returnRow = undefined;
    const entries = this.shadowRoot?.querySelectorAll<HTMLButtonElement>('button.outline-entry');
    if (entries === undefined) {
      return;
    }
    for (const entry of entries) {
      if (entry.dataset.nodeId === nodeId) {
        const outline = entry.closest('aside.outline');
        if (
          origin?.nodeId === nodeId &&
          outline &&
          origin.offset > 0 &&
          origin.offset + entry.offsetHeight <= outline.clientHeight
        ) {
          entry.focus({ preventScroll: true });
          outline.scrollTop +=
            entry.getBoundingClientRect().top - outline.getBoundingClientRect().top - origin.offset;
        } else {
          entry.focus();
          entry.scrollIntoView?.({ block: 'nearest' });
        }
        return;
      }
    }
  }

  /**
   * Inserts a fresh node for a palette block definition: at the destination a
   * `+` control chose when one is pending, otherwise into the selected node's
   * first declared slot when its definition declares slots, otherwise at the
   * end of the document roots — the same placement an outline insert
   * resolves to.
   */
  #insertDefinition(definition: BlockDefinition, explicit?: CommandDestination): void {
    const session = this.#session;
    const document = this.document;
    const destination = explicit ?? this.#resolveInsertDestination(definition);
    if (session === undefined || document === undefined || destination === undefined) {
      return;
    }
    const base = definition.type.slice(definition.type.indexOf('/') + 1);
    const nodeId = this.#allocateNodeId(base, collectDocumentIds(document.roots));
    const node: BlueprintNode = {
      authoring: {
        mode:
          isCoreProductionBlockType(definition.type) && definition.slots.length > 0
            ? 'structural'
            : 'content',
      },
      bindings: {},
      id: nodeId,
      properties: isCoreProductionBlockType(definition.type)
        ? coreProductionInitialProperties(definition.type)
        : {},
      slots: Object.fromEntries(definition.slots.map((slot) => [slot.id, []])),
      type: definition.type,
      version: definition.version,
    };
    const command: InsertNodeCommand = {
      ...this.#commandEnvelope(document, session),
      payload: { destination, node },
      type: 'studio.command/insert-node',
    };
    if (this.#runShellCommand(command)) {
      this.#completeInsert(nodeId, referenceText(definition.label));
    }
  }

  /** After a shell-run insertion: select and focus the new block, announce it once and end the destination. */
  #completeInsert(nodeId: NodeId, label: string): void {
    if (this.#returnToOutline && this.#chooserExpanded) this.libraryOpen = false;
    this.#selectNode(nodeId);
    this.activePane = 'canvas';
    this.#pendingFocusNodeId = nodeId;
    this.#announce('studio.shell/announce-inserted', { label });
    this.#clearInsertDestination();
  }

  #isReadOnly(): boolean {
    return (
      this.configuration?.session.sessionState === 'read-only' ||
      this.#session?.sessionState === 'read-only'
    );
  }

  #canInsertDefinition(definition: BlockDefinition): boolean {
    return this.#resolveInsertDestination(definition) !== undefined;
  }

  #canMutateNode(
    node: BlueprintNode,
    type:
      | 'studio.command/duplicate-node'
      | 'studio.command/remove-node'
      | 'studio.command/reorder-children',
  ): boolean {
    if (!this.#permits(type)) {
      return false;
    }
    const session = this.#session;
    if (session?.mode !== 'hybrid') {
      return true;
    }
    const document = this.document;
    if (document === undefined) {
      return false;
    }
    const location = findOutlineLocation(document.roots, node.id);
    if (
      location?.parentNodeId === undefined ||
      location.slot === undefined ||
      this.#subtreeContainsLockedNode(node)
    ) {
      return false;
    }
    const parent = findOutlineLocation(document.roots, location.parentNodeId)?.node;
    if (parent === undefined || !this.#isComposableSlot(parent, location.slot)) {
      return false;
    }
    const allowed =
      parent.authoring.slots?.[location.slot]?.allowedBlocks ?? parent.authoring.allowedBlocks;
    return type !== 'studio.command/duplicate-node' || allowed?.includes(node.type) !== false;
  }

  #insertionDestination(definition: BlockDefinition): CommandDestination | undefined {
    if (!this.#permits('studio.command/insert-node')) {
      return undefined;
    }
    const document = this.document;
    if (document === undefined) {
      return undefined;
    }
    const selected =
      this.selectedNodeId === undefined
        ? undefined
        : findOutlineLocation(document.roots, this.selectedNodeId)?.node;
    const selectedDefinition = selected === undefined ? undefined : this.#findDefinition(selected);
    if (selected === undefined || selectedDefinition === undefined) {
      return this.#session?.mode === 'hybrid' ? undefined : { position: document.roots.length };
    }
    for (const slot of selectedDefinition.slots) {
      if (!slot.accepts.types.includes(definition.type)) {
        continue;
      }
      if (this.#session?.mode === 'hybrid') {
        if (!this.#isComposableSlot(selected, slot.id)) {
          continue;
        }
        const allowed =
          selected.authoring.slots?.[slot.id]?.allowedBlocks ?? selected.authoring.allowedBlocks;
        if (allowed?.includes(definition.type) === false) {
          continue;
        }
      }
      return {
        parentNodeId: selected.id,
        position: selected.slots[slot.id]?.length ?? 0,
        slot: slot.id,
      };
    }
    return this.#session?.mode === 'hybrid' ? undefined : { position: document.roots.length };
  }

  /**
   * Whether a fresh node of this definition may be inserted at exactly this
   * destination. It applies the one rule `#insertCollections` lists the valid
   * collections by (permit, hybrid roots exclusion, accepted types,
   * composability, allowed blocks, slot maximum), so geometry, the `+`
   * controls, the cards and the command palette can never disagree.
   */
  #canInsertAt(definition: BlockDefinition, destination: CommandDestination): boolean {
    const roots = this.document?.roots;
    const target = this.#slotTarget(destination);
    return (
      roots !== undefined &&
      this.#permits('studio.command/insert-node') &&
      isDestinationCurrent(roots, destination) &&
      (destination.parentNodeId === undefined
        ? this.#session?.mode !== 'hybrid'
        : target !== undefined && this.#slotAdmits(target.parent, target.slot, definition))
    );
  }

  /** The parent node and its declared slot that a slot destination names, when both exist. */
  #slotTarget(
    destination: CommandDestination,
  ): { parent: BlueprintNode; slot: BlockDefinition['slots'][number] } | undefined {
    const { parentNodeId } = destination;
    const parent =
      parentNodeId === undefined
        ? undefined
        : findOutlineLocation(this.document?.roots ?? [], parentNodeId)?.node;
    const slot =
      parent === undefined
        ? undefined
        : this.#findDefinition(parent)?.slots.find(
            (candidate) => candidate.id === destination.slot,
          );
    return parent === undefined || slot === undefined ? undefined : { parent, slot };
  }

  /** The per-slot half of the insertion rule shared by `#insertCollections` and `#canInsertAt`. */
  #slotAdmits(
    parent: BlueprintNode,
    slot: BlockDefinition['slots'][number],
    definition: BlockDefinition,
  ): boolean {
    if (!slot.accepts.types.includes(definition.type)) {
      return false;
    }
    if (this.#session?.mode === 'hybrid') {
      if (!this.#isComposableSlot(parent, slot.id)) {
        return false;
      }
      const allowed =
        parent.authoring.slots?.[slot.id]?.allowedBlocks ?? parent.authoring.allowedBlocks;
      if (allowed?.includes(definition.type) === false) {
        return false;
      }
    }
    const entries = parent.slots[slot.id] ?? [];
    return typeof slot.maximum !== 'number' || entries.length < slot.maximum;
  }

  /**
   * The destination a card, a command-palette insert or the insertion
   * request uses for this definition: the pending `+` destination when it
   * admits the definition, nothing when it refuses it (the card is disabled,
   * never silently redirected while the add layer names the destination),
   * otherwise the selection-derived default.
   */
  #resolveInsertDestination(definition: BlockDefinition): CommandDestination | undefined {
    const pending = this.pendingInsertDestination;
    if (pending === undefined) {
      return this.#insertionDestination(definition);
    }
    return this.#canInsertAt(definition, pending) ? pending : undefined;
  }

  /**
   * The destination if at least one active definition may be inserted there.
   * The contextual Content and Model views offer no `+`: the add layer
   * belongs to the structure view, which they never show.
   */
  #offeredDestination(destination: CommandDestination | undefined): CommandDestination | undefined {
    return destination !== undefined &&
      this.inspectorMode !== 'content' &&
      this.inspectorMode !== 'model' &&
      this.#activeDefinitions().some((definition) => this.#canInsertAt(definition, destination))
      ? destination
      : undefined;
  }

  /** `Add to page`: the end of the document roots, when anything may go there. */
  #pageDestination(): CommandDestination | undefined {
    const roots = this.document?.roots;
    return roots === undefined ? undefined : this.#offeredDestination(pageEndDestination(roots));
  }

  /** `Add block into {slot}`: the end of a node's slot, when anything may go there. */
  #slotDestination(node: BlueprintNode, slot: string): CommandDestination | undefined {
    return this.#offeredDestination(slotEndDestination(node, slot));
  }

  /**
   * Every empty container slot on the page that may receive at least one
   * active definition, in depth-first document order; computed once per
   * render for the button list and the bands.
   */
  #addZones(): AddZone[] {
    this.#addZoneCache ??= emptySlots(this.document?.roots ?? [], (node) =>
      this.#findDefinition(node),
    ).flatMap(({ node, slot }) => {
      const destination = this.#slotDestination(node, slot);
      return destination === undefined ? [] : [{ destination, node, slot }];
    });
    return this.#addZoneCache;
  }

  /** Allocates `${base}-${n}` outside `taken` and records it there. */
  #allocateNodeId(base: string, taken: Set<NodeId>): NodeId {
    let counter = 1;
    let nodeId = `${base}-${counter}`;
    while (taken.has(nodeId)) {
      counter += 1;
      nodeId = `${base}-${counter}`;
    }
    taken.add(nodeId);
    return nodeId;
  }

  #clearInsertDestination(): void {
    this.#returnToOutline = false;
    if (this.#chooserExpanded) {
      this.#chooserExpanded = false;
      this.requestUpdate();
    }
    this.pendingInsertDestination = undefined;
  }

  /** Whether the pending destination's collection still lists exactly the entries it did when chosen. */
  #pendingInsertEntriesUnchanged(destination: CommandDestination): boolean {
    const recorded = this.#pendingInsertEntries;
    const current = destinationEntries(this.document?.roots ?? [], destination);
    return (
      recorded !== undefined &&
      current?.length === recorded.length &&
      current.every((id, index) => id === recorded[index])
    );
  }

  /**
   * The text the add layer names a destination by: the collection's move
   * label ("Section (section-1): Content slot" or "document roots") and the
   * one-based position among the collection's entries plus the new one.
   */
  #destinationText(destination: CommandDestination): string | undefined {
    const roots = this.document?.roots;
    if (roots === undefined) {
      return undefined;
    }
    let collection: string;
    let length: number;
    if (destination.parentNodeId === undefined || destination.slot === undefined) {
      collection = this.#text('studio.shell/chooser-page');
      length = roots.length;
    } else {
      const parent = findOutlineLocation(roots, destination.parentNodeId)?.node;
      if (parent === undefined) {
        return undefined;
      }
      collection = this.#text('studio.shell/move-slot-collection', {
        parent: `${this.#nodeLabel(parent)} (${parent.id})`,
        slot: this.#slotName(parent, destination.slot),
      });
      length = parent.slots[destination.slot]?.length ?? 0;
    }
    return this.#text('studio.shell/move-destination-option', {
      collection,
      count: String(length + 1),
      position: String(destination.position + 1),
    });
  }

  /** The declared slot label ("Content"), or the raw slot name when undeclared. */
  #slotName(node: BlueprintNode, slot: string): string {
    const declared = this.#findDefinition(node)?.slots.find((candidate) => candidate.id === slot);
    return declared === undefined ? slot : referenceText(declared.label);
  }

  #isComposableSlot(parent: BlueprintNode, slot: string): boolean {
    return (
      parent.authoring.mode === 'structural' || parent.authoring.slots?.[slot]?.composable === true
    );
  }

  #subtreeContainsLockedNode(node: BlueprintNode): boolean {
    const stack = [node];
    while (stack.length > 0) {
      const current = stack.pop();
      if (current === undefined) {
        break;
      }
      if (current.authoring.mode === 'locked') {
        return true;
      }
      for (const children of Object.values(current.slots)) {
        stack.push(...children);
      }
    }
    return false;
  }

  #moveNode(node: BlueprintNode, direction: -1 | 1): void {
    const session = this.#session;
    const document = this.document;
    if (
      session === undefined ||
      document === undefined ||
      !this.#canMutateNode(node, 'studio.command/reorder-children')
    ) {
      return;
    }
    const location = findOutlineLocation(document.roots, node.id);
    if (location === undefined) {
      return;
    }
    const targetIndex = location.index + direction;
    if (targetIndex < 0 || targetIndex >= location.collection.length) {
      return;
    }
    const order = location.collection.map((sibling) => sibling.id);
    const [movedId] = order.splice(location.index, 1);
    if (movedId === undefined) {
      return;
    }
    order.splice(targetIndex, 0, movedId);
    const payload: ReorderChildrenPayload = { order };
    if (location.parentNodeId !== undefined && location.slot !== undefined) {
      payload.parentNodeId = location.parentNodeId;
      payload.slot = location.slot;
    }
    const command: ReorderChildrenCommand = {
      ...this.#commandEnvelope(document, session),
      payload,
      type: 'studio.command/reorder-children',
    };
    if (this.#runShellCommand(command)) {
      this.#pendingFocusNodeId = node.id;
      this.#announce(
        direction === -1 ? 'studio.shell/announce-moved-up' : 'studio.shell/announce-moved-down',
        { label: this.#nodeLabel(node) },
      );
    }
  }

  #moveDestinations(node: BlueprintNode): MoveDestinationOption[] {
    const document = this.document;
    const source =
      document === undefined ? undefined : findOutlineLocation(document.roots, node.id);
    if (
      document === undefined ||
      source === undefined ||
      !this.#permits('studio.command/move-node')
    ) {
      return [];
    }
    const destinations: MoveDestinationOption[] = [];
    for (const target of this.#moveCollections(node)) {
      const sameCollection =
        source.parentNodeId === target.parentNodeId && source.slot === target.slot;
      const collection = target.collection.filter((candidate) => candidate.id !== node.id);
      for (let position = 0; position <= collection.length; position += 1) {
        if (sameCollection && position === source.index) {
          continue;
        }
        const destination: CommandDestination = { position };
        if (target.parentNodeId !== undefined && target.slot !== undefined) {
          destination.parentNodeId = target.parentNodeId;
          destination.slot = target.slot;
        }
        if (!this.#canMoveNodeTo(node, destination)) {
          continue;
        }
        const option: MoveDestinationOption = {
          destination,
          id: `${target.parentNodeId ?? 'document'}--${target.slot ?? 'roots'}--${position}`,
          label: this.#text('studio.shell/move-destination-option', {
            collection: target.label,
            count: String(collection.length + 1),
            position: String(position + 1),
          }),
        };
        if (sameCollection) {
          const order = collection.map((candidate) => candidate.id);
          order.splice(position, 0, node.id);
          option.order = order;
        }
        destinations.push(option);
      }
    }
    return destinations;
  }

  #moveCollections(node: BlueprintNode): MoveCollection[] {
    const document = this.document;
    if (document === undefined) {
      return [];
    }
    const collections: MoveCollection[] = [
      {
        collection: document.roots,
        label: this.#text('studio.shell/document-roots'),
        specificity: 0,
      },
    ];
    const stack = document.roots.map((node) => ({ node, specificity: 1 }));
    while (stack.length > 0) {
      const current = stack.shift();
      if (current === undefined) {
        break;
      }
      const { node: parent, specificity } = current;
      const definition = this.#findDefinition(parent);
      for (const children of Object.values(parent.slots)) {
        stack.push(...children.map((node) => ({ node, specificity: specificity + 1 })));
      }
      for (const slot of definition?.slots ?? []) {
        if (!slot.accepts.types.includes(node.type)) {
          continue;
        }
        collections.push({
          collection: parent.slots[slot.id] ?? [],
          label: this.#text('studio.shell/move-slot-collection', {
            parent: `${this.#nodeLabel(parent)} (${parent.id})`,
            slot: referenceText(slot.label),
          }),
          parentNodeId: parent.id,
          slot: slot.id,
          specificity,
        });
      }
    }
    return collections;
  }

  #canMoveNodeTo(node: BlueprintNode, destination: CommandDestination): boolean {
    const document = this.document;
    const source =
      document === undefined ? undefined : findOutlineLocation(document.roots, node.id);
    if (
      document === undefined ||
      source === undefined ||
      !this.#permits('studio.command/move-node')
    ) {
      return false;
    }
    const parentId = destination.parentNodeId;
    if (
      parentId === node.id ||
      (parentId !== undefined && findAncestry([node], parentId).length > 0)
    ) {
      return false;
    }
    const sameCollection =
      source.parentNodeId === destination.parentNodeId && source.slot === destination.slot;
    if (!sameCollection && source.parentNodeId !== undefined && source.slot !== undefined) {
      const sourceParent = findOutlineLocation(document.roots, source.parentNodeId)?.node;
      const sourceSlot = this.#findDefinition(sourceParent ?? node)?.slots.find(
        (candidate) => candidate.id === source.slot,
      );
      if (
        sourceParent === undefined ||
        sourceSlot === undefined ||
        source.collection.length - 1 < sourceSlot.minimum
      ) {
        return false;
      }
    }
    if (parentId === undefined) {
      const postMoveLength = document.roots.length - (source.parentNodeId === undefined ? 1 : 0);
      return this.#session?.mode !== 'hybrid' && destination.position <= postMoveLength;
    }
    if (destination.slot === undefined) {
      return false;
    }
    const parent = findOutlineLocation(document.roots, parentId)?.node;
    const definition = parent === undefined ? undefined : this.#findDefinition(parent);
    const slot = definition?.slots.find((candidate) => candidate.id === destination.slot);
    if (parent === undefined || slot?.accepts.types.includes(node.type) !== true) {
      return false;
    }
    const children = parent.slots[destination.slot] ?? [];
    const postMoveLength = children.length - (sameCollection ? 1 : 0);
    if (destination.position > postMoveLength || postMoveLength + 1 > slot.maximum) {
      return false;
    }
    if (this.#session?.mode !== 'hybrid') {
      return true;
    }
    if (
      source.parentNodeId === undefined ||
      source.slot === undefined ||
      this.#subtreeContainsLockedNode(node) ||
      !this.#isComposableSlot(parent, destination.slot)
    ) {
      return false;
    }
    const sourceParent = findOutlineLocation(document.roots, source.parentNodeId)?.node;
    if (sourceParent === undefined || !this.#isComposableSlot(sourceParent, source.slot)) {
      return false;
    }
    const allowed =
      parent.authoring.slots?.[destination.slot]?.allowedBlocks ?? parent.authoring.allowedBlocks;
    return allowed?.includes(node.type) !== false;
  }

  #moveNodeToOption(node: BlueprintNode, option: MoveDestinationOption): void {
    const session = this.#session;
    const document = this.document;
    if (
      session === undefined ||
      document === undefined ||
      !this.#canMoveNodeTo(node, option.destination)
    ) {
      return;
    }
    let command: MoveNodeCommand | ReorderChildrenCommand;
    if (option.order === undefined) {
      command = {
        ...this.#commandEnvelope(document, session),
        payload: { destination: structuredClone(option.destination), nodeId: node.id },
        type: 'studio.command/move-node',
      };
    } else {
      const payload: ReorderChildrenPayload = { order: [...option.order] };
      if (option.destination.parentNodeId !== undefined && option.destination.slot !== undefined) {
        payload.parentNodeId = option.destination.parentNodeId;
        payload.slot = option.destination.slot;
      }
      command = {
        ...this.#commandEnvelope(document, session),
        payload,
        type: 'studio.command/reorder-children',
      };
    }
    if (this.#runShellCommand(command)) {
      this.#selectNode(node.id);
      this.#pendingFocusNodeId = node.id;
      this.#announce('studio.shell/announce-moved-to', {
        destination: option.label,
        label: this.#nodeLabel(node),
      });
    }
  }

  #moveOutlineFocus(origin: EventTarget | null, direction: -1 | 1): void {
    const entries = [
      ...(this.shadowRoot?.querySelectorAll<HTMLButtonElement>('button.outline-entry') ?? []),
    ];
    const index = entries.findIndex((entry) => entry === origin);
    if (index === -1) {
      return;
    }
    entries[index + direction]?.focus();
  }

  #localFieldLabel(node: BlueprintNode): string | undefined {
    const source = node.bindings.value?.source;
    if (
      source?.kind !== 'entry-field' ||
      !this.localCanvasContext?.renderContext?.localFields?.some(
        ({ type, version }) => type === node.type && version === node.version,
      )
    )
      return undefined;
    let fields = this.contentModel?.fields;
    let field: FieldDefinition | undefined;
    for (const member of source.fieldPath) {
      field = fields?.find((candidate) => candidate.id === member);
      if (!field || field.authoring?.hidden) return undefined;
      fields = field.fields;
    }
    return field && referenceText(field.label);
  }

  /**
   * The one label of a block in rows, crumbs, headings, destinations and
   * announcements. A stack that is a column of a columns block reads
   * "Stack, column n of N"; the derived text is presentation only and is
   * never written to the document.
   */
  #nodeLabel(node: BlueprintNode): string {
    const field = this.#localFieldLabel(node);
    if (field) return field;
    const definition = this.#findDefinition(node);
    const base = definition === undefined ? node.type : referenceText(definition.label);
    const column = columnPosition(this.document?.roots ?? [], node.id);
    return column === undefined
      ? base
      : this.#text('studio.shell/outline-column-of', {
          count: String(column.count),
          label: base,
          position: String(column.position),
        });
  }

  #onCanvasPointerCancel(event: PointerEvent): void {
    if (this.#drag?.pointerId === event.pointerId) {
      this.#cancelDrag();
    }
  }

  #onCanvasPointerMove(event: PointerEvent): void {
    const drag = this.#drag;
    if (drag === undefined) {
      return;
    }
    if (event.pointerId !== drag.pointerId) {
      return;
    }
    drag.active = true;
    const index = this.#resolveDragIndex(event, drag);
    if (index !== undefined) {
      drag.targetIndex = index;
    }
    this.requestUpdate();
  }

  #onCanvasPointerUp(event: PointerEvent): void {
    const drag = this.#drag;
    if (drag === undefined) {
      return;
    }
    if (event.pointerId !== drag.pointerId) {
      return;
    }
    this.#drag = undefined;
    this.#releaseDragCapture(drag);
    if (!drag.active) {
      // A plain press stays a click; selection is handled by the click path.
      return;
    }
    this.requestUpdate();
    if (drag.targetIndex === drag.sourceIndex) {
      this.#announce('studio.shell/announce-drag-cancelled', { label: drag.label });
      return;
    }
    const session = this.#session;
    const document = this.document;
    const dragged =
      document === undefined ? undefined : findOutlineLocation(document.roots, drag.nodeId)?.node;
    if (
      session === undefined ||
      document === undefined ||
      dragged === undefined ||
      !this.#canMutateNode(dragged, 'studio.command/reorder-children')
    ) {
      return;
    }
    const order = [...drag.order];
    const [movedId] = order.splice(drag.sourceIndex, 1);
    if (movedId === undefined) {
      return;
    }
    order.splice(drag.targetIndex, 0, movedId);
    const payload: ReorderChildrenPayload = { order };
    if (drag.parentNodeId !== undefined && drag.slot !== undefined) {
      payload.parentNodeId = drag.parentNodeId;
      payload.slot = drag.slot;
    }
    const command: ReorderChildrenCommand = {
      ...this.#commandEnvelope(document, session),
      payload,
      type: 'studio.command/reorder-children',
    };
    if (this.#runShellCommand(command)) {
      this.#selectNode(drag.nodeId);
      this.#announce('studio.shell/announce-dropped', {
        count: String(drag.order.length),
        label: drag.label,
        position: String(drag.targetIndex + 1),
      });
    }
  }

  /**
   * Starts tracking a possible chip drag. The drag only becomes active on the
   * first pointer move, so a plain press-and-release stays an ordinary click.
   * Read-only sessions and single-child collections never start tracking.
   */
  #onChipPointerDown(event: PointerEvent, node: BlueprintNode): void {
    const document = this.document;
    if (
      document === undefined ||
      this.#session === undefined ||
      !this.#canMutateNode(node, 'studio.command/reorder-children') ||
      event.button !== 0 ||
      this.#drag !== undefined
    ) {
      return;
    }
    const location = findOutlineLocation(document.roots, node.id);
    if (location === undefined || location.collection.length < 2) {
      return;
    }
    const drag: CanvasDragState = {
      active: false,
      label: this.#nodeLabel(node),
      nodeId: node.id,
      order: location.collection.map((sibling) => sibling.id),
      pointerId: event.pointerId,
      sourceIndex: location.index,
      targetIndex: location.index,
    };
    if (location.parentNodeId !== undefined && location.slot !== undefined) {
      drag.parentNodeId = location.parentNodeId;
      drag.slot = location.slot;
    }
    const chip = event.currentTarget;
    if (chip instanceof Element) {
      drag.capture = chip;
      try {
        chip.setPointerCapture(event.pointerId);
      } catch {
        // Pointer capture is a progressive nicety; tracking works without it.
      }
    }
    this.#drag = drag;
  }

  /**
   * The shared keyboard contract of every inspector value input: Enter parses
   * the text as JSON and commits it through set-property (with the viewport
   * when the input edits an override); Escape reverts to the committed value
   * and announces the cancellation. Both success and failure re-align the
   * input with the document, so a rejected command never leaves optimistic
   * text behind while focus stays on the input.
   */
  #onInspectorValueKeydown(
    event: KeyboardEvent,
    node: BlueprintNode,
    property: string,
    viewport: ThemeViewport | undefined,
  ): void {
    const input = event.currentTarget;
    if (!(input instanceof HTMLInputElement)) {
      return;
    }
    if (event.key === 'Enter') {
      event.preventDefault();
      const parsed = this.#parseJsonInput(input.value, property);
      if (parsed === undefined) {
        return;
      }
      this.#setNodeProperty(node, property, parsed.value, viewport);
      const current = this.#currentInspectorNode(node.id) ?? node;
      input.value = this.#serializedInspectorValue(current, property, viewport);
      return;
    }
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      const current = this.#currentInspectorNode(node.id) ?? node;
      input.value = this.#serializedInspectorValue(current, property, viewport);
      this.#announce('studio.shell/announce-edit-cancelled', { property });
    }
  }

  /**
   * A size-role select commits on change: the chosen role dispatches
   * set-size-role for the targeted context immediately. The placeholder is a
   * disabled option, so closing the picker without choosing — or choosing the
   * already-assigned role — dispatches nothing, and a rejected command snaps
   * the select back to the committed assignment.
   */
  #onLayoutRoleChange(event: Event, node: BlueprintNode, axis: SizeRoleAxis): void {
    const select = event.currentTarget;
    if (!(select instanceof HTMLSelectElement)) {
      return;
    }
    const role = select.value;
    const viewport = this.#sizeRoleTargetViewport();
    if (role.length === 0 || role === this.#assignedSizeRole(node, axis, viewport)) {
      return;
    }
    if (!this.#setSizeRole(node, axis, role)) {
      const current = this.#currentInspectorNode(node.id) ?? node;
      select.value = this.#assignedSizeRole(current, axis, viewport) ?? '';
    }
  }

  /**
   * The fallback identifier input used when no theme size-role vocabulary is
   * available. Enter validates the text as a bounded lower-case identifier
   * and dispatches set-size-role; an invalid identifier announces the
   * rejection and dispatches nothing. Escape reverts to the committed
   * assignment and announces the cancellation.
   */
  #onLayoutRoleInputKeydown(event: KeyboardEvent, node: BlueprintNode, axis: SizeRoleAxis): void {
    const input = event.currentTarget;
    if (!(input instanceof HTMLInputElement)) {
      return;
    }
    const viewport = this.#sizeRoleTargetViewport();
    if (event.key === 'Enter') {
      event.preventDefault();
      const role = input.value.trim();
      if (!isSizeRoleIdentifier(role)) {
        this.#announce('studio.shell/announce-size-role-invalid', { axis: this.#axisText(axis) });
        return;
      }
      this.#setSizeRole(node, axis, role);
      const current = this.#currentInspectorNode(node.id) ?? node;
      input.value = this.#assignedSizeRole(current, axis, viewport) ?? '';
      return;
    }
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      const current = this.#currentInspectorNode(node.id) ?? node;
      input.value = this.#assignedSizeRole(current, axis, viewport) ?? '';
      this.#announce('studio.shell/announce-edit-cancelled', { property: this.#axisText(axis) });
    }
  }

  #onOutlineKeydown(event: KeyboardEvent, node: BlueprintNode): void {
    if (event.key === ' ') {
      event.preventDefault();
      this.#actionsNodeId = node.id;
      this.requestUpdate();
      this.#selectNode(node.id);
      return;
    }
    if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
      event.preventDefault();
      const direction: -1 | 1 = event.key === 'ArrowUp' ? -1 : 1;
      if (event.altKey) {
        this.#moveNode(node, direction);
      } else {
        this.#moveOutlineFocus(event.currentTarget, direction);
      }
      return;
    }
    // The layer keys are the plain horizontal arrows: a modified arrow is
    // left to the platform (Alt+Arrow is the move modifier of the vertical pair).
    const modified = event.altKey || event.ctrlKey || event.metaKey || event.shiftKey;
    if (event.key === 'ArrowRight' && !modified) {
      // A container opens as the panel's current level; a block without
      // children opens its details with the first control focused.
      event.preventDefault();
      if (hasListedChildren(node)) {
        this.#openScope(node.id);
      } else {
        this.#activateNodeEditing(node.id);
      }
      return;
    }
    if (event.key === 'ArrowLeft' && !modified) {
      if (this.panelScopeId !== undefined) {
        event.preventDefault();
        this.#closeScope();
      }
      return;
    }
    if (event.key === 'Delete') {
      event.preventDefault();
      this.#deleteNode(node);
      return;
    }
    if ((event.key === 'd' || event.key === 'D') && (event.ctrlKey || event.metaKey)) {
      event.preventDefault();
      this.#duplicateNode(node);
    }
  }

  #onPaletteEntryKeydown(event: KeyboardEvent): void {
    if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') {
      return;
    }
    event.preventDefault();
    const buttons = this.#paletteResultButtons();
    const index = buttons.findIndex((button) => button === event.currentTarget);
    if (index === -1) {
      return;
    }
    if (event.key === 'ArrowDown') {
      buttons[index + 1]?.focus();
      return;
    }
    if (index === 0) {
      this.shadowRoot?.querySelector<HTMLInputElement>('.command-palette input')?.focus();
      return;
    }
    buttons[index - 1]?.focus();
  }

  #onPaletteInputKeydown(event: KeyboardEvent): void {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      this.#paletteResultButtons()[0]?.focus();
      return;
    }
    if (event.key === 'Enter') {
      event.preventDefault();
      const first = this.#filteredPaletteEntries().find((entry) => !entry.disabled);
      if (first !== undefined) {
        this.#runPaletteEntry(first);
      }
    }
  }

  #onWorkspaceKeydown(event: KeyboardEvent): void {
    if ((event.key === 'k' || event.key === 'K') && (event.ctrlKey || event.metaKey)) {
      event.preventDefault();
      this.#togglePalette(event);
      return;
    }
    if (event.key === 'Escape') {
      if (this.#cancelDrag()) {
        event.preventDefault();
        return;
      }
      if (this.paletteOpen === true) {
        event.preventDefault();
        this.#closePalette(true);
      }
      // Precedence: drag cancel, then the command palette, then the add
      // destination, then the panel unwind, which only a key from the
      // panel's own chrome may trigger.
      if (!event.defaultPrevented && this.#libraryEscapeClearsDestination(event)) {
        event.preventDefault();
        if (this.#chooserExpanded) this.#dockLibrary();
        this.#clearInsertDestination();
        return;
      }
      if (
        event.defaultPrevented ||
        this.inspectorMode === 'content' ||
        this.inspectorMode === 'model' ||
        this.#panelEscapeOrigin(event) === null
      ) {
        return;
      }
      if (this.panelView === 'details') {
        event.preventDefault();
        this.#showStructure();
      } else if (this.panelScopeId !== undefined) {
        event.preventDefault();
        this.#closeScope();
      }
    }
  }

  /**
   * Escape inside the add layer clears a pending destination without closing
   * the layer or moving focus. The search field keeps the platform's Escape
   * (clearing its text) while it has text.
   */
  #libraryEscapeClearsDestination(event: KeyboardEvent): boolean {
    if (this.pendingInsertDestination === undefined && !this.#chooserExpanded) {
      return false;
    }
    const origin = event.composedPath()[0];
    if (
      !(origin instanceof Element) ||
      this.shadowRoot?.querySelector('aside.library')?.contains(origin) !== true
    ) {
      return false;
    }
    return !(origin instanceof HTMLInputElement && origin.value !== '');
  }

  #orderedViewports(): ThemeViewport[] {
    return [...(this.viewports ?? this.theme?.viewports ?? [])].sort(
      (left, right) => left.order - right.order,
    );
  }

  #activeDesignControls(): ThemeDesignControl[] | undefined {
    return this.designControls ?? this.theme?.designControls;
  }

  #propertyTargetViewport(): ThemeViewport | undefined {
    const viewport = this.activeViewport;
    return viewport === undefined || viewport.base ? undefined : viewport;
  }

  #designControlProperty(definition: BlockDefinition, control: ThemeDesignControl): string {
    return (
      definition.propertyControls?.find((entry) => entry.control.endsWith(`/${control.id}`))
        ?.property ?? control.id
    );
  }

  #applyRecipe(node: BlueprintNode, recipeId: string): void {
    const document = this.document;
    const session = this.#session;
    const theme = this.theme;
    if (
      document === undefined ||
      session === undefined ||
      theme === undefined ||
      !this.#permits('studio.command/batch')
    ) {
      return;
    }
    let operations;
    try {
      operations = recipeSelectionOperations(node, theme, recipeId);
    } catch (error) {
      this.#announce('studio.shell/announce-command-failed', {
        message: error instanceof Error ? error.message : String(error),
      });
      return;
    }
    const command: BlueprintCommand = {
      ...this.#commandEnvelope(document, session),
      payload: { operations },
      type: 'studio.command/batch',
    };
    if (!this.#runShellCommand(command)) {
      return;
    }
    const recipe = theme.recipes.find((candidate) => candidate.id === recipeId);
    this.#announce('studio.shell/announce-recipe-applied', {
      recipe: recipe === undefined ? recipeId : referenceText(recipe.label),
    });
  }

  #applyPattern(pattern: PatternDocument, explicit?: CommandDestination): void {
    const session = this.#session;
    const document = this.document;
    const destination = this.#patternDestination(pattern, explicit);
    if (session === undefined || document === undefined || destination === undefined) {
      return;
    }
    const command: ApplyPatternCommand = {
      ...this.#commandEnvelope(document, session),
      payload: {
        destination,
        idMap: this.#allocatePatternIdMap(pattern),
        nodes: structuredClone(pattern.roots),
        pattern: { id: pattern.id, revision: pattern.revision, version: pattern.version },
      },
      type: 'studio.command/apply-pattern',
    };
    if (this.#runShellCommand(command)) {
      if (this.#returnToOutline && this.#chooserExpanded) this.libraryOpen = false;
      this.#clearInsertDestination();
      const first = command.payload.idMap[pattern.roots[0]?.id ?? ''];
      if (first !== undefined) {
        this.#selectNode(first);
        this.activePane = 'canvas';
        this.#pendingFocusNodeId = first;
      }
      this.#announce('studio.shell/announce-pattern-applied', {
        pattern: referenceText(pattern.label),
      });
    }
  }

  #allocatePatternIdMap(pattern: PatternDocument): Record<NodeId, NodeId> {
    const taken = collectDocumentIds(this.document?.roots ?? []);
    const idMap: Record<NodeId, NodeId> = {};
    const queue = [...pattern.roots];
    while (queue.length > 0) {
      const current = queue.shift();
      if (current === undefined) {
        break;
      }
      let counter = 1;
      let candidate = `${current.id}-pattern-${counter}`;
      while (taken.has(candidate)) {
        counter += 1;
        candidate = `${current.id}-pattern-${counter}`;
      }
      taken.add(candidate);
      Object.defineProperty(idMap, current.id, {
        configurable: true,
        enumerable: true,
        value: candidate,
        writable: true,
      });
      for (const children of Object.values(current.slots)) {
        queue.push(...children);
      }
    }
    return idMap;
  }

  #patternDestination(
    pattern: PatternDocument,
    chosen = this.pendingInsertDestination,
  ): CommandDestination | undefined {
    if (!this.#permits('studio.command/apply-pattern') || pattern.roots.length === 0) {
      return undefined;
    }
    const definitions = this.#activeDefinitions();
    const pending = [...pattern.roots];
    while (pending.length > 0) {
      const node = pending.pop();
      if (
        node === undefined ||
        !definitions.some(
          (definition) => definition.type === node.type && definition.version === node.version,
        )
      ) {
        return undefined;
      }
      for (const children of Object.values(node.slots)) {
        pending.push(...children);
      }
    }
    const document = this.document;
    if (document === undefined) {
      return undefined;
    }
    if (chosen !== undefined) {
      // A destination chosen through a `+` or drop is honoured exactly, or the
      // pattern is unavailable there; it is never silently redirected.
      return this.#patternFitsAt(pattern, chosen) ? chosen : undefined;
    }
    const selected =
      this.selectedNodeId === undefined
        ? undefined
        : findOutlineLocation(document.roots, this.selectedNodeId)?.node;
    const selectedDefinition = selected === undefined ? undefined : this.#findDefinition(selected);
    if (selected !== undefined && selectedDefinition !== undefined) {
      for (const slot of selectedDefinition.slots) {
        const children = selected.slots[slot.id] ?? [];
        if (
          pattern.roots.every((root) => slot.accepts.types.includes(root.type)) &&
          children.length + pattern.roots.length <= slot.maximum &&
          (this.#session?.mode !== 'hybrid' ||
            (this.#isComposableSlot(selected, slot.id) &&
              pattern.roots.every((root) => {
                const allowed =
                  selected.authoring.slots?.[slot.id]?.allowedBlocks ??
                  selected.authoring.allowedBlocks;
                return allowed?.includes(root.type) !== false;
              })))
        ) {
          return { parentNodeId: selected.id, position: children.length, slot: slot.id };
        }
      }
    }
    return this.#session?.mode === 'hybrid' ? undefined : { position: document.roots.length };
  }

  /** Whether every root of the pattern may be inserted together at this destination. */
  #patternFitsAt(pattern: PatternDocument, destination: CommandDestination): boolean {
    const definitions = this.#activeDefinitions();
    const target = this.#slotTarget(destination);
    return (
      pattern.roots.every((root) => {
        const definition = definitions.find(
          (candidate) => candidate.type === root.type && candidate.version === root.version,
        );
        return definition !== undefined && this.#canInsertAt(definition, destination);
      }) &&
      (destination.parentNodeId === undefined ||
        (target !== undefined &&
          (target.parent.slots[target.slot.id]?.length ?? 0) + pattern.roots.length <=
            target.slot.maximum))
    );
  }

  /**
   * The executable command list for the palette. Selection-scoped structural
   * entries reuse the outline's dispatch paths and its exact disabled rules;
   * insert entries mirror the block palette. Labels are catalog strings so the
   * case-insensitive filter operates on localized text.
   */
  #paletteEntries(): CommandPaletteEntry[] {
    const session = this.#session;
    const document = this.document;
    const readOnly = this.#isReadOnly();
    const entries: CommandPaletteEntry[] = [];
    const location =
      document === undefined || this.selectedNodeId === undefined
        ? undefined
        : findOutlineLocation(document.roots, this.selectedNodeId);
    if (location !== undefined) {
      const node = location.node;
      const first = location.index === 0;
      const last = location.index === location.collection.length - 1;
      entries.push(
        {
          disabled: !this.#canMutateNode(node, 'studio.command/reorder-children') || first,
          id: 'move-up',
          label: this.#text('studio.shell/move-up'),
          run: (): void => {
            this.#moveNode(node, -1);
          },
        },
        {
          disabled: !this.#canMutateNode(node, 'studio.command/reorder-children') || last,
          id: 'move-down',
          label: this.#text('studio.shell/move-down'),
          run: (): void => {
            this.#moveNode(node, 1);
          },
        },
        {
          disabled: !this.#canMutateNode(node, 'studio.command/duplicate-node'),
          id: 'duplicate',
          label: this.#text('studio.shell/duplicate'),
          run: (): void => {
            this.#duplicateNode(node);
          },
        },
        {
          disabled: !this.#canMutateNode(node, 'studio.command/remove-node'),
          id: 'delete',
          label: this.#text('studio.shell/delete'),
          run: (): void => {
            this.#deleteNode(node);
          },
        },
      );
      for (const destination of this.#moveDestinations(node)) {
        entries.push({
          disabled: false,
          id: `move-to-${destination.id}`,
          label: this.#text('studio.shell/command-move-to', {
            destination: destination.label,
          }),
          run: (): void => {
            this.#moveNodeToOption(node, destination);
          },
        });
      }
    }
    entries.push(
      {
        disabled:
          readOnly ||
          !this.#permits('studio.command/restore-node') ||
          this.#lastRestorableNode() === undefined,
        id: 'restore-last-deleted',
        label: this.#text('studio.shell/restore-last-deleted'),
        run: (): void => {
          this.#restoreLastNode();
        },
      },
      {
        disabled: readOnly || session?.canUndo !== true,
        id: 'undo',
        label: this.#text('studio.shell/undo'),
        run: (): void => {
          this.undo();
        },
      },
      {
        disabled: readOnly || session?.canRedo !== true,
        id: 'redo',
        label: this.#text('studio.shell/redo'),
        run: (): void => {
          this.redo();
        },
      },
      {
        disabled: location === undefined,
        id: 'clear-selection',
        label: this.#text('studio.shell/command-clear-selection'),
        run: (): void => {
          this.#session?.clearSelection();
          this.selectedNodeId = undefined;
          this.#previewSurface?.selectNode(undefined);
          this.#announce('studio.shell/announce-selection-cleared');
        },
      },
    );
    for (const definition of this.#activeDefinitions()) {
      entries.push({
        disabled: !this.#canInsertDefinition(definition),
        id: `insert-${definition.type}@${definition.version}`,
        label: this.#text('studio.shell/command-insert', {
          label: referenceText(definition.label),
        }),
        run: (): void => {
          this.#insertDefinition(definition);
        },
      });
    }
    // The column cards' counterparts, under the same disabled rule.
    const columns = this.#columnsCatalog()?.columns;
    const columnsDisabled = columns === undefined || !this.#canInsertDefinition(columns);
    for (const count of columns === undefined ? [] : COLUMN_COUNTS) {
      entries.push({
        disabled: columnsDisabled,
        id: `insert-columns-${count}`,
        label: this.#text('studio.shell/command-insert', {
          label: this.#text('studio.shell/add-columns', { count: String(count) }),
        }),
        run: (): void => {
          this.#requestColumnsInsert(count);
        },
      });
    }
    for (const pattern of this.#activePatterns()) {
      entries.push({
        disabled: this.#patternDestination(pattern) === undefined,
        id: `apply-pattern-${pattern.id}`,
        label: this.#text('studio.shell/command-apply-pattern', {
          pattern: referenceText(pattern.label),
        }),
        run: (): void => {
          this.#applyPattern(pattern);
        },
      });
    }
    return entries;
  }

  #paletteResultButtons(): HTMLButtonElement[] {
    return [
      ...(this.shadowRoot?.querySelectorAll<HTMLButtonElement>('button.command-entry') ?? []),
    ].filter((button) => !button.disabled);
  }

  /**
   * Parses one inspector input as JSON. A parse failure announces the
   * invalid-value message naming the edited field and returns undefined so
   * the caller dispatches nothing; the wrapper object distinguishes a parsed
   * null from a failed parse.
   */
  #parseJsonInput(text: string, label: string): { value: JsonValue } | undefined {
    try {
      return { value: JSON.parse(text) as JsonValue };
    } catch {
      this.#announce('studio.shell/announce-invalid-value', { label });
      return undefined;
    }
  }

  /**
   * Announces a preview lifecycle message through the single polite live
   * region. The region is a single slot, so deterministic ordering matters:
   * when an operation-outcome announcement from the same tick is still
   * waiting to render, the lifecycle text is queued and takes the slot on
   * the update after the outcome has rendered — queued after, never instead.
   * With no announcement in flight it is announced immediately. A queued
   * text identical to the one already showing is dropped, since re-rendering
   * identical text would not be re-announced anyway.
   */
  #queuePreviewAnnouncement(
    key: StudioMessageKey,
    parameters: Readonly<Record<string, string>>,
  ): void {
    if (this.#announcementPending && this.isUpdatePending) {
      this.#pendingPreviewAnnouncements.push(messageText(key, this.messages, parameters));
      return;
    }
    this.#announce(key, parameters);
  }

  #rebuildRegistry(): void {
    const registry = new BlockRegistry();
    for (const definition of this.#activeDefinitions()) {
      try {
        registry.register(definition);
      } catch {
        // An unregistrable definition surfaces as block-unavailable diagnostics.
      }
    }
    this.#registry = registry;
  }

  #rebuildSession(): void {
    this.#region = undefined;
    this.#pageOptionsOpen = false;
    this.siteView = undefined;
    this.#detailPath = [];
    this.#sidebarHidden = false;
    this.#chooserExpanded = false;
    this.#returnToOutline = false;
    this.hoveredNodeId = undefined;
    this.focusedEntryNodeId = undefined;
    this.pendingInsertDestination = undefined;
    // A replaced document or session starts at the page level. The layer is
    // re-derived from the contextual mode rather than reset: the docked
    // Content and Model panels live in the details layer and must survive the
    // wrapper's first update and every save reconciliation.
    this.#returnRow = undefined;
    const previousView = this.panelView;
    const detailsHeldFocus = this.#inspectorHoldsFocus();
    this.panelScopeId = undefined;
    this.#announcedLayer = undefined;
    this.panelView =
      this.inspectorMode === 'content' || this.inspectorMode === 'model' ? 'details' : 'structure';
    if (previousView === 'details' && this.panelView === 'structure') {
      // The details layer closes under the author (the selection it showed
      // is cleared below): the layer change is announced like any other, and
      // focus that sat in the closing layer lands on the structure region.
      if (detailsHeldFocus) {
        void this.updateComplete.then(() => {
          if (
            this.panelView === 'structure' &&
            (this.#shadowActiveElement() === null || this.#inspectorHoldsFocus())
          ) {
            this.shadowRoot?.querySelector<HTMLElement>('aside.outline')?.focus();
          }
        });
      }
      this.#announceLayer('structure', undefined);
    }
    // A blank page starts with blocks. Existing pages start with their structure.
    // A replacement must never hide the library while its search field has focus.
    const empty = (this.document?.roots.length ?? 0) === 0;
    if (!this.#libraryHoldsFocus()) {
      this.libraryOpen = empty && !this.localCanvasContext?.renderContext?.editingRegion;
      this.libraryFilter = 'all';
    }
    if (this.commandSession !== undefined) {
      this.#session = this.commandSession;
      this.#sessionGeneration =
        this.configuration?.session.sessionGeneration ?? this.document?.revision ?? '';
    } else if (this.document === undefined) {
      this.#session = undefined;
      this.#sessionGeneration = '';
    } else {
      const generation = this.configuration?.session.sessionGeneration ?? this.document.revision;
      const options: StudioSessionOptions = {
        document: this.document,
        sessionGeneration: generation,
        sessionState: this.configuration?.session.sessionState ?? 'editable',
      };
      if (this.configuration !== undefined) {
        options.limits = this.configuration.session.limits;
        options.permissions = this.configuration.session.permissions;
        options.hostCapabilities = this.configuration.session.hostCapabilities;
        options.mode = resolveSessionMode(this.configuration.session);
      }
      const maximumHistoryEntries = this.configuration?.session.limits.maxHistoryEntries;
      if (maximumHistoryEntries !== undefined) {
        options.maximumHistoryEntries = maximumHistoryEntries;
      }
      this.#session = new StudioSession(options);
      this.#sessionGeneration = generation;
    }
    this.#drag = undefined;
    this.selectedNodeId = undefined;
    this.#previewSurface?.selectNode(undefined);
    this.#syncDirty();
  }

  #permits(type: StudioCommand['type']): boolean {
    const session = this.#session;
    return session !== undefined && permittedCommandTypes(session.mode).has(type);
  }

  #releaseDragCapture(drag: CanvasDragState): void {
    try {
      drag.capture?.releasePointerCapture(drag.pointerId);
    } catch {
      // The capture may already have been released by the platform.
    }
  }

  #removeBinding(node: BlueprintNode, port: string): void {
    const session = this.#session;
    const document = this.document;
    if (
      session === undefined ||
      document === undefined ||
      !this.#permits('studio.command/remove-binding')
    ) {
      return;
    }
    const command: RemoveBindingCommand = {
      ...this.#commandEnvelope(document, session),
      payload: { nodeId: node.id, port },
      type: 'studio.command/remove-binding',
    };
    if (this.#runShellCommand(command)) {
      this.#announce('studio.shell/announce-binding-removed', { port });
    }
  }

  #resetInheritedProperty(node: BlueprintNode, property: string): void {
    const session = this.#session;
    const document = this.document;
    if (
      session === undefined ||
      document === undefined ||
      !this.#permits('studio.command/reset-inherited-property') ||
      Object.keys(node.responsive?.[property] ?? {}).length === 0
    ) {
      return;
    }
    const command: ResetInheritedPropertyCommand = {
      ...this.#commandEnvelope(document, session),
      payload: { nodeId: node.id, property },
      type: 'studio.command/reset-inherited-property',
    };
    if (this.#runShellCommand(command)) {
      this.#announce('studio.shell/announce-inheritance-reset', { property });
    }
  }

  #renderBreadcrumb(): TemplateResult | typeof nothing {
    const roots = this.document?.roots;
    if (roots === undefined || this.selectedNodeId === undefined) {
      return nothing;
    }
    const ancestry = findAncestry(roots, this.selectedNodeId);
    if (ancestry.length === 0) {
      return nothing;
    }
    return html`
      <nav
        class="breadcrumb"
        data-single=${String(ancestry.length === 1)}
        aria-label=${this.#text('studio.shell/breadcrumb-label')}
      >
        <ol>
          ${ancestry.map((node, index) =>
            index === ancestry.length - 1
              ? html`<li>
                  <span class="breadcrumb-current" aria-current="true">
                    ${this.#nodeLabel(node)}
                  </span>
                </li>`
              : html`<li>
                  <button
                    type="button"
                    class="breadcrumb-entry"
                    data-node-id=${node.id}
                    @click=${(): void => {
                      this.#returning = true;
                      this.#activateNodeEditing(node.id);
                    }}
                  >
                    ${this.#nodeLabel(node)}
                  </button>
                </li>`,
          )}
        </ol>
      </nav>
    `;
  }

  #renderCanvasNode(node: BlueprintNode): TemplateResult {
    const definition = this.#findDefinition(node);
    const nested = Object.entries(node.slots);
    return html`
      <li>
        <button
          type="button"
          class="canvas-chip"
          data-node-id=${node.id}
          aria-pressed=${this.selectedNodeId === node.id ? 'true' : 'false'}
          @click=${(): void => {
            this.#selectNode(node.id);
          }}
          @pointerdown=${(event: PointerEvent): void => {
            this.#onChipPointerDown(event, node);
          }}
        >
          ${definition === undefined ? node.type : referenceText(definition.label)}
        </button>
        ${nested.map(
          ([slot, children]) => html`
            <section class="node-children" aria-label=${slot}>
              <ul class="tree">
                ${children.map((child) => this.#renderCanvasNode(child))}
              </ul>
            </section>
          `,
        )}
      </li>
    `;
  }

  /**
   * The palette is deliberately not an ARIA combobox: it is a labelled region
   * holding a labelled filter input and a list of real, natively focusable
   * buttons. Arrow keys move between the input and the enabled results, Enter
   * activates, Tab leaves in document order — behavior documented in
   * docs/experience/keyboard.md.
   */
  #renderCommandPalette(): TemplateResult | typeof nothing {
    if (this.paletteOpen !== true) {
      return nothing;
    }
    const entries = this.#filteredPaletteEntries();
    return html`
      <section
        class="command-palette"
        aria-label=${this.#text('studio.shell/command-palette-label')}
      >
        <input
          type="text"
          aria-label=${this.#text('studio.shell/command-palette-input-label')}
          .value=${this.paletteFilter ?? ''}
          @input=${(event: Event): void => {
            const target = event.currentTarget;
            if (target instanceof HTMLInputElement) {
              this.paletteFilter = target.value;
            }
          }}
          @keydown=${(event: KeyboardEvent): void => {
            this.#onPaletteInputKeydown(event);
          }}
        />
        <p class="hint">${this.#text('studio.shell/command-palette-hint')}</p>
        ${
          entries.length === 0
            ? html`<p class="command-empty">${this.#text('studio.shell/command-palette-empty')}</p>`
            : html`
                <ul
                  class="command-results"
                  aria-label=${this.#text('studio.shell/command-palette-results-label')}
                >
                  ${entries.map(
                    (entry) => html`
                      <li>
                        <button
                          type="button"
                          class="command-entry"
                          data-command-id=${entry.id}
                          ?disabled=${entry.disabled}
                          @click=${(): void => {
                            this.#runPaletteEntry(entry);
                          }}
                          @keydown=${(event: KeyboardEvent): void => {
                            this.#onPaletteEntryKeydown(event);
                          }}
                        >
                          ${entry.label}
                        </button>
                      </li>
                    `,
                  )}
                </ul>
              `
        }
      </section>
    `;
  }

  #renderDiagnostic(entry: StudioDiagnostic): TemplateResult {
    const severity = html`<span class="diagnostic-severity">
      ${this.#text(SEVERITY_MESSAGE_KEYS[entry.severity])}
    </span>`;
    const nodeId = entry.location?.nodeId;
    const node =
      entry.code === 'studio.binding/required-port-unbound' && nodeId !== undefined
        ? findOutlineLocation(this.document?.roots ?? [], nodeId)?.node
        : undefined;
    const field =
      node === undefined
        ? undefined
        : this.#findDefinition(node)?.ports.find((port) => port.id === entry.parameters?.port);
    const message =
      node && field
        ? this.#text('studio.shell/missing-content', {
            block: this.#nodeLabel(node),
            field: referenceText(field.label),
          })
        : diagnosticText(entry);
    return html`
      <li data-diagnostic-code=${entry.code}>
        ${
          nodeId === undefined
            ? html`<span class="diagnostic-text">${severity} ${message}</span>`
            : html`
                <button
                  type="button"
                  class="diagnostic-entry"
                  data-node-id=${nodeId}
                  @click=${(): void => {
                    if (
                      field &&
                      this.#usesLocalCanvas() &&
                      (this.inspectorMode === 'blueprint' || this.inspectorMode === undefined)
                    ) {
                      this.#activateNodeEditing(nodeId);
                    } else this.#revealDiagnosticNode(nodeId);
                  }}
                >
                  ${severity} ${message}
                </button>
              `
        }
      </li>
    `;
  }

  /** Textual drop-position readout shown while a canvas chip drag is active. */
  #renderDropIndicator(): TemplateResult | typeof nothing {
    const drag = this.#drag;
    if (drag?.active !== true) {
      return nothing;
    }
    return html`
      <p class="drop-indicator">
        ${this.#text('studio.shell/drag-drop-position', {
          count: String(drag.order.length),
          label: drag.label,
          position: String(drag.targetIndex + 1),
        })}
      </p>
    `;
  }

  /** Navigation state only. Editing continues to use the current permission-bound session. */
  #stylePart: keyof StudioTypography = 'heading';
  #inspectorSection: 'content' | 'settings' | 'advanced' = 'content';

  // Keep the native disclosures and mounted controls stable when changing section.
  // A section change is local navigation and never a command or a mode change.
  #inspectorSummary(section: 'content' | 'settings' | 'advanced'): TemplateResult {
    const advanced = this.#text('studio.shell/inspector-advanced');
    const label =
      section === 'content'
        ? this.#text('studio.shell/inspector-content')
        : section === 'settings'
          ? this.#text('studio.shell/inspector-settings')
          : (this.messages?.['studio.shell/inspector-advanced']?.defaultMessage ??
            this.#text('studio.shell/inspector-advanced-short'));
    return html`<summary
      title=${section === 'advanced' ? advanced : nothing}
      @click=${(event: MouseEvent): void => {
        event.preventDefault();
        this.#inspectorSection = this.#inspectorSection === section ? 'content' : section;
        this.requestUpdate();
      }}
      @keydown=${(event: KeyboardEvent): void => {
        if (
          (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') ||
          event.altKey ||
          event.ctrlKey ||
          event.metaKey ||
          event.shiftKey ||
          !(event.currentTarget instanceof HTMLElement)
        )
          return;
        const summary = event.currentTarget;
        const next =
          (event.key === 'ArrowRight') !== (getComputedStyle(summary).direction === 'rtl');
        const rows = [
          ...(this.shadowRoot?.querySelectorAll<HTMLElement>(
            '.inspector-sections > details > summary',
          ) ?? []),
        ];
        const target = rows[(rows.indexOf(summary) + (next ? 1 : -1) + rows.length) % rows.length];
        event.preventDefault();
        target?.focus();
        if (!target?.parentElement?.hasAttribute('open')) target?.click();
      }}
    >
      ${label}
    </summary>`;
  }

  #columnPicker: ColumnPicker | undefined;

  #tracksEnabled(): boolean {
    const host = this.configuration?.session.hostCapabilities;
    return (
      !!host &&
      supportsStudioTracks(host) &&
      this.#permits('studio.command/set-tracks') &&
      this.#permits('studio.command/batch') &&
      ['compact', 'medium', 'expanded'].includes(this.activeViewport?.id ?? 'expanded')
    );
  }

  #chooseColumns(picker: ColumnPicker): void {
    const document = this.document;
    const selected = this.selectedNodeId;
    const viewport = this.activeViewport?.id;
    const session = this.#session;
    const current = (this.#columnPicker = {
      available: picker.available,
      choose: (widths: number[]) => {
        if (
          document === this.document &&
          session === this.#session &&
          selected === this.selectedNodeId &&
          viewport === this.activeViewport?.id &&
          this.#tracksEnabled() &&
          picker.available(widths.length)
        )
          picker.choose(widths);
      },
    });
    this.requestUpdate();
    void this.updateComplete.then(() => {
      if (this.#columnPicker === current)
        this.shadowRoot?.querySelector<HTMLDialogElement>('.layout-picker')?.showModal();
    });
  }

  #renderSectionColumns(node: BlueprintNode): TemplateResult[] {
    const advanced = this.#tracksEnabled();
    if (
      node.type !== block.section &&
      node.type !== block.columns &&
      !(advanced && node.type === block.stack)
    )
      return [];
    const catalog = this.#columnsCatalog();
    const definition = this.#findDefinition(node);
    if (!catalog || !definition) return [];
    const slot = node.type === block.stack ? 'items' : 'content';
    const content = node.slots[slot] ?? [];
    const rows =
      node.type === block.columns
        ? [node]
        : content.filter((child) => child.type === block.columns);
    const slots = catalog.columns.slots.find((slot) => slot.id === 'items');
    const stack = catalog.stack.slots.find((slot) => slot.id === 'items');
    const viewport = this.activeViewport;
    const document = this.document;
    const session = this.#session;
    const policy = this.configuration?.session;
    if (!document || !session || !slots || !policy) return [];
    const batchLimit = Math.min(100, policy.limits.maxCommandBatch);
    const slotLimit = Math.min(slots.maximum, policy.limits.maxChildrenPerSlot);
    const permitted = (target: BlueprintNode): boolean =>
      !target.authoring.requiredPermission ||
      policy.permissions.includes(target.authoring.requiredPermission);
    const movable = (target: BlueprintNode): boolean =>
      permitted(target) && Object.values(target.slots).every((children) => children.every(movable));
    const text = (key: StudioMessageKey, parameters?: Record<string, string>): string =>
      this.#text(key, parameters);
    const insertedRows = node.type === block.stack && !content.length ? 2 : 1;
    const canAddRow =
      advanced &&
      node.type !== block.columns &&
      permitted(node) &&
      insertedRows <= batchLimit &&
      content.length + insertedRows <=
        Math.min(
          policy.limits.maxChildrenPerSlot,
          definition.slots.find((entry) => entry.id === slot)?.maximum ?? 0,
        ) &&
      this.#canInsertAt(catalog.columns, slotEndDestination(node, slot));
    return (rows.length ? rows : [undefined]).map((row, index) => {
      if (row && this.#findDefinition(row) !== catalog.columns) return html``;
      const cells = row?.slots.items ?? [];
      const count = row ? this.#mapColumns(row, 'items') : 1;
      const canWrap =
        !row &&
        !!stack &&
        content.length < batchLimit &&
        content.length <= stack.maximum &&
        this.#canInsertAt(catalog.columns, {
          parentNodeId: node.id,
          position: 0,
          slot,
        }) &&
        (!content.length ||
          (this.#permits('studio.command/move-node') &&
            content.every(
              (child) =>
                stack.accepts.types.includes(child.type) &&
                movable(child) &&
                (session.mode !== 'hybrid' || !this.#subtreeContainsLockedNode(child)),
            )));
      const editable =
        permitted(row ?? node) &&
        this.#permits('studio.command/batch') &&
        (row ? this.#permits('studio.command/set-property') : canWrap);
      const canInsert =
        editable && (!row || this.#canInsertAt(catalog.stack, slotEndDestination(row, 'items')));
      const nextCount = row && cells.length < count ? count : Math.min(12, count + 1);
      const canSet = (value: number, append = false): boolean => {
        if (!editable || !Number.isInteger(value) || value < 1 || value > 12) return false;
        if (!row) return value <= slotLimit;
        const inserts = append ? 1 : Math.max(0, value - cells.length);
        return (
          (!inserts || canInsert) &&
          cells.length + inserts <= slotLimit &&
          inserts + Number(count !== value) <= batchLimit
        );
      };
      const current = row && columnPlan(row, viewport, count);
      const change = (
        across: number,
        append: boolean,
        plan?: StudioTrackPlan,
        newRow = false,
      ): void => {
        if (
          this.document !== document ||
          this.#session !== session ||
          !(newRow ? canAddRow && across <= slotLimit : canSet(across, append))
        )
          return;
        const taken = collectDocumentIds(document.roots);
        const operations = columnOperations({
          across,
          allocateId: (base) => this.#allocateNodeId(base, taken),
          append,
          catalog,
          previous: count,
          ...(plan ? { plan } : {}),
          newRow,
          row: newRow ? undefined : row,
          section: node,
          viewport,
          viewports: this.#orderedViewports(),
        });
        if (
          operations.length &&
          operations.length <= batchLimit &&
          this.#runShellCommand({
            ...this.#commandEnvelope(document, session),
            payload: { operations },
            type: 'studio.command/batch',
          })
        )
          this.#announce('studio.shell/columns-changed', { count: String(across) });
      };
      const destination = row && this.#slotDestination(row, 'items');
      return html`<section class="section-columns">
        ${rows.length > 1 ? html`<h3>${this.#text('studio.shell/columns-group', { number: String(index + 1) })}</h3>` : nothing}
        ${
          advanced
            ? html` <div class="layout-actions">
                <button
                  class="layout-change"
                  type="button"
                  ?disabled=${!editable}
                  @click=${(): void =>
                    this.#chooseColumns({
                      available: (value) =>
                        canSet(value) &&
                        (!row ||
                          Math.max(0, value - cells.length) + Number(value !== count) + 1 <=
                            batchLimit),
                      choose: (widths) =>
                        change(widths.length, false, {
                          widths,
                          ...(current?.reverse ? { reverse: true } : {}),
                        }),
                    })}
                >
                  ${builderIcon(block.columns)}
                  ${text(
                    row
                      ? 'studio.shell/layout-change'
                      : node.type === block.stack
                        ? 'studio.shell/layout-split'
                        : 'studio.shell/layout-add',
                  )}
                </button>
                ${
                  node.type !== block.columns && index === Math.max(0, rows.length - 1)
                    ? html` <button
                        class="layout-row"
                        type="button"
                        ?disabled=${!canAddRow}
                        @click=${(): void =>
                          this.#chooseColumns({
                            available: (value) => value <= slotLimit,
                            choose: (widths) => change(widths.length, false, { widths }, true),
                          })}
                      >
                        <span aria-hidden="true">+</span> ${text('studio.shell/layout-add-row')}
                      </button>`
                    : nothing
                }
              </div>`
            : nothing
        }
        <div class="column-controls">
          <label>
            <span
              >${this.#text('studio.shell/columns-per-row')}${viewport ? html`<br /><small>${referenceText(viewport.label)}</small>` : nothing}</span
            >
            <select
              class="column-count"
              ?disabled=${!editable}
              @change=${(event: Event): void => {
                const select = event.currentTarget as HTMLSelectElement;
                const next = Number(select.value);
                select.value = String(count);
                if (next !== count) change(next, false);
              }}
            >
              ${Array.from({ length: 12 }, (_, i) => i + 1).map(
                (value) => html`
                  <option value=${value} .selected=${count === value} ?disabled=${!canSet(value)}>
                    ${value}
                  </option>
                `,
              )}
            </select>
          </label>
          <button
            class="column-add"
            type="button"
            ?disabled=${!canSet(nextCount, true)}
            @click=${(): void => change(nextCount, true)}
          >
            <span aria-hidden="true">+</span> ${this.#text('studio.shell/columns-add')}
          </button>
        </div>
        ${
          advanced && editable && current && cells.length > 1
            ? renderTrackControls(current, text, (plan) => change(count, false, plan))
            : nothing
        }
        <p>
          ${row ? this.#text('studio.shell/columns-wrap') : content.length >= batchLimit ? this.#text('studio.shell/columns-full') : this.#text('studio.shell/columns-first')}
        </p>
        ${
          row
            ? html`
                ${advanced ? html`<p>${text('studio.shell/layout-hint')}</p>` : nothing}
                <div
                  class="column-cells"
                  data-columns=${count}
                  ${ref(columnMap(row, viewport, count))}
                >
                  ${cells.map((child, i) => {
                    const position = this.#text('studio.shell/columns-cell', {
                      number: String(i + 1),
                    });
                    const caption =
                      this.#mapCaption(child) ??
                      (child.type === block.stack ? undefined : this.#nodeLabel(child));
                    const label = caption ? `${position} · ${caption}` : position;
                    return html`<button
                      type="button"
                      class="inspector-item"
                      data-node-id=${child.id}
                      aria-label=${label}
                      title=${label}
                      @pointerenter=${(): void => {
                        this.hoveredNodeId = child.id;
                      }}
                      @pointerleave=${(): void => {
                        if (this.hoveredNodeId === child.id) this.hoveredNodeId = undefined;
                      }}
                      @click=${(): void => {
                        this.hoveredNodeId = undefined;
                        this.#drillIntoNode(child.id);
                      }}
                    >
                      ${count > 2 ? i + 1 : position}
                    </button>`;
                  })}
                </div>
                ${row === node && destination ? this.#renderAddButton('inspector-item-add', this.#text('studio.shell/add-block-into', { slot: referenceText(slots.label) }), destination, 'items', node.id) : nothing}
              `
            : nothing
        }
      </section>`;
    });
  }

  #cardGlyph(name: unknown): TemplateResult | typeof nothing {
    return isStudioCardIconName(name)
      ? svg`<svg class="builder-icon" aria-hidden="true" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d=${STUDIO_CARD_ICONS[name]}></path></svg>`
      : nothing;
  }

  #renderCardIcons(node: BlueprintNode): TemplateResult | typeof nothing {
    if (node.type !== block.card && node.type !== block.icon) return nothing;
    const icon = node.type === block.icon ? node : studioCardIcon(node);
    const definition = this.#activeDefinitions().find((entry) => entry.type === block.icon);
    const destination = { parentNodeId: node.id, slot: 'actions', position: 0 };
    if (!definition || (!icon && !this.#canInsertAt(definition, destination))) return nothing;
    const labels: Record<keyof typeof STUDIO_CARD_ICONS, string> = {
      'card-boxes': this.#text('studio.shell/card-boxes'),
      'card-cube': this.#text('studio.shell/card-cube'),
      'card-puzzle': this.#text('studio.shell/card-puzzle'),
      'card-code': this.#text('studio.shell/card-code'),
      'card-star': this.#text('studio.shell/card-star'),
      'card-heart': this.#text('studio.shell/card-heart'),
      'card-check': this.#text('studio.shell/card-check'),
      'card-globe': this.#text('studio.shell/card-globe'),
      'card-arrow': this.#text('studio.shell/card-arrow'),
    };
    const name = icon?.properties.name;
    const title = referenceText(definition.label);
    const none = this.#text('studio.shell/card-no-icon');
    return html`<section class="card-icons" aria-label=${title}>
      <div class="card-icon-title">
        <span>${title}</span
        ><small>${isStudioCardIconName(name) ? labels[name] : (name ?? none)}</small>
      </div>
      <div class="card-icon-choices">
        ${
          node.type === block.card
            ? html`<button
                type="button"
                aria-label=${none}
                title=${none}
                aria-pressed=${String(icon === undefined)}
                ?disabled=${icon !== undefined && !this.#canMutateNode(icon, 'studio.command/remove-node')}
                @click=${(): void => {
                  if (icon) this.#deleteNode(icon, true);
                }}
              >
                <svg
                  aria-hidden="true"
                  viewBox="0 0 24 24"
                  width="19"
                  height="19"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="1.5"
                >
                  <circle cx="12" cy="12" r="9"></circle>
                  <path d="M6 18 18 6"></path>
                </svg>
              </button>`
            : nothing
        }
        ${Object.entries(labels).map(
          ([value, label]) =>
            html`<button
              type="button"
              title=${label}
              aria-label=${label}
              aria-pressed=${String(name === value)}
              ?disabled=${icon !== undefined && !this.#permits('studio.command/set-property')}
              @click=${(): void => {
                if (value === name) return;
                if (icon) {
                  this.#setNodeProperty(icon, 'name', value, undefined);
                  return;
                }
                const document = this.document,
                  session = this.#session;
                if (!document || !session || !this.#canInsertAt(definition, destination)) return;
                if (
                  this.#runShellCommand({
                    ...this.#commandEnvelope(document, session),
                    payload: {
                      destination,
                      node: {
                        authoring: { mode: 'content' },
                        bindings: {},
                        id: this.#allocateNodeId('icon', collectDocumentIds(document.roots)),
                        properties: { name: value, decorative: true },
                        slots: {},
                        type: definition.type,
                        version: definition.version,
                      },
                    },
                    type: 'studio.command/insert-node',
                  })
                )
                  this.#announce('studio.shell/announce-inserted', { label: title });
              }}
            >
              ${this.#cardGlyph(value)}
            </button>`,
        )}
      </div>
    </section>`;
  }

  #renderInspectorItems(node: BlueprintNode): TemplateResult[] {
    const definition = this.#findDefinition(node);
    if (node.type === block.columns && definition && definition === this.#columnsCatalog()?.columns)
      return [];
    return levelSlots(node, definition).map(({ slot, children }) => {
      const declared = definition?.slots.find((entry) => entry.id === slot);
      const label = declared === undefined ? slot : referenceText(declared.label);
      const destination = this.#slotDestination(node, slot);
      const items = children.filter((child) => child !== studioCardIcon(node));
      const grid = node.type === block.grid && slot === 'items';
      const cards = grid && items.every((item) => item.type === block.card);
      return html`<section class="inspector-section inspector-items">
        <h3>
          ${slot === 'items' && declared === undefined ? this.#text('studio.shell/inspector-items') : label}
        </h3>
        <ul class="inspector-rows">
          ${items.map((child) => {
            const title = this.#mapCaption(child);
            const type = this.#nodeLabel(child);
            return html`<li>
              <button
                type="button"
                class="inspector-item"
                data-node-id=${child.id}
                @pointerenter=${(): void => {
                  this.hoveredNodeId = child.id;
                }}
                @pointerleave=${(): void => {
                  if (this.hoveredNodeId === child.id) this.hoveredNodeId = undefined;
                }}
                @click=${(): void => {
                  this.hoveredNodeId = undefined;
                  this.#drillIntoNode(child.id);
                }}
              >
                ${this.#cardGlyph(studioCardIcon(child)?.properties.name)}
                <span dir="auto">${title?.length ? title : type}</span>
                ${title && !cards ? html`<small>${type}</small>` : nothing}
                <span class="inspector-next" aria-hidden="true">›</span>
              </button>
            </li>`;
          })}
        </ul>
        ${
          destination === undefined
            ? nothing
            : this.#renderAddButton(
                'inspector-item-add',
                grid
                  ? this.#text('studio.shell/inspector-add-item')
                  : node.type === block.card && slot === 'actions'
                    ? this.#text('studio.shell/inspector-add-action')
                    : this.#text('studio.shell/add-block-into', { slot: label }),
                destination,
                slot,
                node.id,
              )
        }
        ${grid && items.length > 0 ? html`<button type="button" class="arrange-items" @click=${(): void => this.#openScope(node.id)}>${this.#text('studio.shell/grid-arrange')}</button>` : nothing}
      </section>`;
    });
  }

  #siteTrail: SiteView[] = [];
  #pageQuery = '';
  #pageOptionsOpen = false;
  #editSharedStyle: ((next: StudioSiteStyle) => void) | undefined;

  #siteLevel: StudioSiteTextPart = 'h1';
  #siteFrom: 'structure' | 'details' = 'structure';
  #siteReturn?: Element | null;
  #siteScroll = 0;
  #lastProfile: string | undefined;
  #region: { name: 'header' | 'footer'; editor: TemplateResult; invalid: boolean } | undefined;
  #applyingRegion = false;
  readonly #siteUpdated = (): void => {
    // A replacement from the host or a demo reset must retire the old workspace.
    if (!this.#applyingRegion) this.#region = undefined;
    if (!this.#region) this.#schedulePreview();
    this.requestUpdate();
  };

  #canBuildRegion(): boolean {
    return (
      this.#canEditSite() &&
      !this.localCanvasContext?.renderContext?.editingRegion &&
      this.siteDesign?.status !== 'saving' &&
      this.sessionMode === 'blueprint' &&
      (!this.configuration ||
        supportsStudioSiteRegions(this.configuration.session.hostCapabilities))
    );
  }

  #buildRegion(name: 'header' | 'footer'): void {
    if (!this.#canBuildRegion() || !this.siteDesign || !this.document || this.#region) return;
    const siteStyle = this.siteDesign.style;
    const roots = siteStyle[name === 'header' ? 'headerBlocks' : 'footerBlocks'] ?? [];
    delete siteStyle.headerBlocks;
    delete siteStyle.footerBlocks;
    // A region is shared by pages with different field slots. Give its detached
    // session Studio's portable revisions for only the core blocks the host admitted.
    const allowed = new Map(this.#activeDefinitions().map((block) => [block.type, block.version]));
    const blockDefinitions = this.#defaultDefinitions.filter(
      (block) => allowed.get(block.type) === block.version,
    );
    const blocks = blockDefinitions.map(({ type, version, revision }) => ({
      type,
      version,
      revision,
    }));
    const draft: BlueprintDocument = {
      ...this.document,
      status: 'draft',
      roots,
      dependencyLock: { ...this.document.dependencyLock, blocks },
    };
    delete draft.typography;
    const configuration = this.configuration && {
      ...this.configuration,
      session: {
        ...this.configuration.session,
        blocks,
        preview: { ...this.configuration.session.preview, enabled: false },
      },
      blockDefinitions,
    };
    const admittedPatterns = this.#activePatterns();
    const patterns = this.#defaultPatterns.filter(
      (pattern) =>
        admittedPatterns.some(
          (item) => item.id === pattern.id && item.owner.id === pattern.owner.id,
        ) &&
        pattern.blockDependencies.every(
          (dependency) => allowed.get(dependency.type) === dependency.version,
        ),
    );
    const context: StudioLocalCanvasContext = {
      ...this.localCanvasContext,
      renderContext: { ...this.localCanvasContext?.renderContext, editingRegion: name, siteStyle },
    };
    // Mount the standard editor with its own StudioSession. Keep this template
    // stable so subsequent host renders cannot replay the initial document.
    const stop = (event: Event) => event.stopPropagation();
    const editor = html`<kumwe-studio
      data-site-region=${name}
      .siteDesign=${this.siteDesign}
      ${ref((element) => {
        if (element instanceof KumweStudioElement)
          element.#editSharedStyle = (next) => this.#editRegion(next);
      })}
      .configuration=${configuration}
      .document=${draft}
      .localCanvasContext=${context}
      .entryValues=${this.entryValues}
      .authoringControlRegistry=${this.authoringControlRegistry}
      .contentModel=${this.contentModel}
      .messages=${this.messages}
      .patterns=${patterns}
      .resourceSearchService=${this.resourceSearchService}
      .designControls=${this.#activeDesignControls()}
      .viewports=${this.#orderedViewports()}
      .inspectorMode=${'blueprint'}
      @studio-document-change=${this.#changeRegion}
      @studio-insert-request=${stop}
      @studio-selection-change=${stop}
      @studio-dirty-changed=${stop}
      @studio-viewport-change=${stop}
      @studio-scoped-style-change=${stop}
    ></kumwe-studio>`;
    this.#region = { name, editor, invalid: false };
    this.requestUpdate();
    void this.updateComplete.then(() =>
      this.shadowRoot?.querySelector<HTMLElement>('.region-heading')?.focus(),
    );
  }

  readonly #changeRegion = (event: CustomEvent<StudioDocumentChangeDetail>): void => {
    event.stopPropagation();
    const region = this.#region;
    const design = this.siteDesign;
    if (!region || !design || !this.#canBuildRegion()) return;
    const next = design.style;
    const key = region.name === 'header' ? 'headerBlocks' : 'footerBlocks';
    const roots = event.detail.document.roots;
    if (roots.length) next[key] = roots;
    else Reflect.deleteProperty(next, key);
    this.#editRegion(next);
  };

  // An edit through the shared controls must not replace the nested session.
  // Updates originating outside this editor still invalidate the session.
  #editRegion(next: StudioSiteStyle): void {
    const region = this.#region;
    if (!region || !this.siteDesign || !this.#canBuildRegion()) return;
    this.#applyingRegion = true;
    try {
      this.siteDesign.edit(next);
      region.invalid = false;
    } catch {
      region.invalid = true;
    } finally {
      this.#applyingRegion = false;
      this.requestUpdate();
    }
  }

  #finishRegion(): void {
    const name = this.#region?.name;
    this.#region = undefined;
    this.#schedulePreview();
    this.requestUpdate();
    void this.updateComplete.then(() => {
      this.refreshPreviewGeometry();
      const origin = this.shadowRoot?.querySelector<HTMLElement>(`[data-build-region="${name}"]`);
      (origin ?? this.shadowRoot?.querySelector<HTMLElement>('main.canvas'))?.focus({
        preventScroll: true,
      });
      if (name)
        void this.#localCanvas?.ready.then(() => {
          if (!this.#region) this.#localCanvas?.revealRegion(name);
        });
    });
  }

  #renderRegion(): TemplateResult | typeof nothing {
    const region = this.#region;
    if (!region) return nothing;
    const title = this.#text(
      region.name === 'footer'
        ? 'studio.shell/site-control-bottom'
        : 'studio.shell/site-control-top',
    );
    return html`<section class="region-workspace" aria-label=${title}>
      <div class="region-toolbar">
        <h2 tabindex="-1" class="region-heading">${builderIcon('layout')}${title}</h2>
        <span>${this.#text('studio.shell/region-guide')}</span>
        <button type="button" data-region-done @click=${this.#finishRegion}>
          ${this.#text(region.invalid ? 'studio.shell/region-discard' : this.siteView === 'layout' ? 'studio.shell/panel-back-to' : 'studio.shell/region-done', { label: this.#text('studio.shell/site-layout') })}
        </button>
      </div>
      ${region.invalid ? html`<p role="alert">${this.#text('studio.shell/region-invalid')}</p>` : nothing}
      ${guard([region], () => region.editor)}
    </section>`;
  }

  #siteSupported(): boolean {
    return (
      !this.configuration || supportsStudioSiteStyle(this.configuration.session.hostCapabilities)
    );
  }

  #profile(): StudioSiteStyle | undefined {
    if (!this.#siteSupported()) return undefined;
    return (
      this.siteDesign?.style ??
      this.theme?.siteStyle ??
      this.localCanvasContext?.renderContext?.siteStyle
    );
  }

  #canEditSite(): boolean {
    return (
      !!this.siteDesign &&
      this.#siteSupported() &&
      (this.#usesLocalCanvas() || (this.#previewCapabilityAvailable() && !!this.previewBinding)) &&
      (!this.inspectorMode || this.inspectorMode === 'blueprint') &&
      !this.#isReadOnly()
    );
  }

  #textSiteOptions(part: keyof StudioTypography) {
    const site = this.#profile();
    const baseFont = this.siteDesign?.baseFont;
    return {
      ...(site ? { site, baseColor: this.siteDesign?.baseColors?.[part] } : {}),
      ...(baseFont ? { baseFont } : {}),
      ...(this.#canEditSite()
        ? {
            onSite: (level: StudioSiteTextPart) => {
              this.#siteLevel = level;
              this.#openSite('typography');
            },
          }
        : {}),
    };
  }

  #openSite(view: SiteView): void {
    if (!this.#canEditSite()) return;
    if (view === 'pages') this.#pageQuery = '';
    if (view === 'templates') {
      this.siteView = undefined;
      this.panelView = 'structure';
      this.libraryQuery = '';
      this.#filterLibrary('patterns');
      this.libraryOpen = true;
      this.activePane = 'library';
      this.#expandLibrary();
      void this.updateComplete.then(() =>
        this.shadowRoot?.querySelector<HTMLElement>('.library-search input')?.focus(),
      );
      return;
    }
    if (!this.siteView) {
      this.#siteFrom = this.panelView;
      this.#siteReturn = this.#shadowActiveElement();
      this.#siteScroll =
        this.shadowRoot?.querySelector(
          this.panelView === 'details' ? 'aside.inspector' : 'aside.outline',
        )?.scrollTop ?? 0;
      this.#siteTrail = [];
    } else {
      const index = this.#siteTrail.indexOf(view);
      if (index < 0) this.#siteTrail.push(this.siteView);
      else this.#siteTrail.length = index;
    }
    this.panelView = 'details';
    if (this.activePane === 'outline' || this.#sheetsActive()) this.activePane = 'inspector';
    this.#sidebarHidden = false;
    this.siteView = view;
    void this.updateComplete.then(() => {
      this.shadowRoot?.querySelector<HTMLElement>('.site-head h2')?.focus({ preventScroll: true });
      this.#revealSiteRegion();
    });
  }

  #leaveSite(exit = false): void {
    const previous = this.siteView;
    this.#returning = true;
    this.siteView = exit ? undefined : this.#siteTrail.pop();
    if (!this.siteView) {
      this.panelView = this.#siteFrom;
      if (this.panelView === 'structure' && this.activePane === 'inspector')
        this.activePane = 'outline';
    }
    void this.updateComplete.then(() => {
      const panel = this.shadowRoot?.querySelector<HTMLElement>(
        this.panelView === 'structure' ? 'aside.outline' : 'aside.inspector',
      );
      if (!panel) return;
      panel.scrollTop = this.siteView ? 0 : this.#siteScroll;
      const target = this.siteView
        ? panel.querySelector<HTMLElement>(
            previous === 'typography' && this.siteView === 'pages'
              ? '.edit-global-type'
              : `[data-site-open="${previous}"]`,
          )
        : this.#siteReturn;
      (target instanceof HTMLElement && panel.contains(target) ? target : panel).focus({
        preventScroll: true,
      });
      if (this.siteView) target?.scrollIntoView({ block: 'nearest' });
    });
  }

  #sitePanel(): TemplateResult | typeof nothing {
    const design = this.siteDesign;
    if (!this.siteView || !design || !this.#canEditSite()) return nothing;
    return renderSitePanel({
      design,
      view: this.siteView,
      parent: this.#siteTrail.at(-1),
      buildRegion: this.#canBuildRegion() ? (region) => this.#buildRegion(region) : undefined,
      level: this.#siteLevel,
      message: (key, params) => this.#text(key, params),
      back: () => this.#leaveSite(),
      exit: () => this.#leaveSite(true),
      open: (view) => this.#openSite(view),
      onLevel: (level) => {
        this.#siteLevel = level;
        this.requestUpdate();
      },
      templates: this.#activePatterns().length > 0,
      pageOptions:
        this.siteView === 'pages' || this.siteView === 'website' ? this.#pageOptions() : nothing,
      query: this.#pageQuery,
      search: (query) => {
        this.#pageQuery = query;
        this.requestUpdate();
      },
      region: this.localCanvasContext?.renderContext?.editingRegion,
      edit: this.#editSharedStyle,
      report: (key) => this.#announce(key),
    });
  }

  #siteLaunch(): TemplateResult | typeof nothing {
    if (!this.#canEditSite()) return nothing;
    const region = this.localCanvasContext?.renderContext?.editingRegion;
    const link = (view: SiteView, key: StudioMessageKey) =>
      html`<button type="button" data-site-open=${view} @click=${() => this.#openSite(view)}>
        ${view === 'website' ? builderIcon('website') : nothing}${this.#text(key)}
        ${view === 'website' ? builderIcon('next') : nothing}
      </button>`;
    return html`<div class="site-launch">
      ${
        region
          ? html`${link(region === 'header' ? 'headerStyle' : 'footerStyle', 'studio.shell/site-control-chrome')}
            ${link('menus', 'studio.shell/site-menus')}`
          : link('website', 'studio.shell/site-website')
      }
    </div>`;
  }

  #pageStylePart: keyof StudioTypography = 'heading';
  #pageOptions(): TemplateResult | typeof nothing {
    if (
      (this.inspectorMode && this.inspectorMode !== 'blueprint') ||
      this.localCanvasContext?.renderContext?.editingRegion ||
      !this.#permits('studio.command/set-page-typography') ||
      (this.configuration &&
        !supportsStudioPageTypography(this.configuration.session.hostCapabilities))
    )
      return nothing;
    return html`<details class="page-options" ?open=${this.#pageOptionsOpen}>
      <summary
        @click=${(event: Event) => {
          event.preventDefault();
          this.#pageOptionsOpen = !this.#pageOptionsOpen;
          this.requestUpdate();
        }}
      >
        ${this.#text('studio.shell/page-only')}
      </summary>
      ${this.#pageOptionsOpen ? this.#renderPageStyles() : nothing}
    </details>`;
  }

  #renderPageStyles(): TemplateResult | typeof nothing {
    const part = this.#pageStylePart;
    return renderTextStyle({
      ...this.#textSiteOptions(part),
      page: this.document?.typography,
      parts: ['heading', 'body'],
      part,
      disabled: this.#isReadOnly() || !this.#permits('studio.command/set-page-typography'),
      message: (key) => this.#text(key as StudioMessageKey),
      onPart: (target) => {
        this.#pageStylePart = target;
        this.requestUpdate();
      },
      onChange: (style) => {
        const document = this.document,
          session = this.#session;
        if (
          !document ||
          !session ||
          this.#isReadOnly() ||
          !this.#permits('studio.command/set-page-typography')
        )
          return;
        const typography = { ...document.typography };
        if (Object.keys(style).length) typography[part] = style;
        else Reflect.deleteProperty(typography, part);
        if (
          this.#runShellCommand({
            ...this.#commandEnvelope(document, session),
            type: 'studio.command/set-page-typography',
            payload: Object.keys(typography).length ? { typography } : {},
          })
        )
          this.#announce('studio.shell/page-styles-updated');
      },
    });
  }

  #renderInspector(node: BlueprintNode): TemplateResult {
    const readOnly = this.#isReadOnly();
    const propertiesDisabled = !this.#permits('studio.command/set-property');
    const bindingsDisabled = !this.#permits('studio.command/set-binding');
    const definition = this.#findDefinition(node);
    // Property-only contributed blocks keep their typed fields up front.
    const propertiesAreContent = !definition?.ports.length && !definition?.slots.length;
    const properties = this.#renderScalarProperties(node, propertiesDisabled);
    const projected =
      this.#bindingProjection?.nodes.some(
        (entry) => entry.nodeId === node.id && entry.ports.length > 0,
      ) === true;
    const bindings = this.#renderInspectorBindings(node, bindingsDisabled);
    const parts =
      definition &&
      (!this.configuration || supportsStudioTypography(this.configuration.session.hostCapabilities))
        ? studioTextParts(node.type)
        : [];
    const part = parts.includes(this.#stylePart) ? this.#stylePart : parts[0];
    return html`
      <h3 class="inspector-selection">${this.#nodeLabel(node)}</h3>
      ${readOnly ? html`<p class="hint inspector-read-only">${this.#text('studio.shell/inspector-read-only')}</p>` : nothing}
      <div class="inspector-sections">
        <details class="inspector-content" ?open=${this.#inspectorSection === 'content'}>
          ${this.#inspectorSummary('content')}
          ${
            part
              ? html`<button
                  class="text-style-link"
                  type="button"
                  @click=${(): void => {
                    this.#inspectorSection = 'settings';
                    this.requestUpdate();
                    void this.updateComplete.then(() =>
                      this.shadowRoot
                        ?.querySelector<HTMLElement>('.inspector-settings .text-style h3')
                        ?.focus(),
                    );
                  }}
                >
                  <span aria-hidden="true">Aa</span
                  >${this.#text('studio.shell/text-style-link')}<span
                    class="inspector-next"
                    aria-hidden="true"
                    >›</span
                  >
                </button>`
              : nothing
          }
          ${this.#renderCardIcons(node)} ${this.#renderSectionColumns(node)}
          ${this.#renderScalarPorts(node, readOnly)}
          ${this.#renderInspectorAuthoringControls(node, readOnly)}
          ${this.#renderInspectorResourceBindings(node, bindingsDisabled)}
          ${propertiesAreContent ? properties : nothing} ${this.#renderInspectorItems(node)}
          ${
            projected
              ? html`<button
                  type="button"
                  class="inspector-dynamic"
                  @click=${(): void => {
                    this.#inspectorSection = 'advanced';
                    this.requestUpdate();
                    void this.updateComplete.then(() => {
                      this.shadowRoot
                        ?.querySelector<HTMLElement>('.inspector-advanced[open] > summary')
                        ?.focus();
                    });
                  }}
                >
                  ${builderIcon('link')}${this.#text('studio.shell/inspector-dynamic')}<span
                    class="inspector-next"
                    aria-hidden="true"
                    >›</span
                  >
                </button>`
              : nothing
          }
          ${this.#renderSelectionActions(node)}
        </details>
        <details class="inspector-settings" ?open=${this.#inspectorSection === 'settings'}>
          ${this.#inspectorSummary('settings')}
          ${
            part
              ? renderTextStyle({
                  ...this.#textSiteOptions(part),
                  node,
                  page: this.document?.typography,
                  parts,
                  part,
                  disabled: readOnly || !this.#permits('studio.command/set-typography'),
                  message: (key) => this.#text(key as StudioMessageKey),
                  onPart: (value) => {
                    this.#stylePart = value;
                    this.requestUpdate();
                  },
                  onChange: (style) => {
                    const document = this.document,
                      session = this.#session;
                    if (!document || !session || !this.#permits('studio.command/set-typography'))
                      return;
                    const typography = { ...node.typography };
                    if (Object.keys(style).length) typography[part] = style;
                    else Reflect.deleteProperty(typography, part);
                    if (
                      this.#runShellCommand({
                        ...this.#commandEnvelope(document, session),
                        payload: {
                          nodeId: node.id,
                          ...(Object.keys(typography).length ? { typography } : {}),
                        },
                        type: 'studio.command/set-typography',
                      })
                    )
                      this.#announce('studio.shell/text-style-updated');
                  },
                })
              : nothing
          }
          ${propertiesAreContent ? nothing : properties}
          ${this.#renderAnimation(node, definition, propertiesDisabled)}
          ${this.#renderInspectorRecipes(node, !this.#permits('studio.command/batch'))}
          ${this.#renderInspectorDesign(node, propertiesDisabled)}
          ${this.#sizeRoleVocabulary() === undefined ? nothing : this.#renderInspectorLayout(node, !this.#permits('studio.command/set-size-role'))}
        </details>
        <details class="inspector-advanced" ?open=${this.#inspectorSection === 'advanced'}>
          ${this.#inspectorSummary('advanced')} ${projected ? bindings : nothing}
          ${
            this.#sizeRoleVocabulary() === undefined
              ? html`<details class="inspector-sizing inspector-technical">
                  <summary>${this.#text('studio.shell/size-roles')}</summary>
                  ${this.#renderInspectorLayout(node, !this.#permits('studio.command/set-size-role'))}
                </details>`
              : nothing
          }
          <details class="inspector-technical">
            <summary>${this.#text('studio.shell/inspector-technical')}</summary>
            ${projected && this.contentModel ? html`<p class="hint inspector-binding-model">${this.#text('studio.shell/inspector-binding-model', { model: `${this.contentModel.id}@${this.contentModel.version}#${this.contentModel.revision}` })}</p>` : nothing}
            <dl>
              <div>
                <dt>${this.#text('studio.shell/inspector-identifier')}</dt>
                <dd>${node.id}</dd>
              </div>
              <div>
                <dt>${this.#text('studio.shell/inspector-type')}</dt>
                <dd>${node.type}@${node.version}</dd>
              </div>
            </dl>
            <p class="hint">${this.#text('studio.shell/inspector-hint')}</p>
            ${this.#renderInspectorProperties(node, propertiesDisabled)}
            ${projected ? nothing : bindings}
          </details>
          ${
            this.activeViewport === undefined
              ? nothing
              : html`<details class="inspector-technical">
                  <summary>${this.#text('studio.shell/inspector-devices')}</summary>
                  <p class="hint">${this.#text('studio.shell/inspector-devices-help')}</p>
                  ${this.#renderInspectorOverrides(node, propertiesDisabled)}
                </details>`
          }
        </details>
      </div>
    `;
  }

  #renderScalarProperties(node: BlueprintNode, readOnly: boolean): TemplateResult {
    const definition = this.#findDefinition(node);
    const properties = definition?.propertySchema.properties;
    const registry = this.authoringControlRegistry ?? this.#defaultAuthoringControlRegistry;
    const schemaMap =
      properties !== null && typeof properties === 'object' && !Array.isArray(properties)
        ? properties
        : {};
    const designControls = this.#activeDesignControls();
    const local = this.#builderControls();
    const count = this.#mapColumns(node, 'items');
    const viewport = this.activeViewport;
    const gridViewport =
      viewport ??
      (node.responsive?.columns
        ? STUDIO_LOCAL_CANVAS_VIEWPORTS.find((view) => view.id === 'expanded')
        : undefined);
    return html`<section class="scalar-properties">
      ${
        node.type === block.grid && definition
          ? html`<label class="scalar-control" data-scalar-key="property:columns">
              <span
                >${this.#text('studio.shell/grid-across')}${viewport ? html` · ${referenceText(viewport.label)}` : nothing}</span
              >
              <select
                class="grid-count"
                ?disabled=${readOnly}
                @change=${(event: Event): void => {
                  const field = event.currentTarget;
                  if (readOnly || !(field instanceof HTMLSelectElement)) return;
                  const columns = Number(field.value);
                  field.value = String(count);
                  if (
                    columns !== count &&
                    Number.isInteger(columns) &&
                    columns >= 1 &&
                    columns <= 12
                  ) {
                    this.#setNodeProperty(
                      node,
                      'columns',
                      columns,
                      gridViewport &&
                        (!gridViewport.base ||
                          node.responsive?.columns?.[gridViewport.id] !== undefined)
                        ? gridViewport
                        : undefined,
                    );
                  }
                }}
              >
                ${Array.from({ length: 12 }, (_, i) => html`<option value=${i + 1} .selected=${count === i + 1}>${i + 1}</option>`)}
              </select>
            </label>`
          : nothing
      }
      ${(definition?.propertyControls ?? [])
        .filter((metadata) => !registry.supports(metadata.control))
        .map((metadata) => {
          // Use the host's choices when a matching theme control already exists.
          if (
            definition?.themeControls.some(
              (id) =>
                metadata.control === `studio.control/${id}` &&
                designControls?.some((control) => control.id === id),
            )
          )
            return nothing;
          if (
            local &&
            metadata.property === 'collapse' &&
            (node.type === block.grid || node.type === block.columns)
          )
            return nothing;
          if (node.type === block.image && metadata.property === 'fit') {
            const source = node.bindings.asset?.source;
            const asset =
              source?.kind === 'static-value'
                ? source.value
                : source?.kind === 'entry-field'
                  ? this.entryValues?.read(source.fieldPath)
                  : undefined;
            const intent =
              asset && typeof asset === 'object' && !Array.isArray(asset)
                ? asset.renditionIntent
                : undefined;
            if (
              intent &&
              typeof intent === 'object' &&
              !Array.isArray(intent) &&
              intent.fit !== undefined
            )
              return nothing;
          }
          const schema = schemaMap[metadata.property];
          if (!isScalarControlSchema(schema)) return nothing;
          // Semantic HTML (for example h1 versus h2) is shared across breakpoints.
          const responsive =
            !local ||
            !isCoreProductionBlockType(node.type) ||
            [
              'alignment',
              'spacing',
              'direction',
              'visibility',
              'appearance',
              'tone',
              'style',
              'size',
              'theme',
              'aspect-ratio',
              'display-mode',
              'show-line-numbers',
              'fit',
              'columns',
            ].includes(metadata.property);
          const target =
            responsive &&
            viewport &&
            (!viewport.base || node.responsive?.[metadata.property]?.[viewport.id] !== undefined)
              ? viewport
              : undefined;
          const value = target
            ? (node.responsive?.[metadata.property]?.[target.id] ??
              node.properties[metadata.property])
            : node.properties[metadata.property];
          const headingLevel =
            node.type === block.heading &&
            metadata.property === 'level' &&
            schema.type === 'integer' &&
            schema.minimum === 1 &&
            schema.maximum === 6;
          return renderScalarControl({
            key: 'property:' + metadata.property,
            label:
              metadata.label === undefined
                ? headingLevel
                  ? this.#text('studio.shell/heading-level')
                  : metadata.property === 'direction' && node.type === block.stack
                    ? this.#text('studio.shell/stack-flow')
                    : metadata.property
                        .replaceAll('-', ' ')
                        .replace(/^./, (first) => first.toUpperCase())
                : referenceText(metadata.label),
            ...(node.type === block.stack && metadata.property === 'direction'
              ? {
                  optionLabel: (item: JsonValue) =>
                    item === 'inline'
                      ? this.#text('studio.shell/stack-inline')
                      : this.#text('studio.shell/stack-block'),
                }
              : {}),
            schema: headingLevel ? { ...schema, enum: [1, 2, 3, 4, 5, 6] } : schema,
            value,
            readOnly,
            onChange: (next) => {
              this.#setNodeProperty(node, metadata.property, next, target);
            },
          });
        })}
    </section>`;
  }

  #renderScalarPorts(node: BlueprintNode, readOnly: boolean): TemplateResult {
    return html`<section class="scalar-ports">
      ${(this.#findDefinition(node)?.ports ?? []).map((port) => {
        const control = port.authoring?.control;
        if (
          port.multiple ||
          ![
            'studio.control/single-line-text',
            'studio.control/multi-line-text',
            'studio.control/switch',
            'studio.control/number',
            'studio.control/integer',
          ].includes(control ?? '')
        )
          return nothing;
        const binding = node.bindings[port.id];
        const entry = binding?.source.kind === 'entry-field' ? binding.source : undefined;
        const editableEntry = entry !== undefined && this.#canEditEntryField(entry.fieldPath);
        const value = entry
          ? this.entryValues?.read(entry.fieldPath)
          : binding?.source.kind === 'static-value'
            ? binding.source.value
            : undefined;
        const schema: JsonSchema = {
          type:
            port.valueType === 'boolean'
              ? 'boolean'
              : port.valueType === 'integer'
                ? 'integer'
                : port.valueType === 'number'
                  ? 'number'
                  : 'string',
        };
        return renderScalarControl({
          key: 'port:' + port.id,
          label: referenceText(port.label),
          schema,
          value,
          multiline: control === 'studio.control/multi-line-text',
          readOnly:
            readOnly ||
            port.authoring?.readOnly === true ||
            (binding !== undefined && binding.source.kind !== 'static-value' && !editableEntry) ||
            (!entry && !this.#permits('studio.command/set-binding')),
          onChange: (next) => {
            this.#setAuthoringPortValue(node, port.id, next);
          },
        });
      })}
    </section>`;
  }

  #canEditEntryField(path: readonly LocalName[]): boolean {
    if (
      this.localCanvasContext?.renderContext?.editingRegion ||
      this.entryValues === undefined ||
      this.#isReadOnly()
    )
      return false;
    let fields = this.contentModel?.fields;
    let field: FieldDefinition | undefined;
    for (const id of path) {
      field = fields?.find((candidate) => candidate.id === id);
      if (
        field === undefined ||
        field.authoring?.readOnly === true ||
        field.authoring?.hidden === true
      )
        return false;
      fields = field.fields;
    }
    return field !== undefined;
  }

  /**
   * Studio-owned custom fields are rendered as stable holders and mounted in
   * `updated()`. The imperative editor/library lifecycle therefore remains
   * behind the authoring registry instead of becoming part of Lit templates or
   * the public shell contract.
   */
  #renderInspectorAuthoringControls(
    node: BlueprintNode,
    readOnly: boolean,
  ): TemplateResult | typeof nothing {
    const targets = this.#inspectorAuthoringTargets(node, readOnly);
    if (targets.length === 0) return nothing;
    return html`
      <section class="inspector-section inspector-authoring" aria-label="Studio authoring controls">
        <h3 class="visually-hidden">Authoring</h3>
        <ul class="inspector-rows">
          ${targets.map(
            (target) => html`
              <li
                class="inspector-authoring-row"
                data-authoring-kind=${target.kind}
                data-authoring-name=${target.name}
              >
                <span class="inspector-name">${target.label}</span>
                <div
                  class="inspector-authoring-control"
                  ?data-optional-media=${node.type === block.card && target.kind === 'port' && target.name === 'media'}
                  data-media-fit=${node.type === block.image ? (node.properties.fit ?? 'cover') : nothing}
                  ?data-media-source-only=${target.control === STUDIO_AUTHORING_CONTROL_IDS.mediaReference && node.type !== block.card && node.type !== block.image && node.type !== block.cover}
                  ?data-media-background=${node.type === block.cover}
                  data-authoring-key=${target.key}
                  data-authoring-control=${target.control}
                ></div>
              </li>
            `,
          )}
        </ul>
      </section>
    `;
  }

  #inspectorAuthoringTargets(node: BlueprintNode, readOnly: boolean): InspectorAuthoringTarget[] {
    const definition = this.#findDefinition(node);
    if (definition === undefined) return [];
    const registry = this.authoringControlRegistry ?? this.#defaultAuthoringControlRegistry;
    const targets: InspectorAuthoringTarget[] = [];
    for (const propertyControl of definition.propertyControls ?? []) {
      if (!registry.supports(propertyControl.control)) continue;
      if (
        this.localCanvasContext?.renderContext?.editingRegion &&
        propertyControl.control === STUDIO_AUTHORING_CONTROL_IDS.scopedCss
      )
        continue;
      const value =
        propertyControl.control === STUDIO_AUTHORING_CONTROL_IDS.scopedCss
          ? defaultAuthoringControlValue(propertyControl.control)
          : (node.properties[propertyControl.property] ??
            (isStudioAuthoringControlId(propertyControl.control)
              ? defaultAuthoringControlValue(propertyControl.control)
              : undefined));
      targets.push({
        control: propertyControl.control,
        key: `${node.id}:property:${propertyControl.property}`,
        kind: 'property',
        label:
          propertyControl.label === undefined
            ? propertyControl.help === undefined
              ? propertyControl.property
              : referenceText(propertyControl.help)
            : referenceText(propertyControl.label),
        name: propertyControl.property,
        nodeId: node.id,
        readOnly,
        value,
      });
    }
    for (const port of definition.ports) {
      const metadata = port.authoring;
      if (metadata?.control === undefined || !registry.supports(metadata.control)) {
        continue;
      }
      const binding = node.bindings[port.id];
      const value =
        binding?.source.kind === 'entry-field' && this.entryValues !== undefined
          ? this.entryValues.read(binding.source.fieldPath)
          : binding?.source.kind === 'static-value'
            ? binding.source.value
            : isStudioAuthoringControlId(metadata.control)
              ? defaultAuthoringControlValue(metadata.control)
              : undefined;
      targets.push({
        ...(binding === undefined ? {} : { binding }),
        control: metadata.control,
        key: `${node.id}:port:${port.id}`,
        kind: 'port',
        label: referenceText(port.label) || port.id,
        name: port.id,
        nodeId: node.id,
        ...(metadata.profile === undefined ? {} : { profile: metadata.profile }),
        readOnly:
          readOnly ||
          metadata.readOnly === true ||
          (binding !== undefined &&
            binding.source.kind !== 'static-value' &&
            !(
              binding.source.kind === 'entry-field' &&
              this.#canEditEntryField(binding.source.fieldPath)
            )),
        value:
          value === undefined && metadata.control === STUDIO_AUTHORING_CONTROL_IDS.richText
            ? defaultAuthoringControlValue(metadata.control)
            : value,
      });
    }
    return targets;
  }

  async #synchronizeAuthoringControls(): Promise<void> {
    if (!this.isConnected || this.shadowRoot === null) {
      this.#destroyAuthoringControls();
      return;
    }
    const node =
      this.document === undefined || this.selectedNodeId === undefined
        ? undefined
        : this.#currentInspectorNode(this.selectedNodeId);
    const targets =
      node === undefined ? [] : this.#inspectorAuthoringTargets(node, this.#isReadOnly());
    const holders = new Map<string, HTMLElement>();
    for (const holder of this.shadowRoot.querySelectorAll<HTMLElement>('[data-authoring-key]')) {
      const key = holder.dataset.authoringKey;
      if (key !== undefined) holders.set(key, holder);
    }
    const expected = new Set(targets.map((target) => target.key));
    for (const [key, mounted] of this.#authoringControls) {
      if (!expected.has(key) || holders.get(key) !== mounted.holder) {
        this.#destroyAuthoringControl(key, mounted);
      }
    }
    for (const key of [...this.#authoringDiagnostics.keys()]) {
      if (!expected.has(key)) this.#authoringDiagnostics.delete(key);
    }

    const registry = this.authoringControlRegistry ?? this.#defaultAuthoringControlRegistry;
    for (const target of targets) {
      const holder = holders.get(target.key);
      if (holder === undefined) continue;
      const signature = authoringTargetSignature(target);
      const mounted = this.#authoringControls.get(target.key);
      if (mounted?.holder === holder && mounted.signature === signature) continue;
      const restoreFocus =
        mounted !== undefined &&
        this.shadowRoot.activeElement !== null &&
        mounted.holder.contains(this.shadowRoot.activeElement);
      if (mounted !== undefined) this.#destroyAuthoringControl(target.key, mounted);
      holder.replaceChildren();
      try {
        const options: StudioAuthoringControlOptions = {
          ...(target.binding === undefined ? {} : { binding: target.binding }),
          holder,
          onChange: (change): void => {
            this.#acceptAuthoringControlChange(target, change);
          },
          ...(target.profile === undefined ? {} : { profile: target.profile }),
          readOnly: target.readOnly,
          usage: 'studio.media/content',
          value: structuredClone(target.value),
        };
        const handle = await registry.mount(target.control, options);
        const currentNode = this.#currentInspectorNode(target.nodeId);
        const currentTarget = currentNode
          ? this.#inspectorAuthoringTargets(currentNode, this.#isReadOnly()).find(
              (candidate) => candidate.key === target.key,
            )
          : undefined;
        if (
          !holder.isConnected ||
          currentTarget === undefined ||
          authoringTargetSignature(currentTarget) !== signature
        ) {
          handle.destroy();
          continue;
        }
        this.#authoringControls.set(target.key, { handle, holder, signature });
        this.#setAuthoringDiagnostic(target.key, undefined);
        if (restoreFocus) handle.focus();
      } catch (error) {
        if (error instanceof MediaServicesRequiredError) {
          holder.textContent = this.#text('studio.shell/media-service-required');
          this.#setAuthoringDiagnostic(target.key, undefined);
          continue;
        }
        holder.replaceChildren(
          document.createTextNode(
            error instanceof Error
              ? `Control unavailable: ${error.message}`
              : 'Control unavailable.',
          ),
        );
        this.#setAuthoringDiagnostic(target.key, {
          code: 'studio.authoring/control-unavailable',
          location: { nodeId: target.nodeId },
          message: {
            defaultMessage: `The ${target.label} authoring control is unavailable.`,
            key: 'studio.authoring/control-unavailable',
          },
          parameters: { control: target.control, name: target.name },
          severity: 'error',
        });
      }
    }
  }

  #acceptAuthoringControlChange(
    target: InspectorAuthoringTarget,
    change: StudioAuthoringControlChange,
  ): void {
    const node = this.#currentInspectorNode(target.nodeId);
    if (node === undefined || target.readOnly) return;
    if (!change.valid) {
      this.#setAuthoringDiagnostic(target.key, {
        code: 'studio.authoring/invalid-control-value',
        location: { nodeId: node.id },
        message: {
          defaultMessage: `${target.label} contains an invalid value.`,
          key: 'studio.authoring/invalid-control-value',
        },
        parameters: { control: target.control, name: target.name },
        severity: 'error',
      });
      return;
    }
    let applied: boolean;
    if (target.kind === 'property') {
      const value = toJsonValue(change.value);
      if (value === undefined) {
        this.#setAuthoringValueDiagnostic(target, node.id);
        return;
      }
      if (target.control === STUDIO_AUTHORING_CONTROL_IDS.scopedCss) {
        this.dispatchEvent(
          new CustomEvent<StudioScopedStyleChangeDetail>('studio-scoped-style-change', {
            bubbles: true,
            composed: true,
            detail: { nodeId: node.id, value },
          }),
        );
        applied = true;
      } else {
        applied = this.#setNodeProperty(node, target.name, value, undefined);
      }
    } else {
      applied = this.#setAuthoringPortValue(node, target.name, change.value);
    }
    if (!applied) return;
    this.#setAuthoringDiagnostic(target.key, undefined);
    const current = this.#currentInspectorNode(node.id);
    const updatedTarget = current
      ? this.#inspectorAuthoringTargets(current, this.#isReadOnly()).find(
          (candidate) => candidate.key === target.key,
        )
      : undefined;
    const mounted = this.#authoringControls.get(target.key);
    if (mounted !== undefined && updatedTarget !== undefined) {
      mounted.signature = authoringTargetSignature(updatedTarget);
    }
  }

  #setAuthoringPortValue(node: BlueprintNode, port: string, input: unknown): boolean {
    const current = node.bindings[port];
    if (current?.source.kind === 'entry-field') {
      const value = toJsonValue(input);
      if (value === undefined || !this.#canEditEntryField(current.source.fieldPath)) return false;
      try {
        this.entryValues?.write(current.source.fieldPath, value);
        return true;
      } catch (error) {
        this.#announce('studio.shell/announce-command-failed', {
          message: error instanceof Error ? error.message : String(error),
        });
        return false;
      }
    }
    if (current !== undefined && current.source.kind !== 'static-value') return false;
    if (input === undefined) {
      if (current === undefined) return true;
      this.#removeBinding(node, port);
      return this.#currentInspectorNode(node.id)?.bindings[port] === undefined;
    }
    const value = toJsonValue(input);
    if (value === undefined) return false;
    const session = this.#session;
    const document = this.document;
    if (
      session === undefined ||
      document === undefined ||
      !this.#permits('studio.command/set-binding')
    ) {
      return false;
    }
    const binding: FieldBinding =
      current === undefined
        ? {
            onError: 'error',
            onNull: 'empty',
            source: { kind: 'static-value', value },
            transforms: [],
          }
        : { ...current, source: { kind: 'static-value', value } };
    const command: SetBindingCommand = {
      ...this.#commandEnvelope(document, session),
      payload: { binding, nodeId: node.id, port },
      type: 'studio.command/set-binding',
    };
    if (!this.#runShellCommand(command)) return false;
    this.#announce('studio.shell/announce-binding-set', { port });
    return true;
  }

  #setAuthoringValueDiagnostic(target: InspectorAuthoringTarget, nodeId: NodeId): void {
    this.#setAuthoringDiagnostic(target.key, {
      code: 'studio.authoring/non-canonical-control-value',
      location: { nodeId },
      message: {
        defaultMessage: `${target.label} did not produce bounded canonical JSON.`,
        key: 'studio.authoring/non-canonical-control-value',
      },
      parameters: { control: target.control, name: target.name },
      severity: 'error',
    });
  }

  #setAuthoringDiagnostic(key: string, diagnostic: StudioDiagnostic | undefined): void {
    const previous = this.#authoringDiagnostics.get(key);
    if (diagnostic === undefined) {
      if (previous === undefined) return;
      this.#authoringDiagnostics.delete(key);
      this.requestUpdate();
      return;
    }
    if (
      previous?.code === diagnostic.code &&
      previous.message.defaultMessage === diagnostic.message.defaultMessage
    ) {
      return;
    }
    this.#authoringDiagnostics.set(key, diagnostic);
    this.requestUpdate();
  }

  #destroyAuthoringControl(key: string, mounted: MountedAuthoringControl): void {
    try {
      mounted.handle.destroy();
    } catch {
      // A third-party adapter may have already released its browser resources.
    }
    this.#authoringControls.delete(key);
  }

  #destroyAuthoringControls(): void {
    for (const [key, mounted] of this.#authoringControls) {
      this.#destroyAuthoringControl(key, mounted);
    }
    this.#authoringDiagnostics.clear();
  }

  /**
   * Resource-valued ports use a dedicated search/browser surface rather than
   * the legacy raw binding field. Discovery stays useful in read-only mode;
   * only a port that explicitly permits authoring can select a canonical
   * resource reference.
   */
  #renderInspectorResourceBindings(
    node: BlueprintNode,
    readOnly: boolean,
  ): TemplateResult | typeof nothing {
    const targets = this.#inspectorResourceBindingTargets(node, readOnly);
    if (targets.length === 0) return nothing;
    const browserAvailable =
      this.resourceSearchService !== undefined && this.#resourcePortAdvertised();
    return html`
      <section class="inspector-section inspector-resource-bindings" aria-label="Resource bindings">
        <h3>Resources</h3>
        <ul class="inspector-rows">
          ${targets.map(
            (target) => html`
              <li class="inspector-row" data-resource-port=${target.port}>
                <span class="inspector-name">${target.label}</span>
                ${
                  browserAvailable
                    ? html`<div
                        class="inspector-resource-control"
                        data-resource-authoring-key=${target.key}
                      ></div>`
                    : html`<p class="inspector-binding-status resource-browser-unavailable">
                        Resource browsing is unavailable in this
                        session.${
                          target.binding === undefined
                            ? ''
                            : ` The stored ${target.binding.source.kind} binding remains unchanged.`
                        }
                      </p>`
                }
              </li>
            `,
          )}
        </ul>
      </section>
    `;
  }

  #inspectorResourceBindingTargets(
    node: BlueprintNode,
    readOnly: boolean,
  ): InspectorResourceBindingTarget[] {
    const definition = this.#findDefinition(node);
    if (definition === undefined) return [];
    return definition.ports
      .filter((port) => port.valueType === 'resource')
      .map((port) => {
        const binding = node.bindings[port.id];
        return {
          ...(binding === undefined ? {} : { binding }),
          key: `resource:${node.id}:${port.id}`,
          label: referenceText(port.label) || port.id,
          multiple: port.multiple,
          nodeId: node.id,
          port: port.id,
          readOnly:
            readOnly ||
            port.authoring?.readOnly === true ||
            (binding !== undefined && binding.source.kind !== 'resource-reference'),
        };
      });
  }

  #synchronizeResourceBindingControls(): void {
    const service = this.resourceSearchService;
    if (
      !this.isConnected ||
      this.shadowRoot === null ||
      service === undefined ||
      !this.#resourcePortAdvertised()
    ) {
      this.#destroyResourceBindingControls();
      return;
    }
    const node =
      this.document === undefined || this.selectedNodeId === undefined
        ? undefined
        : this.#currentInspectorNode(this.selectedNodeId);
    const targets =
      node === undefined ? [] : this.#inspectorResourceBindingTargets(node, this.#isReadOnly());
    const holders = new Map<string, HTMLElement>();
    for (const holder of this.shadowRoot.querySelectorAll<HTMLElement>(
      '[data-resource-authoring-key]',
    )) {
      const key = holder.dataset.resourceAuthoringKey;
      if (key !== undefined) holders.set(key, holder);
    }
    const expected = new Set(targets.map((target) => target.key));
    for (const [key, mounted] of this.#resourceBindingControls) {
      if (!expected.has(key) || holders.get(key) !== mounted.holder) {
        this.#destroyResourceBindingControl(key, mounted);
      }
    }
    let removedDiagnostic = false;
    for (const key of [...this.#authoringDiagnostics.keys()]) {
      if (key.startsWith('resource:') && !expected.has(key)) {
        this.#authoringDiagnostics.delete(key);
        removedDiagnostic = true;
      }
    }
    if (removedDiagnostic) this.requestUpdate();
    for (const target of targets) {
      const holder = holders.get(target.key);
      if (holder === undefined) continue;
      const signature = resourceBindingTargetSignature(target);
      const mounted = this.#resourceBindingControls.get(target.key);
      if (mounted?.holder === holder && mounted.signature === signature) continue;
      const restoreFocus =
        mounted !== undefined &&
        this.shadowRoot.activeElement !== null &&
        mounted.holder.contains(this.shadowRoot.activeElement);
      if (mounted !== undefined) this.#destroyResourceBindingControl(target.key, mounted);
      holder.replaceChildren();
      try {
        const handle = mountStudioResourceBindingControl({
          ...(target.binding === undefined ? {} : { binding: target.binding }),
          holder,
          label: target.label,
          multiple: target.multiple,
          onChange: (change): void => this.#acceptResourceBindingChange(target, change),
          readOnly: target.readOnly,
          service,
        });
        const currentNode = this.#currentInspectorNode(target.nodeId);
        const currentTarget = currentNode
          ? this.#inspectorResourceBindingTargets(currentNode, this.#isReadOnly()).find(
              (candidate) => candidate.key === target.key,
            )
          : undefined;
        if (
          !holder.isConnected ||
          currentTarget === undefined ||
          resourceBindingTargetSignature(currentTarget) !== signature
        ) {
          handle.destroy();
          continue;
        }
        this.#resourceBindingControls.set(target.key, { handle, holder, signature });
        this.#setAuthoringDiagnostic(target.key, undefined);
        if (restoreFocus) handle.focus();
      } catch {
        holder.replaceChildren(document.createTextNode('Resource browser is unavailable.'));
        this.#setAuthoringDiagnostic(target.key, {
          code: 'studio.authoring/resource-control-unavailable',
          location: { nodeId: target.nodeId },
          message: {
            defaultMessage: `The ${target.label} resource browser is unavailable.`,
            key: 'studio.authoring/resource-control-unavailable',
          },
          parameters: { port: target.port },
          severity: 'error',
        });
      }
    }
  }

  #acceptResourceBindingChange(
    target: InspectorResourceBindingTarget,
    change: StudioResourceBindingChange,
  ): void {
    const node = this.#currentInspectorNode(target.nodeId);
    if (node === undefined || target.readOnly) return;
    const currentTarget = this.#inspectorResourceBindingTargets(node, this.#isReadOnly()).find(
      (candidate) => candidate.key === target.key,
    );
    if (currentTarget === undefined || currentTarget.readOnly) return;
    let applied: boolean;
    if (change.source === undefined) {
      if (node.bindings[target.port] === undefined) return;
      this.#removeBinding(node, target.port);
      applied = this.#currentInspectorNode(node.id)?.bindings[target.port] === undefined;
    } else {
      applied = this.#setResourceReferenceBinding(node, target.port, change.source);
    }
    if (!applied) return;
    this.#setAuthoringDiagnostic(target.key, undefined);
    const updatedNode = this.#currentInspectorNode(node.id);
    const updatedTarget = updatedNode
      ? this.#inspectorResourceBindingTargets(updatedNode, this.#isReadOnly()).find(
          (candidate) => candidate.key === target.key,
        )
      : undefined;
    const mounted = this.#resourceBindingControls.get(target.key);
    if (mounted !== undefined && updatedTarget !== undefined) {
      mounted.signature = resourceBindingTargetSignature(updatedTarget);
    }
  }

  #setResourceReferenceBinding(
    node: BlueprintNode,
    port: string,
    source: ResourceReferenceBindingSource,
  ): boolean {
    if (!isStudioResourceReference(source)) return false;
    const current = node.bindings[port];
    if (current !== undefined && current.source.kind !== 'resource-reference') return false;
    const session = this.#session;
    const document = this.document;
    if (
      session === undefined ||
      document === undefined ||
      !this.#permits('studio.command/set-binding')
    ) {
      return false;
    }
    const binding: FieldBinding = {
      onError: 'error',
      onNull: 'empty',
      source: structuredClone(source),
      transforms: [],
    };
    const command: SetBindingCommand = {
      ...this.#commandEnvelope(document, session),
      payload: { binding, nodeId: node.id, port },
      type: 'studio.command/set-binding',
    };
    if (!this.#runShellCommand(command)) return false;
    this.#announce('studio.shell/announce-binding-set', { port });
    return true;
  }

  #destroyResourceBindingControl(key: string, mounted: MountedResourceBindingControl): void {
    try {
      mounted.handle.destroy();
    } catch {
      // An injected adapter may have already released its browser resources.
    }
    this.#resourceBindingControls.delete(key);
  }

  #destroyResourceBindingControls(): void {
    for (const [key, mounted] of this.#resourceBindingControls) {
      this.#destroyResourceBindingControl(key, mounted);
    }
    let removedDiagnostic = false;
    for (const key of [...this.#authoringDiagnostics.keys()]) {
      if (key.startsWith('resource:')) {
        this.#authoringDiagnostics.delete(key);
        removedDiagnostic = true;
      }
    }
    if (removedDiagnostic && this.isConnected) this.requestUpdate();
  }

  /** Theme recipes are atomic command batches, never an untracked style mutation. */
  #renderInspectorRecipes(node: BlueprintNode, disabled: boolean): TemplateResult | typeof nothing {
    const theme = this.theme;
    if (theme === undefined) {
      return nothing;
    }
    const recipes = theme.recipes.filter((recipe) => recipe.blockType === node.type);
    if (recipes.length === 0) {
      return nothing;
    }
    const selected = node.properties[RECIPE_MARKER_PROPERTY];
    return html`
      <section
        class="inspector-section inspector-recipes"
        aria-label=${this.#text('studio.shell/inspector-recipes-heading')}
      >
        <h3>${this.#text('studio.shell/inspector-recipes-heading')}</h3>
        <label class="inspector-row">
          <span class="inspector-name">${this.#text('studio.shell/inspector-recipe-label')}</span>
          <select
            class="inspector-recipe-select"
            data-current-value=${typeof selected === 'string' ? selected : ''}
            ?disabled=${disabled}
            @change=${(event: Event): void => {
              const target = event.currentTarget;
              if (target instanceof HTMLSelectElement && target.value !== '') {
                this.#applyRecipe(node, target.value);
              }
            }}
          >
            <option value="" disabled .selected=${typeof selected !== 'string'}>
              ${this.#text('studio.shell/inspector-recipe-placeholder')}
            </option>
            ${recipes.map(
              (recipe) => html`
                <option value=${recipe.id} .selected=${selected === recipe.id}>
                  ${referenceText(recipe.label)}
                </option>
              `,
            )}
          </select>
        </label>
      </section>
    `;
  }

  /** Motion is a base presentation value. Hosts may replace the whole presentation
   * control. A legacy block or an unrelated design property stays untouched. */
  #renderAnimation(
    node: BlueprintNode,
    definition: BlockDefinition | undefined,
    disabled: boolean,
  ): TemplateResult | typeof nothing {
    const control = CORE_PRODUCTION_CONTROL_IDS.presentation;
    if (
      !definition?.propertyControls?.some(
        (item) => item.property === 'design' && item.control === control,
      ) ||
      (this.authoringControlRegistry ?? this.#defaultAuthoringControlRegistry).supports(control)
    )
      return nothing;
    const fields = (definition.propertySchema.properties as JsonSchema | undefined)?.design as
      JsonSchema | undefined;
    const animation = (fields?.properties as JsonSchema | undefined)?.animation;
    const { design = {} } = node.properties;
    if (
      !isScalarControlSchema(animation) ||
      !Array.isArray(animation.enum) ||
      design === null ||
      typeof design !== 'object' ||
      Array.isArray(design)
    )
      return nothing;

    const choices = [
      ['none', 'studio.shell/block-animation-none'],
      ['fade', 'studio.shell/block-animation-fade'],
      ['slide', 'studio.shell/block-animation-slide'],
      ['scale', 'studio.shell/block-animation-scale'],
      ['parallax', 'studio.shell/block-animation-parallax'],
    ] as const;
    const values = animation.enum;
    const allowed = choices.filter(([value]) => values.includes(value));
    const current = design.animation ?? 'none';
    const replay = (automatic = false, reveal = false): void => {
      // A contextual host supplies the matching Entry after the command.
      // Wait for the frame containing both updates before scheduling playback.
      const draft = this.document;
      const play = (): void => {
        if (this.selectedNodeId !== node.id || this.document !== draft || !this.isConnected) return;
        if (reveal && this.#inspectorSection === 'settings') {
          const panel = this.shadowRoot?.querySelector<HTMLElement>('aside.inspector');
          const options = panel?.querySelector<HTMLElement>('.motion-controls');
          if (panel && options) {
            const overflow =
              options.getBoundingClientRect().bottom - panel.getBoundingClientRect().bottom + 12;
            const control = panel.querySelector<HTMLElement>(
              '[data-scalar-key="property:design.animation"]',
            );
            const space =
              (control?.getBoundingClientRect().top ?? 0) - panel.getBoundingClientRect().top - 60;
            if (overflow > 0 && space > 0)
              panel.scrollBy?.({
                top: Math.min(space, overflow),
                behavior: this.#motionAllowed() ? 'smooth' : 'instant',
              });
          }
        }
        this.#localCanvas?.playMotion(node.id, automatic);
      };
      const view = this.ownerDocument.defaultView;
      if (automatic && view?.requestAnimationFrame) view.requestAnimationFrame(play);
      else play();
    };
    if (!allowed.some(([value]) => value === current)) return nothing;
    return html`<label class="scalar-control" data-scalar-key="property:design.animation">
        <span>${this.#text('studio.shell/block-animation')}</span>
        <select
          data-current-value=${current}
          ?disabled=${disabled}
          @change=${(event: Event): void => {
            const input = event.currentTarget;
            if (disabled || !(input instanceof HTMLSelectElement)) return;
            const value = input.value;
            if (value !== current && allowed.some(([id]) => id === value)) {
              if (
                this.#setNodeProperty(node, 'design', { ...design, animation: value }, undefined) &&
                value !== 'none' &&
                value !== 'parallax'
              )
                replay(true, true);
            }
          }}
        >
          ${allowed.map(([value, label]) => html`<option value=${value} .selected=${current === value}>${this.#text(label)}</option>`)}
        </select>
      </label>
      ${
        current !== 'none' &&
        typeof current === 'string' &&
        (!this.configuration || supportsStudioMotion(this.configuration.session.hostCapabilities))
          ? renderMotionControls({
              kind: current,
              supportsParallax:
                !this.configuration ||
                supportsStudioParallax(this.configuration.session.hostCapabilities),
              motion: node.motion,
              defaults: this.#profile()?.motion,
              disabled: this.#isReadOnly() || !this.#permits('studio.command/set-motion'),
              replay: this.#usesLocalCanvas() ? () => replay() : undefined,
              message: (key) => this.#text(key),
              change: (motion) => {
                const document = this.document,
                  session = this.#session;
                if (!document || !session || !this.#permits('studio.command/set-motion')) return;
                if (
                  this.#runShellCommand({
                    ...this.#commandEnvelope(document, session),
                    payload: { nodeId: node.id, motion },
                    type: 'studio.command/set-motion',
                  })
                ) {
                  this.#announce('studio.shell/motion-updated');
                  if (current !== 'parallax') replay(true);
                }
              },
            })
          : nothing
      }`;
  }

  /** Typed theme controls bound to this block definition's declared vocabulary. */
  #renderInspectorDesign(node: BlueprintNode, disabled: boolean): TemplateResult | typeof nothing {
    const definition = this.#findDefinition(node);
    const controls = this.#activeDesignControls();
    if (definition === undefined || controls === undefined) {
      return nothing;
    }
    const declared = definition.themeControls
      .filter((id) => !this.#builderControls() || id !== 'layout-collapse')
      .map((id) => controls.find((control) => control.id === id))
      .filter((control): control is ThemeDesignControl => control !== undefined);
    if (declared.length === 0) {
      return nothing;
    }
    const viewport = this.#propertyTargetViewport();
    return html`
      <section
        class="inspector-section inspector-design"
        aria-label=${this.#text('studio.shell/inspector-design-heading')}
      >
        <h3>${this.#text('studio.shell/inspector-design-heading')}</h3>
        <ul class="inspector-rows">
          ${declared.map((control) => {
            const property = this.#designControlProperty(definition, control);
            const base = node.properties[property];
            const override =
              viewport === undefined ? undefined : node.responsive?.[property]?.[viewport.id];
            const effective = override ?? base;
            return html`
              <li class="inspector-row" data-control=${control.id}>
                <label class="inspector-name" for=${`design-${node.id}-${control.id}`}>
                  ${referenceText(control.label)}
                </label>
                <span class="inspector-provenance">
                  ${
                    viewport === undefined
                      ? this.#text('studio.shell/inspector-provenance-base')
                      : override === undefined
                        ? this.#text('studio.shell/inspector-provenance-inherited', {
                            value: JSON.stringify(base),
                          })
                        : this.#text('studio.shell/inspector-provenance-overridden', {
                            value: JSON.stringify(override),
                            viewport: referenceText(viewport.label),
                          })
                  }
                </span>
                <select
                  id=${`design-${node.id}-${control.id}`}
                  class="inspector-design-select"
                  data-current-value=${typeof effective === 'string' ? effective : ''}
                  data-property=${property}
                  ?disabled=${disabled}
                  @change=${(event: Event): void => {
                    const target = event.currentTarget;
                    if (target instanceof HTMLSelectElement && target.value !== '') {
                      this.#setNodeProperty(node, property, target.value, viewport);
                    }
                  }}
                >
                  <option value="" disabled .selected=${typeof effective !== 'string'}>
                    ${this.#text('studio.shell/inspector-design-placeholder')}
                  </option>
                  ${control.choices.map(
                    (choice) => html`
                      <option value=${choice.id} .selected=${effective === choice.id}>
                        ${referenceText(choice.label)}
                      </option>
                    `,
                  )}
                </select>
                <button
                  type="button"
                  class="inspector-design-unset"
                  data-property=${property}
                  ?disabled=${disabled || (viewport === undefined ? base : override) === undefined}
                  @click=${(): void => {
                    this.#unsetNodeProperty(node, property, viewport);
                  }}
                >
                  ${this.#text('studio.shell/inspector-design-unset')}
                </button>
              </li>
            `;
          })}
        </ul>
      </section>
    `;
  }

  #renderInspectorBindings(node: BlueprintNode, readOnly: boolean): TemplateResult {
    const projection = this.#bindingProjection?.nodes.find((entry) => entry.nodeId === node.id);
    if (projection === undefined) {
      if (this.#modelPortAdvertised()) {
        return html`
          <section
            class="inspector-section inspector-bindings"
            aria-label=${this.#text('studio.shell/inspector-bindings-heading')}
          >
            <h3>${this.#text('studio.shell/inspector-bindings-heading')}</h3>
            <p class="inspector-empty inspector-binding-model-unavailable">
              ${this.#text('studio.shell/inspector-binding-model-unavailable')}
            </p>
          </section>
        `;
      }
      return this.#renderLegacyInspectorBindings(node, readOnly);
    }
    const modelCompatible = !this.#bindingProjection?.diagnostics.some((entry) =>
      entry.code.startsWith('studio.binding/model-'),
    );
    const resourcePorts = new Set(
      (this.#findDefinition(node)?.ports ?? [])
        .filter((port) => port.valueType === 'resource')
        .map((port) => port.id),
    );
    const projectedPorts = projection.ports.filter((port) => !resourcePorts.has(port.port));
    return html`
      <section
        class="inspector-section inspector-bindings"
        aria-label=${this.#text('studio.shell/inspector-bindings-heading')}
      >
        <h3>${this.#text('studio.shell/inspector-dynamic')}</h3>
        <p class="hint">
          ${this.#text('studio.shell/fields-help')}
          ${
            projectedPorts.some(({ binding }) => binding?.source.kind === 'static-value')
              ? this.#text('studio.shell/inspector-binding-static')
              : nothing
          }
        </p>
        ${
          !modelCompatible
            ? html`<p class="inspector-empty inspector-binding-model-mismatch">
                ${this.#text('studio.shell/inspector-binding-model-mismatch')}
              </p>`
            : projectedPorts.length === 0
              ? html`<p class="inspector-empty">
                  ${this.#text('studio.shell/inspector-bindings-empty')}
                </p>`
              : html`<ul class="inspector-rows">
                  ${projectedPorts.map((port) =>
                    this.#renderProjectedBindingPort(node, port, readOnly),
                  )}
                </ul>`
        }
      </section>
    `;
  }

  #renderProjectedBindingPort(
    node: BlueprintNode,
    projection: FieldBindingPortProjection,
    readOnly: boolean,
  ): TemplateResult {
    const definition = this.#findDefinition(node);
    const declared = definition?.ports.find((candidate) => candidate.id === projection.port);
    const boundPath = projection.boundFieldPath;
    const selectedValue = boundPath === undefined ? '' : JSON.stringify(boundPath);
    const selected = projection.candidates.find(
      (candidate) => JSON.stringify(candidate.fieldPath) === selectedValue,
    );
    const label = declared === undefined ? projection.port : referenceText(declared.label);
    const isStatic = projection.binding?.source.kind === 'static-value';
    const remove =
      projection.binding === undefined
        ? nothing
        : html`<button
            type="button"
            class="inspector-binding-remove"
            data-port=${projection.port}
            aria-label=${this.#text(isStatic ? 'studio.shell/inspector-clear-label' : 'studio.shell/inspector-unlink-label', { port: label })}
            ?disabled=${readOnly}
            @click=${(): void => {
              this.#removeBinding(node, projection.port);
            }}
          >
            ${this.#text(isStatic ? 'studio.shell/inspector-clear-value' : 'studio.shell/inspector-unlink')}
          </button>`;
    return html`
      <li class="inspector-row inspector-binding-model" data-port=${projection.port}>
        <label class="inspector-name" for=${`binding-${node.id}-${projection.port}`}>
          ${label}
          ${
            projection.required === true
              ? this.#text('studio.shell/inspector-binding-required')
              : nothing
          }
        </label>
        ${
          projection.status === 'non-field-source' && !isStatic
            ? html`<span class="inspector-binding-status">
                ${this.#text('studio.shell/inspector-binding-non-field-source')}
              </span>`
            : projection.status === 'invalid'
              ? html`<span class="inspector-binding-status">
                  ${this.#text('studio.shell/inspector-binding-invalid')}
                </span>`
              : nothing
        }
        <select
          id=${`binding-${node.id}-${projection.port}`}
          class="inspector-binding-field"
          data-port=${projection.port}
          data-current-value=${selectedValue}
          data-authoring-control=${selected?.control ?? nothing}
          ?disabled=${
            readOnly || projection.valueType === undefined || projection.candidates.length === 0
          }
          @change=${(event: Event): void => {
            const target = event.currentTarget;
            if (!(target instanceof HTMLSelectElement) || target.value === '') {
              return;
            }
            const candidate = projection.candidates.find(
              (entry) => JSON.stringify(entry.fieldPath) === target.value,
            );
            if (candidate !== undefined) {
              this.#setFieldBinding(node, projection.port, candidate);
            }
          }}
        >
          <option value="" .selected=${selected === undefined}>
            ${
              projection.candidates.length === 0
                ? this.#text('studio.shell/inspector-binding-no-compatible-fields')
                : this.#text('studio.shell/inspector-binding-field-placeholder')
            }
          </option>
          ${projection.candidates.map(
            (candidate) => html`
              <option
                value=${JSON.stringify(candidate.fieldPath)}
                data-authoring-control=${candidate.control ?? nothing}
                .selected=${JSON.stringify(candidate.fieldPath) === selectedValue}
              >
                ${referenceText(candidate.label)} (${candidate.fieldPath.join('.')})
              </option>
            `,
          )}
        </select>

        <details class="inspector-field-details">
          <summary>${this.#text('studio.shell/inspector-field-details')}</summary>
          ${
            projection.valueType === undefined
              ? nothing
              : html`<span class="inspector-binding-status">
                  ${this.#text('studio.shell/inspector-binding-accepts', {
                    cardinality: projection.multiple === true ? 'many' : 'one',
                    'value-type': projection.valueType,
                  })}
                </span>`
          }
          ${
            boundPath === undefined
              ? nothing
              : html`<code class="inspector-binding-path">${boundPath.join('.')}</code>`
          }
          ${selected === undefined ? nothing : this.#renderDeclaredFieldControl(selected)}
          ${isStatic ? remove : nothing}
        </details>
        ${isStatic ? nothing : remove}
      </li>
    `;
  }

  #renderDeclaredFieldControl(candidate: FieldBindingCandidate): TemplateResult {
    const field = this.#fieldAtPath(candidate.fieldPath);
    const control = candidate.control;
    if (field === undefined || control === undefined) {
      return html`<div class="inspector-binding-control">
        <span class="inspector-binding-status">
          ${this.#text('studio.shell/inspector-binding-control-undeclared')}
        </span>
      </div>`;
    }
    const label = referenceText(field.label);
    const controlLabel = this.#text('studio.shell/inspector-binding-control-label', {
      control,
      field: label,
    });
    let rendered: TemplateResult;
    switch (control) {
      case 'studio.control/date':
        rendered = html`<input type="date" aria-label=${controlLabel} disabled />`;
        break;
      case 'studio.control/date-time':
        rendered = html`<input type="datetime-local" aria-label=${controlLabel} disabled />`;
        break;
      case 'studio.control/number':
        rendered = html`<input type="number" aria-label=${controlLabel} disabled />`;
        break;
      case 'studio.control/select':
        rendered = html`<select aria-label=${controlLabel} disabled>
          <option>${this.#text('studio.shell/inspector-binding-control-preview')}</option>
          ${(field.enumValues ?? []).map(
            (value) => html`<option value=${value.value}>${referenceText(value.label)}</option>`,
          )}
        </select>`;
        break;
      case 'studio.control/switch':
        rendered = html`<input type="checkbox" aria-label=${controlLabel} disabled />`;
        break;
      case 'studio.control/multi-line-text':
        rendered = html`<textarea aria-label=${controlLabel} disabled></textarea>`;
        break;
      case 'studio.control/single-line-text':
        rendered = html`<input
          type="text"
          aria-label=${controlLabel}
          placeholder=${
            field.authoring?.placeholder === undefined
              ? nothing
              : referenceText(field.authoring.placeholder)
          }
          disabled
        />`;
        break;
      default:
        rendered = html`<span class="inspector-binding-status">
          ${this.#text('studio.shell/inspector-binding-control-unavailable', { control })}
        </span>`;
        break;
    }
    return html`<div
      class="inspector-binding-control"
      data-authoring-control=${control}
      aria-label=${controlLabel}
    >
      <span class="inspector-binding-status">${control}</span>
      ${rendered}
    </div>`;
  }

  #renderLegacyInspectorBindings(node: BlueprintNode, readOnly: boolean): TemplateResult {
    const declaredPorts = this.#findDefinition(node)?.ports ?? [];
    const resourcePorts = new Set(
      declaredPorts.filter((port) => port.valueType === 'resource').map((port) => port.id),
    );
    const entries = Object.entries(node.bindings).filter(([port]) => !resourcePorts.has(port));
    const showRawBindingForm =
      declaredPorts.length === 0 || declaredPorts.some((port) => port.valueType !== 'resource');
    return html`
      <section
        class="inspector-section inspector-bindings"
        aria-label=${this.#text('studio.shell/inspector-bindings-heading')}
      >
        <h3>${this.#text('studio.shell/inspector-bindings-heading')}</h3>
        ${
          entries.length === 0
            ? html`<p class="inspector-empty">
                ${this.#text('studio.shell/inspector-bindings-empty')}
              </p>`
            : html`
                <ul class="inspector-rows">
                  ${entries.map(
                    ([port, binding]) => html`
                      <li class="inspector-row">
                        <span class="inspector-name">${port}</span>
                        <code class="inspector-binding-value">${JSON.stringify(binding)}</code>
                        <button
                          type="button"
                          class="inspector-binding-remove"
                          data-port=${port}
                          aria-label=${this.#text('studio.shell/inspector-remove-binding-label', {
                            port,
                          })}
                          ?disabled=${readOnly}
                          @click=${(): void => {
                            this.#removeBinding(node, port);
                          }}
                        >
                          ${this.#text('studio.shell/inspector-remove-binding')}
                        </button>
                      </li>
                    `,
                  )}
                </ul>
              `
        }
        ${
          showRawBindingForm
            ? html`<div class="inspector-row inspector-set-binding-form">
                <input
                  type="text"
                  class="inspector-binding-port"
                  aria-label=${this.#text('studio.shell/inspector-binding-port-label')}
                  ?disabled=${readOnly}
                />
                <input
                  type="text"
                  class="inspector-binding-value-input"
                  aria-label=${this.#text('studio.shell/inspector-binding-value-label')}
                  ?disabled=${readOnly}
                />
                <button
                  type="button"
                  class="inspector-binding-set"
                  ?disabled=${readOnly}
                  @click=${(): void => {
                    this.#setBinding(node);
                  }}
                >
                  ${this.#text('studio.shell/inspector-set-binding')}
                </button>
              </div>`
            : nothing
        }
      </section>
    `;
  }

  /**
   * The layout section: one row per layout axis showing the base size-role
   * assignment, the active-viewport inheritance provenance, and the role
   * control. The role vocabulary comes from the theme document's `size-role`
   * design controls, fed to the shell over the same host path as the
   * viewport switcher. A theme that declares no size roles is stated
   * textually with no controls; with no theme vocabulary available at all
   * the editor falls back to a validated identifier input.
   */
  #renderInspectorLayout(node: BlueprintNode, readOnly: boolean): TemplateResult {
    const vocabulary = this.#sizeRoleVocabulary();
    return html`
      <section
        class="inspector-section inspector-layout"
        aria-label=${this.#text('studio.shell/inspector-layout-heading')}
      >
        <h3>${this.#text('studio.shell/inspector-layout-heading')}</h3>
        ${
          vocabulary?.length === 0
            ? html`<p class="inspector-empty layout-no-roles">
                ${this.#text('studio.shell/inspector-layout-no-roles')}
              </p>`
            : html`
                ${
                  vocabulary === undefined
                    ? html`<p class="hint layout-fallback-hint">
                        ${this.#text('studio.shell/inspector-layout-fallback-hint')}
                      </p>`
                    : nothing
                }
                <ul class="inspector-rows">
                  ${SIZE_ROLE_AXES.map((axis) =>
                    this.#renderLayoutAxis(node, axis, vocabulary, readOnly),
                  )}
                </ul>
              `
        }
      </section>
    `;
  }

  /**
   * The per-viewport override editor for the active viewport of the switcher.
   * Overrides dispatch the same set-property and unset-property commands as
   * base properties, carrying the viewport, and every announcement names the
   * viewport — the keyboard path that stands in for visual resize work.
   * Every listed value carries textual provenance: an overridden row names
   * the supplying viewport, and a base property without an override for the
   * active viewport is listed as inheriting from base.
   */
  #renderInspectorOverrides(
    node: BlueprintNode,
    readOnly: boolean,
  ): TemplateResult | typeof nothing {
    const viewport = this.activeViewport;
    if (viewport === undefined) {
      return nothing;
    }
    const viewportLabel = referenceText(viewport.label);
    interface ResponsiveRow {
      base: JsonValue | undefined;
      override: JsonValue | undefined;
      property: string;
    }
    const rows: ResponsiveRow[] = [];
    for (const [property, base] of Object.entries(node.properties)) {
      rows.push({ base, override: node.responsive?.[property]?.[viewport.id], property });
    }
    for (const [property, values] of Object.entries(node.responsive ?? {})) {
      if (Object.hasOwn(node.properties, property)) {
        continue;
      }
      const override = values[viewport.id];
      if (override !== undefined) {
        rows.push({ base: undefined, override, property });
      }
    }
    return html`
      <section
        class="inspector-section inspector-overrides"
        aria-label=${this.#text('studio.shell/inspector-overrides-heading', {
          viewport: viewportLabel,
        })}
      >
        <h3>
          ${this.#text('studio.shell/inspector-overrides-heading', { viewport: viewportLabel })}
        </h3>
        ${
          rows.length === 0
            ? html`<p class="inspector-empty">
                ${this.#text('studio.shell/inspector-overrides-empty', {
                  viewport: viewportLabel,
                })}
              </p>`
            : html`
                <ul class="inspector-rows">
                  ${rows.map(({ base, override, property }) =>
                    override === undefined
                      ? html`
                          <li class="inspector-row inspector-inherited" data-property=${property}>
                            <span class="inspector-name">${property}</span>
                            <span class="inspector-provenance">
                              ${this.#text('studio.shell/inspector-provenance-inherited', {
                                value: JSON.stringify(base),
                              })}
                            </span>
                            <button
                              type="button"
                              class="inspector-inheritance-reset"
                              data-property=${property}
                              ?disabled=${
                                readOnly ||
                                !this.#permits('studio.command/reset-inherited-property') ||
                                Object.keys(node.responsive?.[property] ?? {}).length === 0
                              }
                              @click=${(): void => {
                                this.#resetInheritedProperty(node, property);
                              }}
                            >
                              ${this.#text('studio.shell/inspector-reset-inheritance')}
                            </button>
                          </li>
                        `
                      : html`
                          <li class="inspector-row">
                            <span class="inspector-name">${property}</span>
                            <span class="inspector-provenance">
                              ${this.#text('studio.shell/inspector-provenance-overridden', {
                                value: JSON.stringify(override),
                                viewport: viewportLabel,
                              })}
                            </span>
                            <input
                              type="text"
                              class="inspector-override-input"
                              data-property=${property}
                              aria-label=${this.#text(
                                'studio.shell/inspector-override-value-label',
                                {
                                  property,
                                  viewport: viewportLabel,
                                },
                              )}
                              .value=${JSON.stringify(override)}
                              ?disabled=${readOnly}
                              @keydown=${(event: KeyboardEvent): void => {
                                this.#onInspectorValueKeydown(event, node, property, viewport);
                              }}
                            />
                            <button
                              type="button"
                              class="inspector-override-remove"
                              data-property=${property}
                              aria-label=${this.#text(
                                'studio.shell/inspector-remove-override-label',
                                {
                                  property,
                                  viewport: viewportLabel,
                                },
                              )}
                              ?disabled=${readOnly}
                              @click=${(): void => {
                                this.#unsetNodeProperty(node, property, viewport);
                              }}
                            >
                              ${this.#text('studio.shell/inspector-remove-override')}
                            </button>
                            <button
                              type="button"
                              class="inspector-inheritance-reset"
                              data-property=${property}
                              ?disabled=${
                                readOnly ||
                                !this.#permits('studio.command/reset-inherited-property')
                              }
                              @click=${(): void => {
                                this.#resetInheritedProperty(node, property);
                              }}
                            >
                              ${this.#text('studio.shell/inspector-reset-inheritance')}
                            </button>
                          </li>
                        `,
                  )}
                </ul>
              `
        }
        <div class="inspector-row inspector-add-override-form">
          <input
            type="text"
            class="inspector-add-override-name"
            aria-label=${this.#text('studio.shell/inspector-add-override-name-label')}
            ?disabled=${readOnly}
          />
          <input
            type="text"
            class="inspector-add-override-value"
            aria-label=${this.#text('studio.shell/inspector-add-override-value-label')}
            ?disabled=${readOnly}
          />
          <button
            type="button"
            class="inspector-add-override-submit"
            ?disabled=${readOnly}
            @click=${(): void => {
              this.#addOverride(node, viewport);
            }}
          >
            ${this.#text('studio.shell/inspector-add-override')}
          </button>
        </div>
      </section>
    `;
  }

  #renderInspectorProperties(node: BlueprintNode, readOnly: boolean): TemplateResult {
    const registry = this.authoringControlRegistry ?? this.#defaultAuthoringControlRegistry;
    const customProperties = new Set(
      (this.#findDefinition(node)?.propertyControls ?? [])
        .filter((entry) => registry.supports(entry.control))
        .map((entry) => entry.property),
    );
    const entries = Object.entries(node.properties).filter(
      ([property]) => !customProperties.has(property),
    );
    return html`
      <section
        class="inspector-section inspector-properties"
        aria-label=${this.#text('studio.shell/inspector-properties')}
      >
        <h3>${this.#text('studio.shell/inspector-properties')}</h3>
        ${
          entries.length === 0
            ? html`<p class="inspector-empty">
                ${this.#text('studio.shell/inspector-properties-empty')}
              </p>`
            : html`
                <ul class="inspector-rows">
                  ${entries.map(
                    ([property, value]) => html`
                      <li class="inspector-row">
                        <span class="inspector-name">${property}</span>
                        <span class="inspector-provenance">
                          ${this.#text('studio.shell/inspector-provenance-base')}
                        </span>
                        <input
                          type="text"
                          class="inspector-property-input"
                          data-property=${property}
                          aria-label=${this.#text('studio.shell/inspector-property-value-label', {
                            property,
                          })}
                          .value=${JSON.stringify(value)}
                          ?disabled=${readOnly}
                          @keydown=${(event: KeyboardEvent): void => {
                            this.#onInspectorValueKeydown(event, node, property, undefined);
                          }}
                        />
                        <button
                          type="button"
                          class="inspector-property-unset"
                          data-property=${property}
                          aria-label=${this.#text('studio.shell/inspector-unset-label', {
                            property,
                          })}
                          ?disabled=${readOnly}
                          @click=${(): void => {
                            this.#unsetNodeProperty(node, property, undefined);
                          }}
                        >
                          ${this.#text('studio.shell/inspector-unset')}
                        </button>
                      </li>
                    `,
                  )}
                </ul>
              `
        }
        <div class="inspector-row inspector-add-property-form">
          <input
            type="text"
            class="inspector-add-property-name"
            aria-label=${this.#text('studio.shell/inspector-add-property-name-label')}
            ?disabled=${readOnly}
          />
          <input
            type="text"
            class="inspector-add-property-value"
            aria-label=${this.#text('studio.shell/inspector-add-property-value-label')}
            ?disabled=${readOnly}
          />
          <button
            type="button"
            class="inspector-add-property-submit"
            ?disabled=${readOnly}
            @click=${(): void => {
              this.#addProperty(node);
            }}
          >
            ${this.#text('studio.shell/inspector-add-property')}
          </button>
        </div>
      </section>
    `;
  }

  /**
   * One layout row: the axis name, the base assignment as text, the
   * active-viewport provenance (overridden for that viewport, or inherited
   * from base) when the switcher is on a non-base viewport, then the role
   * control and its remove button. The control targets the base assignment
   * while the switcher is on the base viewport (or no viewports exist) and
   * the active viewport's override otherwise — the same base-versus-viewport
   * split the responsive property editor dispatches with.
   */
  #renderLayoutAxis(
    node: BlueprintNode,
    axis: SizeRoleAxis,
    vocabulary: ThemeDesignChoice[] | undefined,
    readOnly: boolean,
  ): TemplateResult {
    const axisLabel = this.#axisText(axis);
    const baseRole = node.sizeRoles?.[axis];
    const viewport = this.#sizeRoleTargetViewport();
    const assigned = this.#assignedSizeRole(node, axis, viewport);
    const viewportLabel = viewport === undefined ? undefined : referenceText(viewport.label);
    const controlLabel =
      viewportLabel === undefined
        ? this.#text('studio.shell/inspector-layout-role-label-base', { axis: axisLabel })
        : this.#text('studio.shell/inspector-layout-role-label-viewport', {
            axis: axisLabel,
            viewport: viewportLabel,
          });
    const unsetLabel =
      viewportLabel === undefined
        ? this.#text('studio.shell/inspector-layout-unset-label-base', { axis: axisLabel })
        : this.#text('studio.shell/inspector-layout-unset-label-viewport', {
            axis: axisLabel,
            viewport: viewportLabel,
          });
    return html`
      <li class="inspector-row layout-axis" data-axis=${axis}>
        <span class="inspector-name">${axisLabel}</span>
        <span class="inspector-provenance layout-base-state" data-axis=${axis}>
          ${
            baseRole === undefined
              ? this.#text('studio.shell/inspector-layout-base-none')
              : this.#text('studio.shell/inspector-layout-base-role', { role: baseRole })
          }
        </span>
        ${
          viewportLabel === undefined
            ? nothing
            : html`
                <span class="inspector-provenance layout-viewport-state" data-axis=${axis}>
                  ${
                    assigned !== undefined
                      ? this.#text('studio.shell/inspector-provenance-overridden', {
                          value: assigned,
                          viewport: viewportLabel,
                        })
                      : baseRole !== undefined
                        ? this.#text('studio.shell/inspector-provenance-inherited', {
                            value: baseRole,
                          })
                        : this.#text('studio.shell/inspector-provenance-inherited-none')
                  }
                </span>
              `
        }
        ${
          vocabulary === undefined
            ? html`
                <input
                  type="text"
                  class="layout-role-input"
                  data-axis=${axis}
                  aria-label=${controlLabel}
                  .value=${assigned ?? ''}
                  ?disabled=${readOnly}
                  @keydown=${(event: KeyboardEvent): void => {
                    this.#onLayoutRoleInputKeydown(event, node, axis);
                  }}
                />
              `
            : html`
                <select
                  class="layout-role-select"
                  data-axis=${axis}
                  data-role=${assigned ?? ''}
                  aria-label=${controlLabel}
                  ?disabled=${readOnly}
                  @change=${(event: Event): void => {
                    this.#onLayoutRoleChange(event, node, axis);
                  }}
                >
                  <option value="" disabled ?selected=${assigned === undefined}>
                    ${this.#text('studio.shell/inspector-layout-role-placeholder')}
                  </option>
                  ${vocabulary.map(
                    (choice) => html`
                      <option value=${choice.id} ?selected=${assigned === choice.id}>
                        ${referenceText(choice.label)}
                      </option>
                    `,
                  )}
                </select>
              `
        }
        <button
          type="button"
          class="layout-role-unset"
          data-axis=${axis}
          aria-label=${unsetLabel}
          ?disabled=${readOnly || assigned === undefined}
          @click=${(): void => {
            this.#unsetSizeRole(node, axis);
          }}
        >
          ${this.#text('studio.shell/inspector-layout-unset')}
        </button>
      </li>
    `;
  }

  #renderBlockActions(node: BlueprintNode): TemplateResult {
    const roots = this.document?.roots ?? [];
    const location = findOutlineLocation(roots, node.id);
    const reorderDisabled = !this.#canMutateNode(node, 'studio.command/reorder-children');
    const first = location === undefined || location.index === 0;
    const last = location === undefined || location.index === location.collection.length - 1;
    return html`
      <button
        type="button"
        class="outline-move-up"
        title=${this.#text('studio.shell/move-up')}
        ?disabled=${reorderDisabled || first}
        @click=${(): void => {
          this.#moveNode(node, -1);
        }}
      >
        ${builderIcon('up')}<span class="action-label">${this.#text('studio.shell/move-up')}</span>
      </button>
      <button
        type="button"
        class="outline-move-down"
        title=${this.#text('studio.shell/move-down')}
        ?disabled=${reorderDisabled || last}
        @click=${(): void => {
          this.#moveNode(node, 1);
        }}
      >
        ${builderIcon('down')}<span class="action-label"
          >${this.#text('studio.shell/move-down')}</span
        >
      </button>
      <button
        type="button"
        class="outline-duplicate"
        title=${this.#text('studio.shell/duplicate')}
        ?disabled=${!this.#canMutateNode(node, 'studio.command/duplicate-node')}
        @click=${(): void => {
          this.#duplicateNode(node);
        }}
      >
        ${builderIcon('duplicate')}<span class="action-label"
          >${this.#text('studio.shell/duplicate')}</span
        >
      </button>
      <button
        type="button"
        class="outline-delete"
        title=${this.#text('studio.shell/delete')}
        ?disabled=${!this.#canMutateNode(node, 'studio.command/remove-node')}
        @click=${(): void => {
          this.#deleteNode(node);
        }}
      >
        ${builderIcon('delete')}<span class="action-label"
          >${this.#text('studio.shell/delete')}</span
        >
      </button>
    `;
  }

  #renderSelectionActions(node: BlueprintNode): TemplateResult | typeof nothing {
    if (
      this.#isReadOnly() ||
      (this.inspectorMode !== undefined && this.inspectorMode !== 'blueprint')
    )
      return nothing;
    const roots = this.document?.roots ?? [];
    return html`<div
      class="selection-actions"
      role="group"
      aria-label=${this.#text('studio.shell/selection-actions')}
    >
      ${this.#renderBlockActions(node)}
      ${this.#renderAddButton(
        'selection-add-before',
        this.#text('studio.shell/selection-add-before'),
        this.#offeredDestination(beforeDestination(roots, node.id)),
      )}
      ${this.#renderAddButton(
        'selection-add-after',
        this.#text('studio.shell/selection-add-after'),
        this.#offeredDestination(afterDestination(roots, node.id)),
      )}
    </div>`;
  }

  #renderOutlineControls(node: BlueprintNode): TemplateResult {
    const roots = this.document?.roots ?? [];
    const destinations = this.#moveDestinations(node);
    return html`
      <div
        class="outline-controls"
        role="group"
        aria-label=${this.#text('studio.shell/block-actions')}
      >
        <button
          type="button"
          class="outline-edit"
          title=${this.#text('studio.shell/outline-edit')}
          @click=${(): void => {
            this.#activateNodeEditing(node.id);
          }}
        >
          ${builderIcon('edit')}<span class="action-label"
            >${this.#text('studio.shell/outline-edit')}</span
          >
        </button>
        ${
          hasListedChildren(node)
            ? html`<button
                type="button"
                class="outline-open"
                title=${this.#text('studio.shell/outline-open')}
                @click=${(): void => {
                  this.#openScope(node.id);
                }}
              >
                ${builderIcon('right')}<span class="action-label"
                  >${this.#text('studio.shell/outline-open')}</span
                >
              </button>`
            : nothing
        }
        ${this.#renderBlockActions(node)}
        <div class="map-inserts">
          ${this.#renderAddButton(
            'outline-add-before',
            this.#text('studio.shell/add-block-before'),
            this.#offeredDestination(beforeDestination(roots, node.id)),
          )}
          ${this.#renderAddButton(
            'outline-add-after',
            this.#text('studio.shell/add-block-after'),
            this.#offeredDestination(afterDestination(roots, node.id)),
          )}
          ${(this.#findDefinition(node)?.slots ?? []).map((slot) =>
            this.#renderAddButton(
              'outline-add-into',
              this.#text('studio.shell/add-block-into', { slot: referenceText(slot.label) }),
              this.#slotDestination(node, slot.id),
              slot.id,
            ),
          )}
        </div>
        <label class="outline-move-destination-label">
          <span class="assistive">${this.#text('studio.shell/move-destination-label')}</span>
          <select
            class="outline-move-destination"
            title=${this.#text('studio.shell/move-destination-label')}
            ?disabled=${destinations.length === 0}
            @change=${(event: Event): void => {
              const target = event.currentTarget;
              if (!(target instanceof HTMLSelectElement)) {
                return;
              }
              const option = destinations.find((candidate) => candidate.id === target.value);
              if (option !== undefined) {
                this.#moveNodeToOption(node, option);
              }
              target.value = '';
            }}
          >
            <option value="" selected disabled>
              ${this.#text('studio.shell/move-destination-placeholder')}
            </option>
            ${destinations.map(
              (destination) => html`
                <option value=${destination.id}>${destination.label}</option>
              `,
            )}
          </select>
        </label>
      </div>
    `;
  }

  /**
   * The structure listing: the whole tree at the page level, or one opened
   * container's non-empty slots with their direct children. The whole tree
   * is the default and the complete accessible representation; a level only
   * narrows what is listed.
   */
  #renderOutline(roots: readonly BlueprintNode[]): TemplateResult {
    const scopeId = this.panelScopeId;
    const hovered = this.hoveredNodeId;
    this.#hoveredRowId =
      hovered === undefined ? hovered : listedAncestorOf(roots, scopeId, hovered);
    const empty = html`<p class="empty">
      ${this.#text(this.localCanvasContext?.renderContext?.editingRegion ? 'studio.shell/region-empty' : 'studio.shell/outline-empty')}
    </p>`;
    if (scopeId === undefined) {
      // An empty region already has the outline's Add blocks control and
      // the starter picker. Only repeat the insertion point after content.
      if (roots.length === 0 && this.localCanvasContext?.renderContext?.editingRegion) return empty;
      // The page level ends with its own `+`, also on a blank document.
      const addToPage = html`<div class="outline-level-add">
        ${this.#renderAddButton(
          'outline-add-page',
          this.#addDestinationLabel(),
          this.#pageDestination(),
        )}
      </div>`;
      return roots.length === 0
        ? html`${empty}${addToPage}`
        : html`<ul class="tree">
              ${roots.map((node) => this.#renderOutlineNode(node, { nested: true }))}
            </ul>
            ${addToPage}`;
    }
    const scope = findOutlineLocation(roots, scopeId)?.node;
    if (scope === undefined || scopeChildren(roots, scopeId).length === 0) {
      return empty;
    }
    // An opened level lists every declared slot, an empty one included, so
    // each slot ends with its own `+`.
    return html`${levelSlots(scope, this.#findDefinition(scope)).map(({ slot, children }) =>
      this.#renderSlotSection(scope, slot, children, false, { add: true }),
    )}`;
  }

  /**
   * One explicit add control: a native button whose visible text names what
   * it adds, with a decorative `+`. Activating it opens the add layer for
   * that exact destination; without one it is disabled.
   */
  #renderAddButton(
    className: string,
    label: string,
    destination: CommandDestination | undefined,
    slot?: string,
    parentId?: NodeId,
  ): TemplateResult {
    return html`<button
      type="button"
      class=${className}
      title=${label}
      aria-label=${label}
      data-parent-id=${parentId ?? nothing}
      data-slot=${slot ?? nothing}
      ?disabled=${destination === undefined}
      @click=${(): void => {
        if (destination !== undefined) this.#beginInsert(destination);
      }}
    >
      <span class="add-glyph" aria-hidden="true">+</span><span class="add-label">${label}</span>
    </button>`;
  }

  /** The hover indicator marks the listed row that stands for the hovered node. */
  #entryHovered(node: BlueprintNode): boolean {
    return this.#hoveredRowId !== undefined && this.#hoveredRowId === node.id;
  }

  /**
   * The sticky header of each layer. The structure header names the level
   * (the page, or an opened container with the way back to its parent); the
   * details header carries `Back`, except in the contextual Content and Model
   * modes, where the wrapper's Blueprint tab is the return.
   */
  #renderPanelHeader(view: 'structure' | 'details'): TemplateResult {
    if (view === 'details') {
      const parent = this.#detailParent();
      const returnable = this.inspectorMode === undefined || this.inspectorMode === 'blueprint';
      return html`
        <div class="panel-header">
          ${
            returnable
              ? html`<button
                  type="button"
                  class="panel-back"
                  aria-label=${parent ? this.#text('studio.shell/panel-back-to', { label: this.#nodeLabel(parent) }) : nothing}
                  @click=${(): void => {
                    this.#showStructure();
                  }}
                >
                  <span class="panel-back-glyph" aria-hidden="true">&lsaquo;</span>
                  ${this.#text('studio.shell/panel-back')}
                </button>`
              : nothing
          }
          <h2>${this.#text('studio.shell/inspector-heading')}</h2>
        </div>
      `;
    }
    const roots = this.document?.roots ?? [];
    const scope =
      this.panelScopeId === undefined
        ? undefined
        : findOutlineLocation(roots, this.panelScopeId)?.node;
    const addBlocks = html`<button
      type="button"
      class="add-blocks-toggle"
      aria-expanded=${this.libraryOpen ? 'true' : 'false'}
      aria-controls="library"
      @click=${(): void => {
        this.#toggleLibrary();
      }}
    >
      ${builderIcon(this.libraryOpen ? 'close' : 'plus')}
      ${this.#text(
        this.#builderControls() && this.libraryOpen
          ? 'studio.shell/library-hide'
          : 'studio.shell/add-blocks-toggle',
      )}
    </button>`;
    if (scope === undefined) {
      return html`
        <div class="panel-header">
          <h2>${this.#text('studio.shell/outline-heading')}</h2>
          ${addBlocks}
        </div>
      `;
    }
    const parentId = parentScopeOf(roots, scope.id);
    const parent = parentId === undefined ? undefined : findOutlineLocation(roots, parentId)?.node;
    const parentLabel =
      parent === undefined ? this.#text('studio.shell/panel-page') : this.#nodeLabel(parent);
    return html`
      <div class="panel-header" data-scope=${scope.id}>
        <button
          type="button"
          class="panel-back"
          @click=${(): void => {
            this.#closeScope();
          }}
        >
          <span class="panel-back-glyph" aria-hidden="true">&lsaquo;</span>
          ${this.#text('studio.shell/panel-back-to', { label: parentLabel })}
        </button>
        ${addBlocks}
        <h2 class="outline-scope-heading">${this.#nodeLabel(scope)}</h2>
        <button
          type="button"
          class="outline-whole-tree"
          @click=${(): void => {
            this.#showWholeTree();
          }}
        >
          ${this.#text('studio.shell/outline-whole-tree')}
        </button>
      </div>
    `;
  }

  // Pointer capture sends a synthetic click to the original button on drop.
  // A new press (or a keyboard click with detail zero) is always independent.
  #actionsNodeId: NodeId | undefined;
  #returnedNodeId: NodeId | undefined;
  #mapMoved = false;

  #canMoveFromMap(node: BlueprintNode): boolean {
    const roots = this.document?.roots;
    return (
      (this.inspectorMode === undefined || this.inspectorMode === 'blueprint') &&
      !(roots?.length === 1 && roots[0]?.id === node.id) &&
      !this.#isReadOnly() &&
      this.#permits('studio.command/move-node') &&
      this.#canMutateNode(node, 'studio.command/reorder-children')
    );
  }

  #beginMapDrag(event: PointerEvent, node: BlueprintNode, canDrag: boolean): void {
    this.#mapMoved = false;
    if (
      !canDrag ||
      event.button !== 0 ||
      !event.isPrimary ||
      this.document === undefined ||
      this.#previewDrag !== undefined ||
      this.#paletteDrag?.cancelled === false ||
      !(event.currentTarget instanceof HTMLElement) ||
      (event.pointerType === 'touch' &&
        !(event.target instanceof Element && event.target.closest('.map-handle')))
    )
      return;
    const destinations = this.#moveDestinations(node);
    if (destinations.length === 0) return;
    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {
      // Without capture even a small movement could strand the drag off the button.
      return;
    }
    this.#previewDrag = {
      active: false,
      capture: event.currentTarget,
      label: this.#nodeLabel(node),
      map: { document: this.document, destinations },
      nodeId: node.id,
      originX: event.clientX,
      originY: event.clientY,
      pointerId: event.pointerId,
    };
  }

  /** Hit testing chooses only from the same post-removal positions as Move to. */
  #mapDropAt(event: PointerEvent, drag: PreviewCanvasDragState): MapDrop | undefined {
    const map = drag.map;
    const hit = this.shadowRoot?.elementFromPoint(event.clientX, event.clientY);
    if (!map || !hit?.closest('aside.outline')) return undefined;
    const roots = map.document.roots;
    const source = findOutlineLocation(roots, drag.nodeId);
    if (!source) return undefined;
    const row = hit.closest<HTMLElement>('.map-row');
    const slotPanel = hit.closest<HTMLElement>('.map-slot');
    const nodeId = row?.dataset.nodeId ?? slotPanel?.dataset.parentId;
    const slot = row ? undefined : slotPanel?.dataset.slot;
    if (nodeId === undefined || nodeId === drag.nodeId) return undefined;
    let edge: MapDrop['edge'];
    let destination: CommandDestination | undefined;
    if (row) {
      const box = row.getBoundingClientRect();
      edge = event.clientY < box.top + box.height / 2 ? 'before' : 'after';
      destination =
        edge === 'before' ? beforeDestination(roots, nodeId) : afterDestination(roots, nodeId);
    } else if (slot !== undefined && hit.closest('.outline-controls') === null) {
      edge = 'inside';
      const parent = findOutlineLocation(roots, nodeId)?.node;
      if (parent) destination = slotEndDestination(parent, slot);
    } else return undefined;
    if (!destination) return undefined;
    const { parentNodeId, position, slot: targetSlot } = destination;
    const offset =
      source.parentNodeId === parentNodeId && source.slot === targetSlot && source.index < position
        ? 1
        : 0;
    const option = map.destinations.find(
      ({ destination: candidate }) =>
        candidate.parentNodeId === parentNodeId &&
        candidate.slot === targetSlot &&
        candidate.position === position - offset,
    );
    return option === undefined ? undefined : { edge, nodeId, option, slot };
  }

  #moveMapDrag(event: PointerEvent): void {
    const drag = this.#previewDrag;
    if (drag?.pointerId !== event.pointerId || !drag.map) return;
    if (!drag.active && Math.hypot(event.clientX - drag.originX, event.clientY - drag.originY) < 4)
      return;
    drag.active = true;
    this.#mapMoved = true;
    this.#trackCarry(event);
    const outline = this.shadowRoot?.querySelector('aside.outline');
    const bounds = outline?.getBoundingClientRect();
    if (outline && bounds && event.clientX >= bounds.left && event.clientX <= bounds.right) {
      const y = event.clientY;
      if (y > bounds.bottom - 32 && y < bounds.bottom) outline.scrollTop += 12;
      if (y > bounds.top && y < bounds.top + 56) outline.scrollTop -= 12;
    }
    delete drag.target;
    delete drag.map.drop;
    const drop = this.#mapDropAt(event, drag);
    if (drop) {
      drag.map.drop = drop;
    } else if (this.canvasDirectManipulation === true) {
      const point = this.#paletteCanvasPoint(event);
      const node = findOutlineLocation(drag.map.document.roots, drag.nodeId)?.node;
      if (point && node) {
        const target = this.#resolvePreviewDropTarget(node, point.x, point.y);
        if (target) drag.target = target;
      }
    }
    this.requestUpdate();
  }

  #endMapDrag(event: PointerEvent): void {
    const drag = this.#previewDrag;
    if (drag?.pointerId !== event.pointerId || !drag.map) return;
    this.#previewDrag = undefined;
    this.#releasePreviewDragCapture(drag);
    if (!drag.active) return;
    this.requestUpdate();
    const node =
      this.document === drag.map.document
        ? findOutlineLocation(drag.map.document.roots, drag.nodeId)?.node
        : undefined;
    const option = drag.map.drop?.option ?? drag.target;
    const current = drag.map.drop
      ? this.#mapDropAt(event, drag)?.option
      : this.canvasDirectManipulation === true && this.#paletteCanvasPoint(event)
        ? drag.target
        : undefined;
    if (
      !node ||
      !option ||
      option !== current ||
      !this.#canMoveFromMap(node) ||
      !this.#canMoveNodeTo(node, option.destination)
    ) {
      this.#announce('studio.shell/announce-drag-cancelled', { label: drag.label });
      return;
    }
    this.#moveNodeToOption(node, option);
  }

  /** A wireframe shows the same declared grid as the page, bounded by panel space. */
  #mapColumns(node: BlueprintNode, slot: string): number {
    if (slot !== 'items' || (node.type !== block.columns && node.type !== block.grid)) return 1;
    const viewport = this.activeViewport?.id ?? 'expanded';
    const overrides = node.responsive?.columns;
    const columns =
      overrides?.[viewport] ??
      (viewport === 'expanded' ? overrides?.medium : undefined) ??
      overrides?.compact ??
      node.properties.columns;
    return typeof columns === 'number' && Number.isInteger(columns) && columns > 0
      ? Math.min(columns, 12)
      : 1;
  }

  /** Resolve titles through the supplied read adapter, keeping the binding intact. */
  #mapCaption(node: BlueprintNode): string | undefined {
    if (node.type === block.section || node.type === block.stack || node.type === block.columns) {
      for (const child of Object.values(node.slots).flat()) {
        const caption = this.#mapCaption(child);
        if (caption) return caption;
      }
    }
    const source =
      node.type === block.heading
        ? node.bindings.text?.source
        : node.type === block.callToAction
          ? node.bindings.label?.source
          : node.type === block.card ||
              node.type === block.callout ||
              node.type === block.article ||
              node.type === block.notice ||
              node.type === block.accordionItem ||
              node.type === block.tab
            ? node.bindings.title?.source
            : undefined;
    const value =
      source?.kind === 'entry-field'
        ? this.entryValues?.read(source.fieldPath)
        : source?.kind === 'static-value'
          ? source.value
          : undefined;
    return typeof value === 'string' ? value.trim().slice(0, 100) : undefined;
  }

  /** The hover shortcuts mirror controls available by selecting the row. */
  #renderMapShortcuts(node: BlueprintNode): TemplateResult {
    const destination = this.#offeredDestination(
      afterDestination(this.document?.roots ?? [], node.id),
    );
    return html`
      <div class="map-shortcuts">
        <button
          type="button"
          class="map-actions"
          title=${this.#text('studio.shell/block-actions')}
          aria-label=${this.#text('studio.shell/block-actions')}
          @click=${(): void => {
            this.#actionsNodeId = node.id;
            this.#selectNode(node.id);
            this.#pendingFocusNodeId = node.id;
            this.requestUpdate();
          }}
        >
          ${builderIcon('more')}
        </button>
        ${
          !this.#isReadOnly() &&
          (this.inspectorMode === undefined || this.inspectorMode === 'blueprint') &&
          this.#canMutateNode(node, 'studio.command/duplicate-node')
            ? html`<button
                type="button"
                class="map-duplicate"
                title=${this.#text('studio.shell/duplicate')}
                aria-label=${this.#text('studio.shell/duplicate')}
                @click=${(): void => this.#duplicateNode(node)}
              >
                ${builderIcon('duplicate')}
              </button>`
            : nothing
        }
      </div>
      ${
        destination === undefined
          ? nothing
          : this.#renderAddButton(
              'map-after',
              this.#text('studio.shell/add-block-after'),
              destination,
            )
      }
    `;
  }

  #renderSlotSection(
    node: BlueprintNode,
    slot: string,
    children: readonly BlueprintNode[],
    nested: boolean,
    options: { add?: boolean; simple?: boolean } = {},
  ): TemplateResult {
    const slotText = this.#slotLabel(node, slot);
    const empty = children.length === 0;
    const level = options.add === true;
    const destination = level || empty ? this.#slotDestination(node, slot) : undefined;
    const drop = this.#previewDrag?.map?.drop;
    return html`
      <section
        class="node-children map-slot"
        aria-label=${slotText}
        data-parent-id=${node.id}
        data-slot=${slot}
        data-level=${String(level)}
        data-simple=${options.simple ? 'true' : nothing}
        data-drop=${drop?.nodeId === node.id && drop.slot === slot ? drop.edge : nothing}
      >
        <span class="outline-slot-label">${slotText}</span>
        ${
          empty
            ? nothing
            : html`<ul
                class="tree"
                data-columns=${String(this.#mapColumns(node, slot))}
                ${ref(columnMap(node, this.activeViewport, this.#mapColumns(node, slot)))}
              >
                ${children.map((child) => this.#renderOutlineNode(child, { nested }))}
              </ul>`
        }
        ${
          level || (empty && destination !== undefined)
            ? html`<div class="outline-level-add">
                ${this.#renderAddButton(
                  level ? 'outline-add-into' : 'map-add-empty',
                  this.#text('studio.shell/add-block-into', { slot: this.#slotName(node, slot) }),
                  destination,
                  slot,
                  node.id,
                )}
              </div>`
            : nothing
        }
      </section>
    `;
  }

  #renderOutlineNode(node: BlueprintNode, options: { nested: boolean }): TemplateResult {
    const definition = this.#findDefinition(node);
    const selected = this.selectedNodeId === node.id;
    const showActions =
      selected &&
      ((node.type !== block.grid && node.id !== this.#returnedNodeId) ||
        this.#actionsNodeId === node.id);
    // Preserve the authored order, including undeclared non-empty slots.
    // Empty, declared slots follow so a drop can also start a new column.
    const nested =
      options.nested && node.type !== block.grid
        ? [
            ...Object.entries(node.slots).filter(([, children]) => children.length > 0),
            ...(definition?.slots ?? [])
              .filter(({ id }) => !node.slots[id]?.length)
              .map(({ id }): [string, BlueprintNode[]] => [id, []]),
          ]
        : [];
    const [onlySlot] = nested;
    const simple =
      nested.length === 1 &&
      onlySlot !== undefined &&
      (node.type === block.section ||
        node.type === block.columns ||
        node.type === block.grid ||
        node.type === block.stack ||
        (onlySlot[1].length > 0 && definition?.slots[0]?.id === onlySlot[0]));
    const hovered = this.#entryHovered(node);
    const drag = this.#previewDrag;
    const drop = drag?.map?.drop;
    const linked = Object.values(node.bindings).some(
      (binding) => binding.source.kind !== 'static-value',
    );
    const label = this.#nodeLabel(node);
    const column = columnPosition(this.document?.roots ?? [], node.id);
    const caption =
      node.type === block.stack || node.type === block.columns ? undefined : this.#mapCaption(node);
    const canDrag = this.#canMoveFromMap(node);
    return html`
      <li
        class="map-item"
        data-drop=${drop?.nodeId === node.id && drop.slot === undefined ? drop.edge : nothing}
        data-section=${String(node.type === block.section)}
        data-columns-block=${node.type === block.columns ? 'true' : nothing}
      >
        <div
          class="map-row"
          data-node-id=${node.id}
          @pointerenter=${(): void => {
            this.hoveredNodeId = node.id;
          }}
          @pointerleave=${(): void => {
            if (this.hoveredNodeId === node.id) this.hoveredNodeId = undefined;
          }}
        >
          <button
            type="button"
            class="outline-entry"
            data-node-id=${node.id}
            data-hovered=${String(hovered)}
            data-carrying=${drag?.active === true && drag.nodeId === node.id ? 'true' : nothing}
            aria-pressed=${String(selected)}
            aria-label=${column ? label : nothing}
            aria-description=${linked ? this.#text('studio.shell/map-linked') : nothing}
            title=${caption ? `${label} · ${caption}` : label}
            @click=${(event: MouseEvent): void => {
              if (event.detail !== 0 && this.#mapMoved) return;
              const row = event.currentTarget;
              if (row instanceof HTMLElement) {
                const outline = row.closest('aside.outline');
                if (outline) {
                  this.#returnRow = {
                    nodeId: node.id,
                    offset: row.getBoundingClientRect().top - outline.getBoundingClientRect().top,
                  };
                }
              }
              this.hoveredNodeId = undefined;
              this.#activateNodeEditing(node.id);
            }}
            @keydown=${(event: KeyboardEvent): void => {
              this.#onOutlineKeydown(event, node);
            }}
            @pointerdown=${(event: PointerEvent): void => this.#beginMapDrag(event, node, canDrag)}
            @pointermove=${(event: PointerEvent): void => this.#moveMapDrag(event)}
            @pointerup=${(event: PointerEvent): void => this.#endMapDrag(event)}
            @pointercancel=${(event: PointerEvent): void => this.#onPreviewCanvasPointerCancel(event)}
            @lostpointercapture=${(event: PointerEvent): void => this.#onPreviewCanvasPointerCancel(event)}
            @pointerenter=${(): void => {
              this.hoveredNodeId = node.id;
            }}
            @pointerleave=${(event: PointerEvent): void => {
              const next = event.relatedTarget;
              if (
                next instanceof Element &&
                next.closest('.map-row') === (event.currentTarget as Element).parentElement
              )
                return;
              if (this.hoveredNodeId === node.id) this.hoveredNodeId = undefined;
            }}
            @focus=${(): void => {
              this.focusedEntryNodeId = node.id;
            }}
            @blur=${(): void => {
              if (this.focusedEntryNodeId === node.id) this.focusedEntryNodeId = undefined;
            }}
          >
            ${canDrag ? html`<span class="map-handle" title=${this.#text('studio.shell/map-drag')} aria-hidden="true"></span>` : nothing}
            ${builderIcon(node.type)}
            <span class="map-label"
              >${column ? this.#text('studio.shell/columns-cell', { number: String(column.position) }) : label}</span
            >
            ${
              definition === undefined
                ? html`<span class="unresolved"
                    >${this.#text('studio.shell/unresolved-block')}</span
                  >`
                : nothing
            }
            ${caption ? html`<span class="map-caption" aria-hidden="true" dir="auto">${caption}</span>` : nothing}
            ${linked ? html`<span class="map-link" aria-hidden="true" title=${this.#text('studio.shell/map-linked')}>${builderIcon('link')}</span>` : nothing}
          </button>
          ${!showActions && hovered && !drag?.active ? this.#renderMapShortcuts(node) : nothing}
        </div>
        ${showActions ? this.#renderOutlineControls(node) : nothing}
        ${nested.map(([slot, children]) => this.#renderSlotSection(node, slot, children, true, { simple }))}
      </li>
    `;
  }

  /**
   * The rendered-preview edit control lives in the sticky toolbar. It keeps
   * its class, accessible name and pressed state; the local canvas, which
   * forces direct manipulation on, renders none.
   */
  #renderCanvasEditToggle(): TemplateResult | typeof nothing {
    if (this.#usesLocalCanvas()) return nothing;
    const available = this.#previewCapabilityAvailable() && this.previewBinding !== undefined;
    const state = available ? (this.previewState ?? 'connecting') : 'unavailable';
    if (!available || state !== 'current' || this.canvasGeometry === undefined) {
      return nothing;
    }
    return html`
      <button
        type="button"
        class="canvas-edit-toggle"
        aria-pressed=${this.canvasDirectManipulation === true ? 'true' : 'false'}
        @click=${(): void => {
          this.canvasDirectManipulation = this.canvasDirectManipulation !== true;
          if (!this.canvasDirectManipulation && this.#previewDrag !== undefined) {
            this.#cancelDrag();
          }
          this.#announce('studio.shell/announce-canvas-mode', {
            state: this.#text(
              this.canvasDirectManipulation
                ? 'studio.shell/canvas-mode-editing'
                : 'studio.shell/canvas-mode-interacting',
            ),
          });
        }}
      >
        ${this.#text('studio.shell/canvas-edit-toggle')}
      </button>
    `;
  }

  #renderPreview(): TemplateResult {
    if (this.#usesLocalCanvas()) return this.#renderLocalCanvas();
    const available = this.#previewCapabilityAvailable() && this.previewBinding !== undefined;
    const state = available ? (this.previewState ?? 'connecting') : 'unavailable';
    const statusKey: StudioMessageKey =
      state === 'closed'
        ? 'studio.shell/preview-closed'
        : state === 'connecting'
          ? 'studio.shell/preview-connecting'
          : state === 'current'
            ? 'studio.shell/preview-current'
            : state === 'rendering'
              ? 'studio.shell/preview-rendering'
              : state === 'stale'
                ? 'studio.shell/preview-stale'
                : 'studio.shell/preview-unavailable';
    return html`
      <section
        class="preview-region"
        data-preview-state=${state}
        aria-label=${this.#text('studio.shell/preview-label')}
      >
        <h2 class="assistive">${this.#text('studio.shell/preview-heading')}</h2>
        <div class="preview-status">
          ${this.#text(statusKey)}
          ${this.previewBinding?.editByDefault ? this.#renderPageAction() : nothing}
        </div>
        ${
          available && state !== 'closed'
            ? html`
                <div
                  class="preview-stage"
                  role="group"
                  aria-label=${this.#text('studio.shell/preview-label')}
                  tabindex="0"
                  @keydown=${(event: KeyboardEvent): void => {
                    this.#onPreviewStageKeydown(event);
                  }}
                  @pointermove=${(event: PointerEvent): void => {
                    this.#onPreviewStagePointerMove(event);
                  }}
                  @pointerleave=${(): void => {
                    this.#onPreviewStagePointerLeave();
                  }}
                >
                  <slot
                    class="preview-surface-slot"
                    name="preview"
                    @slotchange=${(): void => {
                      queueMicrotask(() => {
                        this.refreshPreviewGeometry();
                      });
                    }}
                  ></slot>
                  ${this.#renderPreviewCanvasOverlay()}
                </div>
                ${this.#renderPreviewCanvasStatus()}
              `
            : nothing
        }
      </section>
    `;
  }

  #renderPreviewCanvasOverlay(): TemplateResult | typeof nothing {
    const geometry = this.canvasGeometry;
    if (geometry === undefined || geometry.viewport.width <= 0 || geometry.viewport.height <= 0) {
      return nothing;
    }
    const indicator =
      this.#previewDrag?.active === true
        ? this.#previewDrag.target?.indicator
        : this.#paletteDrag?.active === true && !this.#paletteDrag.cancelled
          ? this.#paletteDrag.target?.indicator
          : undefined;
    const measurements = Object.entries(geometry.measurements).sort(([left], [right]) => {
      // Paint ancestors before descendants. Bringing the selected parent to
      // the front would make every nested block impossible to click.
      const roots = this.document?.roots ?? [];
      return findAncestry(roots, left).length - findAncestry(roots, right).length;
    });
    return html`
      <svg
        class="preview-canvas-overlay"
        data-interactive=${this.canvasDirectManipulation === true ? 'true' : 'false'}
        width=${String(geometry.viewport.width)}
        height=${String(geometry.viewport.height)}
        viewBox=${`0 0 ${geometry.viewport.width} ${geometry.viewport.height}`}
        preserveAspectRatio="xMinYMin meet"
        aria-hidden="true"
        @pointermove=${(event: PointerEvent): void => {
          this.#onPreviewCanvasPointerMove(event);
        }}
        @pointerup=${(event: PointerEvent): void => {
          this.#onPreviewCanvasPointerUp(event);
        }}
        @pointercancel=${(event: PointerEvent): void => {
          this.#onPreviewCanvasPointerCancel(event);
        }}
      >
        ${measurements.flatMap(([nodeId, rects]) =>
          rects.map(
            (rect, index) => svg`
              <rect
                class="preview-canvas-region"
                data-node-id=${nodeId}
                data-rect-index=${String(index)}
                data-hovered=${this.hoveredNodeId === nodeId ? 'true' : 'false'}
                data-focused=${this.focusedEntryNodeId === nodeId ? 'true' : 'false'}
                data-selected=${this.selectedNodeId === nodeId ? 'true' : 'false'}
                x=${String(rect.x)}
                y=${String(rect.y)}
                width=${String(rect.width)}
                height=${String(rect.height)}
                @pointerenter=${(): void => {
                  this.hoveredNodeId = nodeId;
                }}
                @pointerleave=${(): void => {
                  if (this.hoveredNodeId === nodeId) this.hoveredNodeId = undefined;
                }}
                @pointerdown=${(event: PointerEvent): void => {
                  this.#onPreviewCanvasPointerDown(event, nodeId);
                }}
                @dblclick=${(event: MouseEvent): void => {
                  event.preventDefault();
                  this.#activateNodeEditing(nodeId);
                }}
              ></rect>
            `,
          ),
        )}
        ${this.#renderAddZoneBands(geometry)}
        ${
          indicator === undefined
            ? nothing
            : svg`
                <rect
                  class="preview-canvas-drop-indicator"
                  x=${String(indicator.x)}
                  y=${String(indicator.y)}
                  width=${String(indicator.width)}
                  height=${String(indicator.height)}
                ></rect>
              `
        }
      </svg>
      ${this.#renderCanvasTools(geometry)}
    `;
  }

  /** The same permission-checked commands are available in the inspector and on the page.
   * Use the accepted measurement coordinate system. Never inspect the preview document. */
  #renderCanvasTools(geometry: StudioPreviewGeometry): TemplateResult | typeof nothing {
    const id = this.selectedNodeId;
    if (
      this.siteView ||
      !id ||
      !this.canvasDirectManipulation ||
      this.#isReadOnly() ||
      this.#previewDrag?.active ||
      this.#paletteDrag?.active ||
      (this.inspectorMode !== undefined && this.inspectorMode !== 'blueprint')
    )
      return nothing;
    const roots = this.document?.roots ?? [];
    const node = findOutlineLocation(roots, id)?.node;
    const rect = boundingPreviewRect(geometry.measurements[id] ?? []);
    const { width, height } = geometry.viewport;
    if (
      !rect ||
      !node ||
      width < 144 ||
      rect.width <= 0 ||
      rect.height <= 0 ||
      rect.y + rect.height <= 0 ||
      rect.y >= height ||
      rect.x >= width ||
      rect.x + rect.width <= 0
    )
      return nothing;
    const top = rect.y >= 36 ? rect.y - 36 : rect.y + rect.height + 2;
    if (top + 34 > height) return nothing;
    const left = Math.min(width - 140, Math.max(0, rect.x + rect.width - 140));
    const edit = this.#text('studio.shell/canvas-edit-block', { label: this.#nodeLabel(node) });
    const duplicate = this.#text('studio.shell/duplicate');
    const remove = this.#text('studio.shell/delete');
    return html`<svg class="canvas-tool-layer" width=${String(width)} height=${String(height)}>
      <foreignObject x=${String(left)} y=${String(top)} width="140" height="34">
        <div
          class="canvas-tools"
          role="group"
          aria-label=${this.#text('studio.shell/selection-actions')}
        >
          <button
            type="button"
            title=${edit}
            aria-label=${this.#text('studio.shell/outline-edit')}
            @click=${(): void => this.#activateNodeEditing(id)}
          >
            ${builderIcon('edit')}
          </button>
          <button
            type="button"
            title=${duplicate}
            aria-label=${duplicate}
            ?disabled=${!this.#canMutateNode(node, 'studio.command/duplicate-node')}
            @click=${(): void => this.#duplicateNode(node)}
          >
            ${builderIcon('duplicate')}
          </button>
          ${this.#renderAddButton(
            'canvas-insert-after',
            this.#text('studio.shell/selection-add-after'),
            this.#offeredDestination(afterDestination(roots, id)),
          )}
          <button
            type="button"
            title=${remove}
            aria-label=${remove}
            ?disabled=${!this.#canMutateNode(node, 'studio.command/remove-node')}
            @click=${(): void => this.#deleteNode(node)}
          >
            ${builderIcon('delete')}
          </button>
        </div>
      </foreignObject>
    </svg>`;
  }

  /**
   * The dashed band of every empty slot of a pure container (a block with
   * slots and no content ports) with a measured parent, in that slot's share
   * of the parent (the drop-indicator formula), painted above the region
   * rects. The band is pointer-transparent, so the container under it keeps
   * selection, drag and double-click; only its centred `+` disc takes a
   * pointer. Presentation only (the overlay is `aria-hidden`): the native
   * button list under the stage offers the same destinations, also for the
   * empty slots of content blocks, which draw no band over their content.
   * Drawn always on the local canvas, and on a host preview only in edit
   * mode, where the overlay takes pointer input.
   */
  #renderAddZoneBands(geometry: StudioPreviewGeometry): TemplateResult[] | typeof nothing {
    if (!this.#usesLocalCanvas() && this.canvasDirectManipulation !== true) {
      return nothing;
    }
    return this.#addZones().flatMap(({ destination, node, slot }) => {
      const parentRect = boundingPreviewRect(geometry.measurements[node.id] ?? []);
      const definition = this.#findDefinition(node);
      const slots = definition?.ports.length === 0 ? definition.slots : [];
      const index = slots.findIndex((candidate) => candidate.id === slot);
      if (parentRect === undefined || index < 0) {
        return [];
      }
      const { height, width, x, y } = emptySlotBand(parentRect, index, slots.length);
      const enter = (): void => {
        this.hoveredNodeId = node.id;
      };
      const leave = (): void => {
        if (this.hoveredNodeId === node.id) this.hoveredNodeId = undefined;
      };
      // pointerup, not pointerdown: a drag that ends over the disc keeps its own outcome.
      const add = (event: PointerEvent): void => {
        if (
          event.button === 0 &&
          event.pointerId !== this.#cancelledPointerId &&
          this.#previewDrag?.active !== true &&
          this.#paletteDrag?.active !== true
        ) {
          this.#beginInsert(destination);
        }
      };
      const cx = String(x + width / 2);
      const cy = String(y + height / 2);
      return [
        svg`<g class="preview-canvas-add-zone" data-parent-id=${node.id} data-slot=${slot}><rect x=${String(x)} y=${String(y)} width=${String(width)} height=${String(height)}></rect><circle cx=${cx} cy=${cy} r="16" @pointerenter=${enter} @pointerleave=${leave} @pointerup=${add}></circle><text x=${cx} y=${cy}>+</text></g>`,
      ];
    });
  }

  /**
   * The parity path of the on-page bands: one native button per empty
   * container, rendered once under the stage whatever the preview state, so
   * adding into an empty container never needs geometry or a pointer. Each
   * name carries the parent's id, so two equal containers never share one.
   */
  #renderAddZoneList(): TemplateResult | typeof nothing {
    const zones = this.#addZones();
    const name = this.#text('studio.shell/canvas-add-zones');
    return zones.length === 0
      ? nothing
      : html`<div class="canvas-add-zones" role="group" aria-label=${name}>
          <span>${name}</span>${zones.map(({ destination, node, slot }) =>
            this.#renderAddButton(
              'canvas-add-into',
              this.#text('studio.shell/canvas-add-into', {
                parent: `${this.#nodeLabel(node)} (${node.id})`,
                slot: this.#slotName(node, slot),
              }),
              destination,
              slot,
              node.id,
            ),
          )}
        </div>`;
  }

  #addDestinationLabel(): string {
    const region = this.localCanvasContext?.renderContext?.editingRegion;
    return this.#text(
      region === 'header'
        ? 'studio.shell/region-add-header'
        : region === 'footer'
          ? 'studio.shell/region-add-footer'
          : 'studio.shell/add-to-page',
    );
  }

  // A starter is an ordinary insertion batch, with no page data or pattern lock.
  // The two columns and both editable blocks share a single undo step.
  #regionStarter(area: 'header' | 'footer'): TemplateResult | typeof nothing {
    const catalog = this.#columnsCatalog();
    const text = area === 'footer' ? block.richText : block.heading;
    const copy = this.#activeDefinitions().find((entry) => entry.type === text);
    const action = this.#activeDefinitions().find((entry) => entry.type === block.callToAction);
    const accepts = catalog?.stack.slots.find((slot) => slot.id === 'items')?.accepts.types;
    const limits = this.configuration?.session.limits;
    if (
      !catalog ||
      !copy ||
      !action ||
      !accepts?.includes(text) ||
      !accepts.includes(action.type) ||
      !this.#permits('studio.command/batch') ||
      !this.#canInsertDefinition(catalog.columns) ||
      (limits && (limits.maxCommandBatch < 5 || limits.maxChildrenPerSlot < 2))
    )
      return nothing;
    const label = this.#text(
      area === 'footer'
        ? 'studio.shell/region-footer-starter'
        : 'studio.shell/region-header-starter',
    );
    const apply = () => {
      if (
        !this.document ||
        this.document.roots.length ||
        !this.#session ||
        !this.#permits('studio.command/batch') ||
        !this.#canInsertDefinition(catalog.columns)
      )
        return;
      const taken = new Set<NodeId>();
      const destination = { position: 0 };
      const plan = planColumnsInsertion({
        allocateId: (base) => this.#allocateNodeId(base, taken),
        count: 2,
        destination,
        stackVersion: catalog.stack.version,
        version: catalog.columns.version,
      });
      const words = this.#text('studio.shell/region-site-name');
      const content = {
        type: 'doc',
        content: [{ type: 'paragraph', content: [{ type: 'text', text: '© ' + words }] }],
      };
      const operations = plan.command.payload.operations;
      for (const [index, parentNodeId] of plan.stackNodeIds.entries()) {
        const link = index === 1;
        const type = link ? block.callToAction : text;
        const port = link ? 'label' : area === 'footer' ? 'content' : 'text';
        const value = link
          ? this.#text('studio.shell/region-home')
          : area === 'footer'
            ? content
            : words;
        operations.push({
          type: 'studio.command/insert-node',
          payload: {
            destination: { parentNodeId, slot: 'items', position: 0 },
            node: {
              id: this.#allocateNodeId(link ? 'home' : 'name', taken),
              type,
              version: link ? action.version : copy.version,
              authoring: { mode: 'content' },
              slots: {},
              properties: link
                ? { appearance: 'link', href: '/' }
                : coreProductionInitialProperties(type),
              bindings: {
                [port]: {
                  source: { kind: 'static-value', value },
                  onError: 'error',
                  onNull: 'empty',
                  transforms: [],
                },
              },
            },
          },
        });
      }
      if (
        this.#dispatchInsertRequest(
          {
            ...this.#insertRequestDetail(catalog.columns, destination),
            operations: structuredClone(operations),
          },
          label,
        ) &&
        this.#runShellCommand({
          ...this.#commandEnvelope(this.document, this.#session),
          ...plan.command,
        })
      )
        this.#completeInsert(plan.columnsNodeId, label);
    };
    return html`<button type="button" data-region-starter=${area} @click=${apply}>
      ${renderPatternPreview('studio.pattern/document-header')}${label}
    </button>`;
  }

  /** The initial choices match the destination. All patterns remain in the library. */
  #renderEmptyPageZone(): TemplateResult {
    const catalog = this.#columnsCatalog();
    const destination = this.#pageDestination();
    const canStartColumns =
      destination !== undefined &&
      catalog !== undefined &&
      this.#canInsertDefinition(catalog.columns);
    const region = this.localCanvasContext?.renderContext?.editingRegion;
    const starters =
      region || destination === undefined
        ? []
        : this.#activePatterns().filter(
            (pattern) =>
              ['studio.pattern/hero', 'studio.pattern/feature-grid'].includes(pattern.id) &&
              this.#patternDestination(pattern) !== undefined,
          );
    return html`<div class="canvas-add-zone">
      ${
        starters.length === 0 && !canStartColumns
          ? nothing
          : html` <h2>${this.#text('studio.shell/canvas-start')}</h2>
              <div class="canvas-starters">
                ${region ? this.#regionStarter(region) : nothing}
                ${starters.map(
                  (pattern) =>
                    html`<button
                      type="button"
                      aria-label=${this.#text('studio.shell/canvas-start-with', { label: referenceText(pattern.label) })}
                      @click=${(): void => this.#applyPattern(pattern)}
                    >
                      ${renderPatternPreview(pattern.id)}${referenceText(pattern.label)}
                    </button>`,
                )}
                ${
                  !canStartColumns
                    ? nothing
                    : (region ? [1, ...COLUMN_COUNTS] : [2])
                        .filter(
                          (count) =>
                            !region ||
                            (this.#permits('studio.command/batch') &&
                              count < (this.configuration?.session.limits.maxCommandBatch ?? 100) &&
                              count <=
                                (this.configuration?.session.limits.maxChildrenPerSlot ?? 1000)),
                        )
                        .map((count) => {
                          const label =
                            count === 1
                              ? this.#text('studio.shell/region-one')
                              : this.#text('studio.shell/add-columns', {
                                  count: String(count),
                                });
                          return html`<button
                            type="button"
                            data-region-columns=${region ? count : nothing}
                            aria-label=${this.#text('studio.shell/canvas-start-with', { label })}
                            @click=${(): void => this.#requestColumnsInsert(count)}
                          >
                            ${renderColumnsPreview(count)}${label}
                          </button>`;
                        })
                }
              </div>`
      }
      <p>${this.#text('studio.shell/canvas-empty')}</p>
      ${this.#renderAddButton('canvas-add-page', this.#addDestinationLabel(), destination)}
    </div>`;
  }

  /** The add layer's header line naming a destination chosen through a `+`. */
  #renderLibraryDestination(): TemplateResult | typeof nothing {
    const destination = this.pendingInsertDestination;
    const text = destination === undefined ? undefined : this.#destinationText(destination);
    return text === undefined
      ? nothing
      : html`<p class="library-destination" id="library-destination">
          ${this.#text('studio.shell/add-destination', { destination: text })}
        </p>`;
  }

  /**
   * The `2 columns`, `3 columns` and `4 columns` cards: a columns block with
   * that many stack children as one batch. Hidden unless the active catalog
   * has both core layout definitions and the columns slot accepts stacks.
   */
  #renderColumnsCards(): TemplateResult[] | typeof nothing {
    const catalog = this.#columnsCatalog();
    if (catalog === undefined) {
      return nothing;
    }
    const disabled = !this.#canInsertDefinition(catalog.columns);
    return COLUMN_COUNTS.flatMap((count) => {
      const label = this.#text('studio.shell/add-columns', { count: String(count) });
      return this.#matchesLibrary(label)
        ? [
            html`<li>
              <button
                type="button"
                class="palette-columns"
                data-columns=${String(count)}
                ?disabled=${disabled}
                @click=${(): void => {
                  if (!this.#consumePaletteClick()) this.#requestColumnsInsert(count);
                }}
                @pointerdown=${(event: PointerEvent): void => {
                  this.#onPaletteBlockPointerDown(event, catalog.columns, {
                    kind: 'columns',
                    count,
                  });
                }}
              >
                ${renderColumnsPreview(count)}${label}
              </button>
            </li>`,
          ]
        : [];
    });
  }

  /** A pointer-transparent label follows a carry, including over the panel.
   * Only the measured indicator on the page determines where a drop lands. */
  #renderCarryLabel(): TemplateResult | typeof nothing {
    const drag = this.#previewDrag ?? this.#paletteDrag;
    if (!drag?.active || ('cancelled' in drag && drag.cancelled) || !this.#carryPoint)
      return nothing;
    const { x, y } = this.#carryPoint;
    return html`<svg aria-hidden="true" class="carry-label" width="100%" height="100%">
      <svg x=${String(x)} y=${String(y)} width="148" height="32">
        <rect width="148" height="32" rx="6"></rect>
        <text x="74" y="21" text-anchor="middle">${drag.label}</text>
      </svg>
    </svg>`;
  }

  #trackCarry(event: PointerEvent): void {
    const bounds = this.shadowRoot?.querySelector('.workspace')?.getBoundingClientRect();
    if (bounds === undefined) return;
    this.#carryPoint = {
      x: Math.max(0, Math.min(bounds.width - 148, event.clientX - bounds.left + 14)),
      y: Math.max(0, Math.min(bounds.height - 32, event.clientY - bounds.top + 18)),
    };
  }

  #renderPreviewCanvasStatus(): TemplateResult | typeof nothing {
    const drag = this.#previewDrag;
    if (drag?.active === true && drag.target !== undefined) {
      return html`
        <p class="preview-canvas-status">
          ${this.#text('studio.shell/visual-drop-target', {
            destination: drag.target.label,
            label: drag.label,
          })}
        </p>
      `;
    }
    const insertion = this.#paletteDrag;
    if (insertion?.active !== true || insertion.cancelled || insertion.target === undefined) {
      return nothing;
    }
    return html`
      <p class="preview-canvas-status">
        ${this.#text('studio.shell/visual-insert-target', {
          destination: insertion.target.label,
          label: insertion.label,
        })}
      </p>
    `;
  }

  #onPreviewCanvasPointerDown(event: PointerEvent, nodeId: NodeId): void {
    if (
      this.canvasDirectManipulation !== true ||
      event.button !== 0 ||
      this.#previewDrag !== undefined
    ) {
      return;
    }
    const document = this.document;
    const node =
      document === undefined ? undefined : findOutlineLocation(document.roots, nodeId)?.node;
    if (node === undefined) {
      return;
    }
    const destinations = this.#moveDestinations(node);
    if (destinations.length === 0) {
      // Nothing to drag (a lone root, for example): the press is a page click,
      // which selects, reveals the entry and opens the details view, exactly
      // as a press released without a drag does for a movable block.
      this.#selectFromPage(nodeId);
      return;
    }
    this.#selectNode(nodeId, { revealOnCanvas: false });
    const drag: PreviewCanvasDragState = {
      active: false,
      label: this.#nodeLabel(node),
      nodeId,
      originX: event.clientX,
      originY: event.clientY,
      pointerId: event.pointerId,
    };
    const target = event.currentTarget;
    if (target instanceof Element) {
      drag.capture = target;
      try {
        target.setPointerCapture(event.pointerId);
      } catch {
        // Capture is progressive; the overlay-level handlers remain active.
      }
    }
    this.#previewDrag = drag;
  }

  #onPreviewCanvasPointerMove(event: PointerEvent): void {
    const drag = this.#previewDrag;
    if (drag?.pointerId !== event.pointerId) {
      return;
    }
    if (
      !drag.active &&
      Math.hypot(event.clientX - drag.originX, event.clientY - drag.originY) < 4
    ) {
      return;
    }
    drag.active = true;
    this.#trackCarry(event);
    const point = this.#previewCanvasPoint(event);
    const document = this.document;
    const node =
      document === undefined ? undefined : findOutlineLocation(document.roots, drag.nodeId)?.node;
    if (point !== undefined && node !== undefined) {
      const target = this.#resolvePreviewDropTarget(node, point.x, point.y);
      if (target === undefined) {
        delete drag.target;
      } else {
        drag.target = target;
      }
    }
    this.requestUpdate();
  }

  #onPreviewCanvasPointerUp(event: PointerEvent): void {
    const drag = this.#previewDrag;
    if (drag?.pointerId !== event.pointerId) {
      return;
    }
    this.#previewDrag = undefined;
    this.#releasePreviewDragCapture(drag);
    this.requestUpdate();
    if (!drag.active) {
      this.#selectFromPage(drag.nodeId);
      return;
    }
    const document = this.document;
    const node =
      document === undefined ? undefined : findOutlineLocation(document.roots, drag.nodeId)?.node;
    if (node === undefined || drag.target === undefined) {
      this.#announce('studio.shell/announce-drag-cancelled', { label: drag.label });
      return;
    }
    this.#moveNodeToOption(node, drag.target);
  }

  #onPreviewCanvasPointerCancel(event: PointerEvent): void {
    if (this.#previewDrag?.pointerId === event.pointerId) {
      this.#cancelDrag();
    }
  }

  #releasePreviewDragCapture(drag: PreviewCanvasDragState): void {
    try {
      if (drag.capture?.hasPointerCapture(drag.pointerId) === true) {
        drag.capture.releasePointerCapture(drag.pointerId);
      }
    } catch {
      // The capture may already have been revoked by disconnection.
    }
  }

  #previewCanvasPoint(event: PointerEvent): { x: number; y: number } | undefined {
    const geometry = this.canvasGeometry;
    const target = event.currentTarget;
    if (geometry === undefined || !(target instanceof SVGElement)) {
      return undefined;
    }
    const svg = target instanceof SVGSVGElement ? target : target.ownerSVGElement;
    if (svg === null) {
      return undefined;
    }
    const bounds = svg.getBoundingClientRect();
    if (bounds.width <= 0 || bounds.height <= 0) {
      return { x: event.clientX, y: event.clientY };
    }
    return {
      x: ((event.clientX - bounds.left) / bounds.width) * geometry.viewport.width,
      y: ((event.clientY - bounds.top) / bounds.height) * geometry.viewport.height,
    };
  }

  #resolvePreviewDropTarget(
    node: BlueprintNode,
    x: number,
    y: number,
  ): CanvasDropTarget | undefined {
    return this.#rankDropTarget(this.#previewDropTargets(node), x, y);
  }

  /**
   * Geometry ranks the already-valid destinations by distance; an exact tie
   * resolves toward the most specific (deepest) collection, then enumeration
   * order. Ranking never adds a destination the semantic layer refused.
   */
  #rankDropTarget(
    targets: readonly CanvasDropTarget[],
    x: number,
    y: number,
  ): CanvasDropTarget | undefined {
    let chosen: CanvasDropTarget | undefined;
    let distance = Number.POSITIVE_INFINITY;
    for (const target of targets) {
      const current = Math.hypot(target.distanceX - x, target.distanceY - y);
      if (
        current < distance ||
        (current === distance && (chosen === undefined || target.specificity > chosen.specificity))
      ) {
        chosen = target;
        distance = current;
      }
    }
    return chosen;
  }

  #previewDropTargets(node: BlueprintNode): CanvasDropTarget[] {
    return this.#dropTargetsFor(
      this.#moveDestinations(node),
      this.#moveCollections(node),
      node.type,
      node.id,
    );
  }

  /**
   * Every collection that may receive a fresh node of this definition: the
   * document roots outside hybrid composition, plus each slot whose accepted
   * types, hybrid bounds, and cardinality admit it. This is the same rule the
   * palette click, command palette, and outline paths derive their single
   * default destination from; the drop gesture only chooses among them.
   */
  #insertCollections(definition: BlockDefinition): MoveCollection[] {
    const document = this.document;
    if (document === undefined || !this.#permits('studio.command/insert-node')) {
      return [];
    }
    const hybrid = this.#session?.mode === 'hybrid';
    const collections: MoveCollection[] = [];
    if (!hybrid) {
      collections.push({
        collection: document.roots,
        label: this.#text('studio.shell/document-roots'),
        specificity: 0,
      });
    }
    const stack = document.roots.map((node) => ({ node, specificity: 1 }));
    while (stack.length > 0) {
      const current = stack.shift();
      if (current === undefined) {
        break;
      }
      const { node: parent, specificity } = current;
      const parentDefinition = this.#findDefinition(parent);
      for (const children of Object.values(parent.slots)) {
        stack.push(...children.map((node) => ({ node, specificity: specificity + 1 })));
      }
      for (const slot of parentDefinition?.slots ?? []) {
        if (!this.#slotAdmits(parent, slot, definition)) {
          continue;
        }
        collections.push({
          collection: parent.slots[slot.id] ?? [],
          label: this.#text('studio.shell/move-slot-collection', {
            parent: `${this.#nodeLabel(parent)} (${parent.id})`,
            slot: referenceText(slot.label),
          }),
          parentNodeId: parent.id,
          slot: slot.id,
          specificity,
        });
      }
    }
    return collections;
  }

  #insertDropTargets({ definition, item }: PaletteDragState): CanvasDropTarget[] {
    const collections = this.#insertCollections(definition);
    const destinations: MoveDestinationOption[] = [];
    for (const target of collections) {
      // The first root identifies candidate collections. Every other root
      // must fit in the same slot, including the combined cardinality.
      if (
        item.kind === 'pattern' &&
        target.parentNodeId !== undefined &&
        target.slot !== undefined &&
        !this.#patternFitsAt(item.pattern, {
          parentNodeId: target.parentNodeId,
          position: 0,
          slot: target.slot,
        })
      ) {
        continue;
      }
      for (let position = 0; position <= target.collection.length; position += 1) {
        const destination: CommandDestination = { position };
        if (target.parentNodeId !== undefined && target.slot !== undefined) {
          destination.parentNodeId = target.parentNodeId;
          destination.slot = target.slot;
        }
        destinations.push({
          destination,
          id: `${target.parentNodeId ?? 'document'}--${target.slot ?? 'roots'}--${position}`,
          label: this.#text('studio.shell/move-destination-option', {
            collection: target.label,
            count: String(target.collection.length + 1),
            position: String(position + 1),
          }),
        });
      }
    }
    return this.#dropTargetsFor(destinations, collections, definition.type, undefined);
  }

  /**
   * Converts semantic destinations into measured indicators. Ordered
   * boundaries come from sibling rectangles; an empty compatible slot receives
   * a deterministic band inside its measured parent; an empty document offers
   * the whole canvas as its first position for insertion only.
   */
  #dropTargetsFor(
    options: readonly MoveDestinationOption[],
    collections: readonly MoveCollection[],
    type: BlockType,
    excluded: NodeId | undefined,
  ): CanvasDropTarget[] {
    const geometry = this.canvasGeometry;
    const document = this.document;
    if (geometry === undefined || document === undefined) {
      return [];
    }
    const targets: CanvasDropTarget[] = [];
    for (const option of options) {
      const collection = collections.find(
        (candidate) =>
          candidate.parentNodeId === option.destination.parentNodeId &&
          candidate.slot === option.destination.slot,
      );
      if (collection === undefined) {
        continue;
      }
      const children = collection.collection.filter((candidate) => candidate.id !== excluded);
      const childRects = children.map((child) =>
        boundingPreviewRect(geometry.measurements[child.id] ?? []),
      );
      if (
        childRects.every((rect): rect is PreviewMarkerRect => rect !== undefined) &&
        childRects.length > 0
      ) {
        const target = collectionPositionTarget(childRects, option.destination.position);
        targets.push({
          ...option,
          distanceX: target.x + target.width / 2,
          distanceY: target.y + target.height / 2,
          indicator: target,
          specificity: collection.specificity,
        });
        continue;
      }
      if (children.length !== 0) {
        continue;
      }
      if (collection.parentNodeId === undefined) {
        if (excluded !== undefined) {
          continue;
        }
        const indicator: PreviewMarkerRect = {
          height: Math.max(4, geometry.viewport.height - 8),
          width: Math.max(4, geometry.viewport.width - 8),
          x: 4,
          y: 4,
        };
        targets.push({
          ...option,
          distanceX: indicator.x + indicator.width / 2,
          distanceY: indicator.y + indicator.height / 2,
          indicator,
          specificity: collection.specificity,
        });
        continue;
      }
      const parentRect = boundingPreviewRect(geometry.measurements[collection.parentNodeId] ?? []);
      const parent = findOutlineLocation(document.roots, collection.parentNodeId)?.node;
      if (parentRect === undefined || parent === undefined) {
        continue;
      }
      const slots =
        this.#findDefinition(parent)?.slots.filter((slot) => {
          const entries = parent.slots[slot.id] ?? [];
          return entries.length === 0 && slot.accepts.types.includes(type);
        }) ?? [];
      const slotIndex = Math.max(
        0,
        slots.findIndex((slot) => slot.id === collection.slot),
      );
      const indicator = emptySlotBand(parentRect, slotIndex, slots.length);
      targets.push({
        ...option,
        distanceX: indicator.x + indicator.width / 2,
        distanceY: indicator.y + indicator.height / 2,
        indicator,
        specificity: collection.specificity,
      });
    }
    return targets;
  }

  /**
   * Palette-to-canvas insertion is an enhancement (SR-017): a press stays an
   * ordinary click, four CSS pixels of movement begin carrying the block, and
   * the drop runs the card's native command at the geometry-ranked destination.
   * Escape and pointercancel change nothing.
   */
  #onPaletteBlockPointerDown(
    event: PointerEvent,
    definition: BlockDefinition | undefined,
    item: PaletteItem = { kind: 'block' },
  ): void {
    if (
      event.button !== 0 ||
      definition === undefined ||
      this.document === undefined ||
      (event.currentTarget instanceof HTMLButtonElement && event.currentTarget.disabled) ||
      this.#previewDrag !== undefined ||
      (this.#paletteDrag !== undefined && !this.#paletteDrag.cancelled) ||
      this.canvasGeometry === undefined ||
      !this.#permits('studio.command/insert-node')
    ) {
      return;
    }
    const drag: PaletteDragState = {
      active: false,
      cancelled: false,
      definition,
      document: this.document,
      item,
      label:
        item.kind === 'columns'
          ? this.#text('studio.shell/add-columns', { count: String(item.count) })
          : referenceText(item.kind === 'pattern' ? item.pattern.label : definition.label),
      originX: event.clientX,
      originY: event.clientY,
      pointerId: event.pointerId,
    };
    const capture = event.currentTarget;
    if (capture instanceof Element) {
      try {
        capture.setPointerCapture(event.pointerId);
        drag.capture = capture;
      } catch {
        // Pointer capture is unavailable in some embedding contexts; the
        // gesture then completes only while the pointer stays over the button.
      }
    }
    this.#paletteDrag = drag;
  }

  #onPaletteBlockPointerMove(event: PointerEvent): void {
    const drag = this.#paletteDrag;
    if (drag?.pointerId !== event.pointerId || drag.cancelled) {
      return;
    }
    if (
      !drag.active &&
      Math.hypot(event.clientX - drag.originX, event.clientY - drag.originY) < 4
    ) {
      return;
    }
    drag.active = true;
    this.#trackCarry(event);
    const point = this.#paletteCanvasPoint(event);
    const target =
      point === undefined
        ? undefined
        : this.#rankDropTarget(this.#insertDropTargets(drag), point.x, point.y);
    if (target === undefined) {
      delete drag.target;
    } else {
      drag.target = target;
    }
    this.requestUpdate();
  }

  #onPaletteBlockPointerUp(event: PointerEvent): void {
    const drag = this.#paletteDrag;
    if (drag?.pointerId !== event.pointerId) {
      return;
    }
    this.#paletteDrag = undefined;
    this.#releasePaletteDragCapture(drag);
    this.requestUpdate();
    if (!drag.active && !drag.cancelled) {
      // A plain press stays a click; the click path performs the insertion
      // and still offers host adapters their cancelable insert request.
      return;
    }
    this.#suppressFollowingPaletteClick();
    if (drag.cancelled) {
      return;
    }
    const destination = drag.target?.destination;
    const { definition, item } = drag;
    if (
      destination === undefined ||
      this.#paletteCanvasPoint(event) === undefined ||
      this.document !== drag.document ||
      !this.#activeDefinitions().includes(definition) ||
      !this.#canInsertAt(definition, destination) ||
      (item.kind === 'pattern' && !this.#activePatterns().includes(item.pattern))
    ) {
      this.#announce('studio.shell/announce-drag-cancelled', { label: drag.label });
      return;
    }
    if (item.kind === 'pattern') this.#applyPattern(item.pattern, destination);
    else if (item.kind === 'columns') this.#requestColumnsInsert(item.count, destination);
    else this.#insertDefinition(definition, destination);
  }

  #onPaletteBlockPointerCancel(event: PointerEvent): void {
    if (this.#paletteDrag?.pointerId === event.pointerId) {
      this.#cancelDrag();
    }
  }

  #suppressFollowingPaletteClick(): void {
    this.#suppressPaletteClick = true;
    // The browser dispatches the compatibility click in the same input task;
    // anything later is a new, deliberate activation.
    this.ownerDocument.defaultView?.setTimeout(() => {
      this.#suppressPaletteClick = false;
    }, 0);
  }

  #releasePaletteDragCapture(drag: PaletteDragState): void {
    try {
      if (drag.capture?.hasPointerCapture(drag.pointerId) === true) {
        drag.capture.releasePointerCapture(drag.pointerId);
      }
    } catch {
      // The capture may already have been revoked by disconnection.
    }
  }

  /** Maps a captured pointer onto the overlay's geometry viewport coordinates. */
  #paletteCanvasPoint(event: PointerEvent): { x: number; y: number } | undefined {
    const geometry = this.canvasGeometry;
    const overlay = this.shadowRoot?.querySelector<SVGSVGElement>('.preview-canvas-overlay');
    if (geometry === undefined || overlay === null || overlay === undefined) {
      return undefined;
    }
    const bounds = overlay.getBoundingClientRect();
    if (bounds.width <= 0 || bounds.height <= 0) {
      // Without layout (test DOM) the raw coordinates stand in for geometry;
      // a canvas hidden behind another narrow-screen sheet offers no target.
      return this.activePane === 'canvas' ? { x: event.clientX, y: event.clientY } : undefined;
    }
    if (
      event.clientX < bounds.left ||
      event.clientX > bounds.right ||
      event.clientY < bounds.top ||
      event.clientY > bounds.bottom
    ) {
      return undefined;
    }
    return {
      x: ((event.clientX - bounds.left) / bounds.width) * geometry.viewport.width,
      y: ((event.clientY - bounds.top) / bounds.height) * geometry.viewport.height,
    };
  }

  /**
   * Activating a rendered block (double-click, or Enter/F2 on the focused
   * canvas stage) keeps the page visible and moves the author to the block's
   * first typed control in the docked inspector. Value editing therefore stays
   * a canonical command over the Entry or Blueprint draft, never an edit of
   * the rendered markup.
   */
  #activateNodeEditing(nodeId: NodeId): void {
    if (
      this.document === undefined ||
      findOutlineLocation(this.document.roots, nodeId) === undefined
    ) {
      return;
    }
    this.#selectNode(nodeId, { smooth: this.#motionAllowed() });
    this.activePane = 'inspector';
    this.#openDetails(nodeId, { focus: 'control' });
  }

  #onPreviewStageKeydown(event: KeyboardEvent): void {
    if (event.key !== 'Enter' && event.key !== 'F2') {
      return;
    }
    if (event.currentTarget !== event.target || this.selectedNodeId === undefined) {
      return;
    }
    event.preventDefault();
    this.#activateNodeEditing(this.selectedNodeId);
  }

  #renderViewportSwitcher(): TemplateResult | typeof nothing {
    const ordered = this.#orderedViewports();
    if (ordered.length === 0) {
      return nothing;
    }
    const active = this.activeViewport;
    return html`
      <section class="viewport-switcher" aria-label=${this.#text('studio.shell/viewport-label')}>
        ${ordered.map(
          (viewport) => html`
            <button
              type="button"
              class="viewport-option"
              title=${referenceText(viewport.label)}
              data-viewport-id=${viewport.id}
              aria-pressed=${active?.id === viewport.id ? 'true' : 'false'}
              @click=${(): void => {
                this.#selectViewport(viewport);
              }}
            >
              ${builderIcon(viewport.previewWidth < 600 ? 'mobile' : viewport.previewWidth < 960 ? 'tablet' : viewport.previewWidth < 1360 ? 'laptop' : 'desktop')}
              <span class="toolbar-label">${referenceText(viewport.label)}</span>
            </button>
          `,
        )}
      </section>
    `;
  }

  /** A compatibility click must never duplicate or resurrect a drop. */
  #consumePaletteClick(): boolean {
    const suppressed = this.#suppressPaletteClick;
    this.#suppressPaletteClick = false;
    return suppressed;
  }

  #requestInsert(definition: BlockDefinition): void {
    if (this.#consumePaletteClick()) return;
    const destination = this.#resolveInsertDestination(definition);
    if (destination === undefined) {
      return;
    }
    if (definition === this.#columnsCatalog()?.columns && this.#tracksEnabled()) {
      const limits = this.configuration?.session.limits;
      this.#chooseColumns({
        available: (count) =>
          count < (limits?.maxCommandBatch ?? 100) && count <= (limits?.maxChildrenPerSlot ?? 100),
        choose: (widths) => {
          const current = this.#resolveInsertDestination(definition);
          if (
            current?.parentNodeId === destination.parentNodeId &&
            current?.slot === destination.slot &&
            current?.position === destination.position &&
            this.#canInsertAt(definition, current)
          )
            this.#requestColumnsInsert(widths.length, undefined, widths);
        },
      });
      return;
    }
    const insertItself = this.#dispatchInsertRequest(
      this.#insertRequestDetail(definition, destination),
      referenceText(definition.label),
    );
    if (insertItself) {
      // The request and the default insertion never diverge: both use the
      // resolved destination.
      this.#insertDefinition(definition, destination);
    }
    // The request is the destination's outcome, whoever performed it.
    this.#clearInsertDestination();
  }

  #insertRequestDetail(
    definition: BlockDefinition,
    destination: CommandDestination,
  ): StudioInsertRequestDetail {
    const detail: StudioInsertRequestDetail = {
      definition,
      parentId: destination.parentNodeId ?? null,
      position: destination.position,
    };
    if (destination.slot !== undefined) {
      detail.slot = destination.slot;
    }
    return detail;
  }

  /**
   * Dispatches the cancelable insertion request and answers whether the
   * shell must now insert itself: not when a host took ownership with
   * `preventDefault`, and not when a synchronous host already changed the
   * session. A synchronous host's insertion is completed like the shell's
   * own: the one block it added is selected, focused and announced once by
   * `label`.
   */
  #dispatchInsertRequest(detail: StudioInsertRequestDetail, label: string): boolean {
    const session = this.#session;
    const stateVersion = session?.stateVersion;
    const before = collectDocumentIds(this.document?.roots ?? []);
    const request = new CustomEvent<StudioInsertRequestDetail>('studio-insert-request', {
      bubbles: true,
      cancelable: true,
      composed: true,
      detail,
    });
    this.dispatchEvent(request);
    if (this.#session === session && session?.stateVersion !== stateVersion) {
      this.activePane = 'canvas';
      const inserted = request.defaultPrevented
        ? []
        : insertedRootIds(before, this.document?.roots ?? []);
      const [nodeId] = inserted;
      if (inserted.length === 1 && nodeId !== undefined) {
        this.#completeInsert(nodeId, label);
      }
    }
    // Existing synchronous host adapters may already have inserted. Async
    // adapters take ownership with preventDefault; otherwise Studio supplies
    // its own canonical command, including on an ordinary hosted mount.
    return (
      !request.defaultPrevented &&
      this.#session === session &&
      session?.stateVersion === stateVersion
    );
  }

  /** The active columns and stack definitions, when the columns slot accepts stacks. */
  #columnsCatalog(): { columns: BlockDefinition; stack: BlockDefinition } | undefined {
    const definitions = this.#activeDefinitions();
    const columns = definitions.find(
      (definition) => definition.type === CORE_LAYOUT_BLOCK_TYPES.columns,
    );
    const stack = definitions.find(
      (definition) => definition.type === CORE_LAYOUT_BLOCK_TYPES.stack,
    );
    if (
      columns === undefined ||
      stack === undefined ||
      columns.slots.find((slot) => slot.id === 'items')?.accepts.types.includes(stack.type) !== true
    ) {
      return undefined;
    }
    return { columns, stack };
  }

  /**
   * A column card: one `studio.core/columns` block with `count` stack
   * children, planned by `planColumnsInsertion` as one batch (one undo step)
   * and offered to the host through the same cancelable request, which then
   * carries the complete operation list.
   */
  #requestColumnsInsert(count: number, drop?: CommandDestination, widths?: number[]): void {
    const catalog = this.#columnsCatalog();
    const session = this.#session;
    const document = this.document;
    const destination =
      catalog === undefined ? undefined : (drop ?? this.#resolveInsertDestination(catalog.columns));
    if (
      catalog === undefined ||
      destination === undefined ||
      session === undefined ||
      document === undefined
    ) {
      return;
    }
    const taken = collectDocumentIds(document.roots);
    const plan = planColumnsInsertion({
      allocateId: (base) => this.#allocateNodeId(base, taken),
      count,
      destination,
      stackVersion: catalog.stack.version,
      version: catalog.columns.version,
    });
    const first = plan.command.payload.operations[0];
    if (widths && first?.type === 'studio.command/insert-node')
      applyColumnPlan(
        first.payload.node,
        count,
        this.activeViewport,
        this.#orderedViewports(),
        widths,
      );
    const detail: StudioInsertRequestDetail = {
      ...this.#insertRequestDetail(catalog.columns, destination),
      operations: structuredClone(plan.command.payload.operations),
    };
    const label = this.#text('studio.shell/add-columns', { count: String(count) });
    // Measured drops, like a single block drop, run the command directly.
    if (drop !== undefined || this.#dispatchInsertRequest(detail, label)) {
      const command: BatchCommand = {
        ...this.#commandEnvelope(document, session),
        ...plan.command,
      };
      if (this.#runShellCommand(command)) {
        this.#completeInsert(plan.columnsNodeId, label);
      }
    }
    this.#clearInsertDestination();
  }

  /**
   * Maps a pointer position onto a target position within the dragged node's
   * own collection. Chips with measurable geometry are hit-tested by their
   * vertical extent; environments without layout (such as the test DOM) fall
   * back to the event's composed path. Only the source collection's chips are
   * considered — cross-slot reparenting is out of scope for pointer drag.
   */
  #resolveDragIndex(event: PointerEvent, drag: CanvasDragState): number | undefined {
    const chips = [
      ...(this.shadowRoot?.querySelectorAll<HTMLButtonElement>('button.canvas-chip') ?? []),
    ].filter((chip) => {
      const nodeId = chip.dataset.nodeId;
      return nodeId !== undefined && drag.order.includes(nodeId);
    });
    let nearestIndex: number | undefined;
    let nearestDistance = Number.POSITIVE_INFINITY;
    for (const chip of chips) {
      const rect = chip.getBoundingClientRect();
      if (rect.height <= 0) {
        continue;
      }
      const nodeId = chip.dataset.nodeId;
      if (nodeId === undefined) {
        continue;
      }
      if (event.clientY >= rect.top && event.clientY <= rect.bottom) {
        return drag.order.indexOf(nodeId);
      }
      const distance = Math.abs(event.clientY - (rect.top + rect.height / 2));
      if (distance < nearestDistance) {
        nearestDistance = distance;
        nearestIndex = drag.order.indexOf(nodeId);
      }
    }
    if (nearestIndex !== undefined) {
      return nearestIndex;
    }
    for (const hop of event.composedPath()) {
      if (hop instanceof HTMLElement) {
        const nodeId = hop.dataset.nodeId;
        if (nodeId !== undefined && drag.order.includes(nodeId)) {
          return drag.order.indexOf(nodeId);
        }
      }
    }
    return undefined;
  }

  #revalidate(): void {
    if (this.document === undefined) {
      this.#diagnostics = [];
      this.#bindingProjection = undefined;
      return;
    }
    const registry = this.#registry ?? new BlockRegistry();
    const result = validateBlueprint(this.document, registry);
    this.#bindingProjection =
      this.contentModel === undefined
        ? undefined
        : projectBlueprintFieldBindings(
            this.document,
            this.contentModel,
            this.#activeDefinitions(),
          );
    this.#diagnostics = [
      ...result.diagnostics,
      ...(this.#bindingProjection?.diagnostics ?? []),
    ].sort((left, right) => SEVERITY_RANK[left.severity] - SEVERITY_RANK[right.severity]);
  }

  #revealDiagnosticNode(nodeId: NodeId): void {
    this.#selectNode(nodeId);
    this.#pendingFocusNodeId = nodeId;
    this.requestUpdate();
  }

  #runPaletteEntry(entry: CommandPaletteEntry): void {
    if (entry.disabled) {
      return;
    }
    const invoker = this.#paletteInvoker;
    this.#closePalette(false);
    entry.run();
    if (this.#pendingFocusNodeId === undefined && invoker?.isConnected === true) {
      invoker.focus();
    }
  }

  #runShellCommand(command: BlueprintCommand): boolean {
    try {
      this.execute(command);
      // Entries are re-bound in place after a structural change, so the row
      // under a resting pointer may now show another node; the next pointer
      // movement re-establishes hover.
      this.hoveredNodeId = undefined;
      return true;
    } catch {
      // execute() has already announced the failure through the live region.
      return false;
    }
  }

  #selectNode(
    nodeId: NodeId,
    options: {
      notifyPreview?: boolean;
      revealOnCanvas?: boolean;
      revealEntry?: boolean;
      smooth?: boolean;
    } = {},
  ): void {
    const { notifyPreview = true, revealOnCanvas = true, revealEntry = false } = options;
    const session = this.#session;
    if (session === undefined) {
      return;
    }
    try {
      session.select([nodeId]);
    } catch {
      return;
    }
    if (nodeId !== this.selectedNodeId) {
      // A `+` destination overrides the selection-derived default and must
      // not outlive the context it was chosen in.
      this.#clearInsertDestination();
    }
    this.selectedNodeId = nodeId;
    if (notifyPreview) {
      this.#previewSurface?.selectNode(nodeId);
    }
    if (revealOnCanvas) {
      this.#localCanvas?.reveal(nodeId, options.smooth);
    }
    if (revealEntry) {
      void this.updateComplete.then(() => {
        this.#revealOutlineEntry(nodeId);
      });
    }
  }

  /**
   * A selection that originates on the page: the outline entry scrolls into
   * view without taking focus, and the page itself is never re-scrolled.
   */
  #selectFromPage(nodeId: NodeId, options: { notifyPreview?: boolean } = {}): void {
    this.#selectNode(nodeId, {
      notifyPreview: options.notifyPreview ?? true,
      revealOnCanvas: false,
      revealEntry: true,
    });
    // A click on the page opens the details layer without moving focus.
    this.#openDetails(nodeId, { focus: 'none' });
  }

  /** Non-focusing sibling of #focusOutlineEntry; reduced motion needs no smooth scroll. */
  #revealOutlineEntry(nodeId: NodeId): void {
    const entries = this.shadowRoot?.querySelectorAll<HTMLButtonElement>('button.outline-entry');
    if (entries === undefined) {
      return;
    }
    for (const entry of entries) {
      if (entry.dataset.nodeId === nodeId) {
        entry.scrollIntoView?.({ block: 'nearest' });
        return;
      }
    }
  }

  /**
   * Resolves the deepest accepted measurement under a client point. Geometry
   * comes only from the host's accepted measurements; no slotted node is read.
   */
  #hitTestMeasurements(clientX: number, clientY: number): NodeId | undefined {
    const geometry = this.canvasGeometry;
    if (geometry === undefined) {
      return undefined;
    }
    const bounds = this.shadowRoot
      ?.querySelector('.preview-canvas-overlay')
      ?.getBoundingClientRect();
    const scaled = bounds !== undefined && bounds.width > 0 && bounds.height > 0;
    const x = scaled ? ((clientX - bounds.left) / bounds.width) * geometry.viewport.width : clientX;
    const y = scaled
      ? ((clientY - bounds.top) / bounds.height) * geometry.viewport.height
      : clientY;
    const roots = this.document?.roots ?? [];
    let deepest: NodeId | undefined;
    let depth = -1;
    for (const [nodeId, rects] of Object.entries(geometry.measurements)) {
      const hit = rects.some(
        (rect) =>
          x >= rect.x && x <= rect.x + rect.width && y >= rect.y && y <= rect.y + rect.height,
      );
      if (!hit) continue;
      const candidateDepth = findAncestry(roots, nodeId).length;
      if (candidateDepth > depth) {
        deepest = nodeId;
        depth = candidateDepth;
      }
    }
    return deepest;
  }

  /**
   * Passive hover on a host preview while the overlay stays pointer-inert:
   * the stage listens, never prevents default, and only marks the hovered
   * node. Selection stays the host's trusted activation report.
   */
  #onPreviewStagePointerMove(event: PointerEvent): void {
    if (this.canvasDirectManipulation === true) return;
    const nodeId = this.#hitTestMeasurements(event.clientX, event.clientY);
    if (nodeId !== this.hoveredNodeId) this.hoveredNodeId = nodeId;
  }

  #onPreviewStagePointerLeave(): void {
    if (this.canvasDirectManipulation !== true) this.hoveredNodeId = undefined;
  }

  #libraryHoldsFocus(): boolean {
    const active = this.#shadowActiveElement();
    return (
      active !== null && this.shadowRoot?.querySelector('aside.library')?.contains(active) === true
    );
  }

  #outlineHoldsFocus(): boolean {
    const active = this.#shadowActiveElement();
    return (
      active !== null && this.shadowRoot?.querySelector('aside.outline')?.contains(active) === true
    );
  }

  #inspectorHoldsFocus(): boolean {
    const active = this.#shadowActiveElement();
    return (
      active !== null &&
      this.shadowRoot?.querySelector('aside.inspector')?.contains(active) === true
    );
  }

  /** The focused element inside the shadow tree, or null when none resolves. */
  #shadowActiveElement(): Element | null {
    const root = this.shadowRoot;
    if (root === null || !this.isConnected) {
      return null;
    }
    try {
      return root.activeElement;
    } catch {
      // A DOM implementation may fail to resolve focus across a detached
      // tree; an unresolved focus is treated as none.
      return null;
    }
  }

  /**
   * Opens a container as the structure view's current level. The first listed
   * row takes focus. A level that is empty by the time it renders has already
   * fallen back to its parent (`#alignPanelToPendingFocus`), which lists the
   * container and focuses it, so focus is never dropped into a hidden region.
   */
  #openScope(nodeId: NodeId): void {
    const roots = this.document?.roots;
    if (roots === undefined) {
      return;
    }
    const node = findOutlineLocation(roots, nodeId)?.node;
    if (node === undefined || !hasListedChildren(node)) {
      return;
    }
    this.panelScopeId = nodeId;
    this.panelView = 'structure';
    if (this.activePane === 'inspector') {
      this.activePane = 'outline';
    }
    void this.updateComplete.then(() => {
      if (this.panelScopeId !== nodeId || this.panelView !== 'structure') {
        return;
      }
      const outline = this.shadowRoot?.querySelector('aside.outline');
      const target =
        outline?.querySelector<HTMLElement>('button.outline-entry') ??
        outline?.querySelector<HTMLElement>('button.panel-back') ??
        null;
      target?.focus();
    });
    this.#announceLayer('structure', nodeId);
  }

  /** Returns one level up; the container that was opened is listed there and takes focus. */
  #closeScope(): void {
    const previous = this.panelScopeId;
    const roots = this.document?.roots;
    if (previous === undefined || roots === undefined) {
      return;
    }
    const parent = parentScopeOf(roots, previous);
    this.#returning = true;
    this.panelScopeId = parent;
    this.#pendingFocusNodeId = previous;
    this.#announceLayer('structure', parent);
  }

  /** Returns to the page level; the container that was opened takes focus. */
  #showWholeTree(): void {
    this.#returning = true;
    const previous = this.panelScopeId;
    this.panelScopeId = undefined;
    this.#pendingFocusNodeId = previous;
    this.#announceLayer('structure', undefined);
  }

  /**
   * Shows the selected block's details. `control` focuses the first typed
   * control, as `Enter`, `F2`, double-click and `Edit` do; `none` leaves focus
   * alone, as a page click does. Either way focus that would otherwise sit in
   * a region the details view hides moves to the `Back` control.
   */
  #detailPath: { parent: NodeId; child: NodeId; scrollTop: number }[] = [];
  #returning = false;
  #panelMotion: Animation[] = [];

  #motionAllowed(): boolean {
    return (
      this.ownerDocument.defaultView?.matchMedia?.('(prefers-reduced-motion: no-preference)')
        .matches === true
    );
  }

  /** Animate the incoming panel only. Hidden controls stay out of the focus order
   * and typing, pointer movement and preview refreshes never restart the slide. */
  #transitionPanel(changes: ReadonlyMap<PropertyKey, unknown>): void {
    const back = this.#returning;
    this.#returning = false;
    if (changes.has('configuration') || changes.has('commandSession')) return;
    const details = this.panelView === 'details';
    const sheet = changes.has('activePane') && this.#sheetsActive();
    if (sheet && this.activePane === 'canvas') this.#revealSiteRegion();
    if (
      !changes.has('panelView') &&
      !changes.has('siteView') &&
      !changes.has('panelScopeId') &&
      !changes.has('inspectorMode') &&
      !(details && changes.has('selectedNodeId')) &&
      !sheet
    )
      return;
    const name = sheet ? this.activePane : details ? 'inspector' : 'outline';
    const panel = this.shadowRoot?.querySelector<HTMLElement>(`aside.${name}`);
    for (const animation of this.#panelMotion) animation.cancel();
    this.#panelMotion = [];
    if (!panel) return;
    if (name === 'inspector' && !back) panel.scrollTop = 0;
    if (!this.#motionAllowed() || !panel.animate) return;
    const reverse = back || (changes.get('panelView') === 'details' && !details);
    // Keep the frame and sticky Back control fixed. Move the contents within
    // the panel padding so the page and the neighbouring controls never move.
    const shift = reverse !== (getComputedStyle(panel).direction === 'rtl') ? -12 : 12;
    for (const content of panel.querySelectorAll(':scope > :not(.panel-header, [hidden])')) {
      const animation = content.animate(
        [
          { opacity: 0.35, transform: `translateX(${shift}px)` },
          { opacity: 1, transform: 'translateX(0)' },
        ],
        { duration: 200, easing: 'cubic-bezier(.2,.75,.3,1)' },
      );
      // Changing panels mid-slide cancels the previous animation.
      void animation.finished.catch(() => undefined);
      this.#panelMotion.push(animation);
    }
  }

  #sidebarHidden = false;
  #chooserExpanded = false;
  #returnToOutline = false;
  #cancelledPointerId: number | undefined;

  // Remember only explicit inspector navigation. A selection made elsewhere
  // must always lead straight back to the structure it came from.
  #drillIntoNode(child: NodeId): void {
    const parent = this.selectedNodeId;
    if (parent === undefined) return;
    const path = this.#detailPath;
    const scrollTop = this.shadowRoot?.querySelector('aside.inspector')?.scrollTop ?? 0;
    this.#activateNodeEditing(child);
    if (this.selectedNodeId === child) this.#detailPath = [...path, { parent, child, scrollTop }];
  }

  #detailParent(): BlueprintNode | undefined {
    const step = this.#detailPath.at(-1);
    if (step === undefined || step.child !== this.selectedNodeId) return undefined;
    const roots = this.document?.roots ?? [];
    const parent = findOutlineLocation(roots, step.parent)?.node;
    const container = findOutlineLocation(roots, step.child)?.parentNodeId;
    if (container === step.parent) return parent;
    // A section can open one of its cells directly. Recheck the relationship
    // because the host may have moved the cell while its inspector was open.
    if (
      (parent?.type === block.section || parent?.type === block.stack) &&
      parent.slots[parent.type === block.section ? 'content' : 'items']?.some(
        (row) => row.type === block.columns && row.id === container,
      )
    )
      return parent;
    return undefined;
  }

  #openDetails(nodeId: NodeId, options: { focus: 'control' | 'none' }): void {
    this.siteView = undefined;
    this.#detailPath = [];
    this.#sidebarHidden = false;
    this.#actionsNodeId = undefined;
    this.#inspectorSection = 'content';
    this.requestUpdate();
    if (this.selectedNodeId !== nodeId) {
      this.#selectNode(nodeId);
    }
    const leaving = this.#focusInsideStructureRegions();
    this.panelView = 'details';
    if (this.activePane === 'outline') {
      this.activePane = 'inspector';
    }
    void this.updateComplete.then(() => {
      if (this.panelView !== 'details') {
        return;
      }
      if (options.focus === 'control') {
        if (this.selectedNodeId !== nodeId) {
          return;
        }
        const control = this.#firstDetailsControl();
        control?.focus();
        if (control === null || !this.#holdsFocus(control)) {
          // A candidate inside a closed disclosure ignores focus(); the
          // header control is the visible fallback.
          this.#focusPanelBack();
        }
      } else if (leaving) {
        this.#focusPanelBack();
      }
    });
    this.#announceLayer('details', nodeId);
  }

  /**
   * Returns from the details to the structure view with the selected entry
   * focused and listed. A no-op in the contextual Content and Model modes,
   * where the docked panel is the details view and the Blueprint tab returns.
   */
  #showStructure(): void {
    if (this.inspectorMode === 'content' || this.inspectorMode === 'model') {
      return;
    }
    if (this.siteView) {
      this.#leaveSite();
      return;
    }
    const parent = this.#detailParent();
    if (parent !== undefined) {
      this.#returning = true;
      const scrollTop = this.#detailPath.at(-1)?.scrollTop ?? 0;
      const path = this.#detailPath.slice(0, -1);
      const child = this.selectedNodeId;
      this.#openDetails(parent.id, { focus: 'none' });
      this.#detailPath = path;
      void this.updateComplete.then(() => {
        if (this.selectedNodeId !== parent.id || this.panelView !== 'details') return;
        const items = this.shadowRoot?.querySelectorAll<HTMLElement>('button.inspector-item');
        const entry = Array.from(items ?? []).find((item) => item.dataset.nodeId === child);
        if (entry === undefined) this.#focusPanelBack();
        else {
          const panel = entry.closest('aside.inspector');
          if (panel) panel.scrollTop = scrollTop;
          entry.focus({ preventScroll: true });
        }
      });
      return;
    }
    const roots = this.document?.roots ?? [];
    const active = this.#shadowActiveElement();
    const fromInspector =
      active !== null &&
      this.shadowRoot?.querySelector('aside.inspector')?.contains(active) === true;
    this.panelView = 'structure';
    if (this.activePane === 'inspector') {
      this.activePane = 'outline';
    }
    const selected =
      this.panelScopeId === undefined && this.selectedNodeId
        ? listedAncestorOf(roots, undefined, this.selectedNodeId)
        : this.selectedNodeId;
    if (selected !== undefined && findOutlineLocation(roots, selected) !== undefined) {
      if (!isNodeListed(roots, this.panelScopeId, selected)) {
        this.panelScopeId = listingScopeFor(roots, selected);
      }
      this.#returnedNodeId = selected;
      this.#pendingFocusNodeId = selected;
    } else if (fromInspector) {
      void this.updateComplete.then(() => {
        if (this.panelView === 'structure') {
          this.shadowRoot?.querySelector<HTMLElement>('aside.outline')?.focus();
        }
      });
    }
    this.#announceLayer('structure', this.panelScopeId);
  }

  /** Announces a layer change once through the polite live region. */
  #announceLayer(view: 'structure' | 'details', subjectId: NodeId | undefined): void {
    const key = `${view}:${subjectId ?? ''}`;
    if (key === this.#announcedLayer) {
      return;
    }
    this.#announcedLayer = key;
    const subject =
      subjectId === undefined || this.document === undefined
        ? undefined
        : findOutlineLocation(this.document.roots, subjectId)?.node;
    this.#announce('studio.shell/announce-panel-layer', {
      label:
        subject === undefined ? this.#text('studio.shell/panel-page') : this.#nodeLabel(subject),
      layer: this.#text(
        view === 'structure' ? 'studio.shell/outline-heading' : 'studio.shell/inspector-heading',
      ),
    });
  }

  /**
   * Runs before every render: a level whose container left the document falls
   * back to the page, a level that lost its last child falls back to its
   * parent (which lists the container), and a pending focus target (after
   * insert, delete, duplicate, move, restore, undo or redo) is always listed
   * in the structure view, which is the layer that shows it. Silent: each of
   * those actions announces its own outcome. In the contextual Content and
   * Model modes the docked panel stays: the structure view would hide it with
   * no `Back` and no `Escape` unwind, so the target is only listed for the
   * return through the wrapper's `Blueprint` tab.
   */
  #alignPanelToPendingFocus(): void {
    const roots = this.document?.roots;
    if (roots === undefined) {
      return;
    }
    const scope = this.panelScopeId;
    if (scope !== undefined && findOutlineLocation(roots, scope) === undefined) {
      this.panelScopeId = undefined;
      this.#announcedLayer = undefined;
    } else if (scope !== undefined && scopeChildren(roots, scope).length === 0) {
      this.panelScopeId = parentScopeOf(roots, scope);
      this.#announcedLayer = undefined;
      const target = this.#pendingFocusNodeId;
      if (
        (target === undefined || findOutlineLocation(roots, target) === undefined) &&
        this.#outlineHoldsFocus()
      ) {
        // The focused row leaves with the level; the container that held it
        // is listed one level up and takes its place.
        this.#pendingFocusNodeId = scope;
      }
    }
    const pending = this.#pendingFocusNodeId;
    if (pending === undefined || findOutlineLocation(roots, pending) === undefined) {
      return;
    }
    if (this.panelScopeId === undefined) {
      this.#pendingFocusNodeId = listedAncestorOf(roots, undefined, pending);
    } else if (!isNodeListed(roots, this.panelScopeId, pending)) {
      this.panelScopeId = listingScopeFor(roots, pending);
      this.#announcedLayer = undefined;
    }
    const contextual = this.inspectorMode === 'content' || this.inspectorMode === 'model';
    if (!contextual && this.panelView !== 'structure') {
      this.panelView = 'structure';
      if (this.activePane === 'inspector') {
        this.activePane = 'outline';
      }
      this.#announcedLayer = undefined;
    }
  }

  /**
   * The element an Escape may unwind the panel from: a control of the panel's
   * own chrome inside the outline or the inspector. Text entry, selects,
   * editable regions and imperatively mounted controls keep their Escape.
   */
  #panelEscapeOrigin(event: KeyboardEvent): Element | null {
    const origin = event.composedPath()[0];
    const root = this.shadowRoot;
    if (!(origin instanceof Element) || root === null) {
      return null;
    }
    const outline = root.querySelector('aside.outline');
    const inspector = root.querySelector('aside.inspector');
    if (outline?.contains(origin) !== true && inspector?.contains(origin) !== true) {
      return null;
    }
    if (
      origin.closest(
        '[data-authoring-key], [data-resource-authoring-key], [data-entry-control-key], [contenteditable]',
      ) !== null
    ) {
      return null;
    }
    const name = origin.localName;
    if (name === 'textarea' || name === 'select') {
      return null;
    }
    if (name === 'input') {
      const type = origin.getAttribute('type') ?? 'text';
      if (!['button', 'submit', 'reset', 'checkbox', 'radio'].includes(type)) {
        return null;
      }
    }
    return origin;
  }

  /** The first enabled typed control of the details view, in the order `Enter` on the stage uses. */
  #firstDetailsControl(): HTMLElement | null {
    const selector =
      ':is(input, select, textarea):not(:disabled, [hidden] *, details:not([open]) *)';
    const active = this.shadowRoot?.querySelector<HTMLElement>(
      '.inspector-default:not([hidden]) .inspector-sections > details[open]',
    );
    return (
      active?.querySelector<HTMLElement>(`.scalar-control ${selector}`) ??
      active?.querySelector<HTMLElement>(
        '.studio-rich-text-strict-blocks [contenteditable="true"]',
      ) ??
      this.querySelector<HTMLElement>(`[slot="contextual-inspector"] ${selector}`) ??
      active?.querySelector<HTMLElement>(selector) ??
      active?.querySelector<HTMLElement>('.inspector-item, .inspector-item-add') ??
      active?.querySelector<HTMLElement>('summary') ??
      null
    );
  }

  /** Whether `element` is the focused element of its own tree (shadow or light). */
  #holdsFocus(element: Element): boolean {
    const tree = element.getRootNode();
    const active =
      tree instanceof Document || tree instanceof ShadowRoot ? tree.activeElement : null;
    return active === element;
  }

  /** Whether focus sits in a region the details view hides at wide widths. */
  #focusInsideStructureRegions(): boolean {
    const active = this.#shadowActiveElement();
    if (active === null) {
      return false;
    }
    const root = this.shadowRoot;
    return (
      root?.querySelector('aside.outline')?.contains(active) === true ||
      root?.querySelector('aside.library')?.contains(active) === true
    );
  }

  /**
   * Focuses the details header's `Back` control, or the details region itself
   * in the contextual Content and Model modes, which render no `Back`: focus
   * that leaves a hiding region always lands on something visible.
   */
  #focusPanelBack(): void {
    const inspector = this.shadowRoot?.querySelector<HTMLElement>('aside.inspector');
    const back = inspector?.querySelector<HTMLButtonElement>('button.panel-back');
    (back ?? inspector)?.focus();
  }

  #toggleLibrary(): void {
    if (this.libraryOpen && this.activePane !== 'library' && this.#sheetsActive()) {
      // Narrow sheets ignore the disclosure: an open library behind another
      // sheet is brought forward rather than closed.
      this.activePane = 'library';
      return;
    }
    if (this.libraryOpen && this.#libraryHoldsFocus()) {
      // Hiding the panel would drop its focus to the body; the control that
      // closes the disclosure takes it instead.
      this.shadowRoot?.querySelector<HTMLButtonElement>('button.add-blocks-toggle')?.focus();
    }
    this.libraryOpen = !this.libraryOpen;
    if (this.libraryOpen) {
      this.activePane = 'library';
    } else {
      // The header naming a pending destination closes with the layer.
      this.#clearInsertDestination();
      if (this.activePane === 'library') {
        this.activePane = 'outline';
      }
    }
  }

  /**
   * Every `+` control: records the explicit destination, makes sure the add
   * layer is showing (it belongs to the structure view, which is hidden with
   * it at wide widths) and moves focus to its search field, which the
   * destination line describes. One opened level is kept.
   */
  #beginInsert(destination: CommandDestination): void {
    this.libraryQuery = '';
    this.#filterLibrary('all');
    this.#sidebarHidden = false;
    this.#returnToOutline = !this.libraryOpen;
    this.#chooserExpanded = !this.#sheetsActive();
    this.pendingInsertDestination = destination;
    this.#pendingInsertEntries = destinationEntries(this.document?.roots ?? [], destination);
    // The contextual Content and Model views offer no `+` (`#offeredDestination`).
    if (this.panelView !== 'structure') {
      this.panelView = 'structure';
      if (this.activePane === 'inspector') this.activePane = 'outline';
      this.#announceLayer('structure', this.panelScopeId);
    }
    if (!this.libraryOpen || (this.#sheetsActive() && this.activePane !== 'library')) {
      this.#toggleLibrary();
    }
    void this.updateComplete.then(() => {
      if (this.pendingInsertDestination === destination) {
        this.shadowRoot?.querySelector<HTMLElement>('aside.library input')?.focus();
      }
    });
  }

  /** Whether the workspace currently shows one sheet at a time (its pane switcher is laid out). */
  #sheetsActive(): boolean {
    const switcher = this.shadowRoot?.querySelector('nav.pane-switcher');
    return (
      switcher !== null && switcher !== undefined && switcher.getBoundingClientRect().height > 0
    );
  }

  #selectViewport(viewport: ThemeViewport): void {
    if (this.activeViewport?.id === viewport.id) {
      return;
    }
    this.#activeViewportId = viewport.id;
    this.dispatchEvent(
      new CustomEvent<StudioViewportChangeDetail>('studio-viewport-change', {
        bubbles: true,
        composed: true,
        detail: { viewport },
      }),
    );
    this.#announce('studio.shell/announce-viewport-changed', {
      label: referenceText(viewport.label),
    });
    this.#schedulePreview();
    this.requestUpdate();
  }

  /**
   * Preview is deny-by-default: feature policy, the canonical preview port
   * with render and cancellation operations, and a concrete browser binding
   * must all agree before the shell opens a channel.
   */
  #usesLocalCanvas(): boolean {
    // A failed configured preview must not become local output. Local mode
    // is explicit, with host preview disabled and no pending binding.
    return (
      this.localCanvasContext !== undefined &&
      this.previewBinding === undefined &&
      this.configuration?.session.preview.enabled !== true
    );
  }

  #builderControls(): boolean {
    return (
      this.#usesLocalCanvas() ||
      (this.#previewCapabilityAvailable() && this.previewBinding?.editByDefault === true)
    );
  }

  #renderPageAction(): TemplateResult | typeof nothing {
    if (
      this.#isReadOnly() ||
      !this.document?.roots.length ||
      (this.inspectorMode !== undefined && this.inspectorMode !== 'blueprint')
    )
      return nothing;
    const selected =
      this.selectedNodeId === undefined
        ? undefined
        : findOutlineLocation(this.document.roots, this.selectedNodeId)?.node;
    return html`<div class="page-actions">
      ${
        selected === undefined
          ? html`<span class="page-guide">${this.#text('studio.shell/canvas-edit-guide')}</span>`
          : html`<button
              class="canvas-edit-block"
              type="button"
              @click=${(): void => this.#activateNodeEditing(selected.id)}
            >
              ${this.#text('studio.shell/canvas-edit-block', { label: this.#nodeLabel(selected) })}
            </button>`
      }
      ${this.#renderAddButton('canvas-add-end', this.#addDestinationLabel(), this.#pageDestination())}
    </div>`;
  }

  #revealSiteRegion(): void {
    if (this.#region) return;
    const area =
      this.siteView === 'footerStyle'
        ? 'footer'
        : this.siteView === 'headerStyle'
          ? 'header'
          : undefined;
    if (area) this.#localCanvas?.revealRegion(area);
  }

  #renderLocalCanvas(): TemplateResult {
    const empty = this.document?.roots.length === 0;
    const site = empty ? this.#profile() : undefined;
    const region = this.localCanvasContext?.renderContext?.editingRegion;
    // Do not reserve an empty preview above the starter layouts. A caption,
    // menu or module can already be visible even when there are no blocks.
    const blankRegion =
      empty &&
      region &&
      !site?.[region] &&
      !(
        site?.menu?.length &&
        ((site.menuPosition ?? 'header') === region || site.menuPosition === 'both')
      ) &&
      !site?.modules?.some((item) => item.position === region || item.position === 'both') &&
      this.siteView !== 'headerStyle' &&
      this.siteView !== 'footerStyle';
    const betweenBars =
      !!site &&
      !region &&
      [
        site.header,
        site.footer,
        site.headerBlocks?.length,
        site.footerBlocks?.length,
        site.menu?.length,
        site.modules?.length,
      ].some(Boolean);
    const state = this.localCanvasState ?? 'rendering';
    return html`
      <section
        class="preview-region local-canvas-region"
        ?data-shared=${this.#canBuildRegion()}
        data-local-canvas-state=${state}
        aria-label=${this.#text('studio.shell/local-canvas-label')}
      >
        <h2 class="assistive">${this.#text('studio.shell/local-canvas-label')}</h2>
        <div class="preview-status">
          ${this.#text(state === 'unavailable' ? 'studio.shell/local-canvas-unavailable' : 'studio.shell/local-canvas-description')}
          ${this.#renderPageAction()}
        </div>
        <div
          class="preview-stage"
          ?hidden=${blankRegion}
          role="group"
          aria-label=${this.#text('studio.shell/local-canvas-label')}
          tabindex="0"
          @keydown=${(event: KeyboardEvent): void => {
            this.#onPreviewStageKeydown(event);
          }}
        >
          <div class="local-canvas-host" ?data-edit-bars=${this.#canBuildRegion()}>
            ${betweenBars ? this.#renderEmptyPageZone() : nothing}
          </div>
          ${empty && !betweenBars && !region ? this.#renderEmptyPageZone() : nothing}
          ${this.#renderPreviewCanvasOverlay()}
        </div>
        ${empty && region ? this.#renderEmptyPageZone() : nothing}
        ${this.#renderPreviewCanvasStatus()}
      </section>
    `;
  }

  #synchronizeLocalCanvas(changed: PropertyValues<this>): void {
    if (this.#region) {
      this.#lastProfile = undefined;
      return;
    }
    const holder = this.#usesLocalCanvas()
      ? this.shadowRoot?.querySelector<HTMLElement>('.local-canvas-host')
      : undefined;
    const draft = this.document;
    const context = this.localCanvasContext;
    if (holder == null || draft === undefined || context === undefined) {
      this.#disposeLocalCanvas();
      return;
    }
    let created = false;
    if (this.#localCanvasHolder !== holder || this.#localCanvas === undefined) {
      this.#disposeLocalCanvas();
      this.#localCanvasHolder = holder;
      this.#localCanvas = new StudioLocalCanvas(holder, {
        fieldLabel: (nodeId) => {
          const node = this.#currentInspectorNode(nodeId);
          return node && this.#localFieldLabel(node);
        },
        onActivated: (nodeId): void => {
          this.#selectFromPage(nodeId, { notifyPreview: false });
        },
        onRegion: (region) => {
          if (!this.#canBuildRegion()) return;
          this.#buildRegion(region);
        },
        onGeometry: (geometry): void => {
          this.canvasGeometry = geometry;
          if (geometry === undefined) {
            this.hoveredNodeId = undefined;
            this.#cancelDrag();
          }
        },
        onState: (state): void => {
          this.localCanvasState = state;
        },
      });
      this.canvasDirectManipulation = true;
      created = true;
    }
    const viewport = this.activeViewport;
    const profile = this.#profile();
    const key = JSON.stringify(profile);
    if (
      created ||
      this.#lastProfile !== key ||
      changed.has('document') ||
      changed.has('localCanvasContext') ||
      changed.has('contentModel') ||
      this.#localCanvasViewport !== viewport?.id
    ) {
      this.#localCanvasViewport = viewport?.id;
      this.#lastProfile = key;
      const inserted = this.#pendingFocusNodeId;
      void this.#localCanvas
        .update(
          draft,
          profile
            ? { ...context, renderContext: { ...context.renderContext, siteStyle: profile } }
            : context,
          viewport?.previewWidth ?? 1440,
        )
        .then(() => {
          if (
            inserted &&
            inserted === this.selectedNodeId &&
            this.activePane === 'canvas' &&
            this.#sheetsActive()
          )
            this.#localCanvas?.reveal(inserted);
          else this.#revealSiteRegion();
        });
    }
  }

  #disposeLocalCanvas(): void {
    this.#localCanvas?.dispose();
    this.#localCanvas = undefined;
    this.#localCanvasHolder = undefined;
    this.#localCanvasViewport = undefined;
  }

  #previewCapabilityAvailable(): boolean {
    const session = this.configuration?.session;
    if (session?.preview.enabled !== true) {
      return false;
    }
    return session.hostCapabilities.ports.some(
      (port) =>
        port.id === 'studio.port/preview' &&
        port.operations.includes('studio.operation/preview.render') &&
        port.operations.includes('studio.operation/preview.cancel'),
    );
  }

  #schedulePreview(): void {
    const surface = this.#previewSurface;
    const document = this.document;
    if (surface === undefined || document === undefined) {
      return;
    }
    surface.update(
      document,
      this.activeViewport?.id ?? this.configuration?.session.preview.initialViewport,
    );
  }

  #synchronizePreviewSurface(): void {
    const binding = this.previewBinding;
    const generation = this.configuration?.session.sessionGeneration;
    const available = this.#previewCapabilityAvailable();
    if (!available || binding === undefined || generation === undefined) {
      if (this.#previewSurface !== undefined) {
        this.#previewSurface.teardown('studio.preview/capability-revoked');
      }
      this.#previewSurface = undefined;
      this.#activePreviewBinding = undefined;
      this.#previewBindingGeneration = undefined;
      this.previewState = 'unavailable';
      this.canvasGeometry = undefined;
      return;
    }
    if (
      this.#previewSurface !== undefined &&
      this.#activePreviewBinding === binding &&
      this.#previewBindingGeneration === generation
    ) {
      return;
    }
    this.#previewSurface?.teardown('studio.preview/session-replaced');
    this.#activePreviewBinding = binding;
    if (binding.editByDefault) this.canvasDirectManipulation = true;
    this.#previewBindingGeneration = generation;
    this.#previewSurface = new StudioPreviewSurface(binding, {
      onActivated: (nodeId): void => {
        this.#selectFromPage(nodeId, { notifyPreview: false });
      },
      onGeometry: (geometry): void => {
        this.canvasGeometry = geometry;
        if (geometry === undefined) {
          this.hoveredNodeId = undefined;
          if (this.#previewDrag !== undefined) {
            this.#cancelDrag();
          }
        }
      },
      onMessage: (message): void => {
        this.notifyPreviewMessage(message);
      },
      onState: (state): void => {
        this.previewState = state;
      },
    });
  }

  #serializedInspectorValue(
    node: BlueprintNode,
    property: string,
    viewport: ThemeViewport | undefined,
  ): string {
    const value =
      viewport === undefined
        ? node.properties[property]
        : node.responsive?.[property]?.[viewport.id];
    return value === undefined ? '' : JSON.stringify(value);
  }

  #fieldAtPath(fieldPath: readonly string[]): FieldDefinition | undefined {
    let fields = this.contentModel?.fields;
    let resolved: FieldDefinition | undefined;
    for (const member of fieldPath) {
      resolved = fields?.find((field) => field.id === member);
      if (resolved === undefined) {
        return undefined;
      }
      fields = resolved.fields;
    }
    return resolved;
  }

  #modelPortAdvertised(): boolean {
    return (
      this.configuration?.session.hostCapabilities.ports.some(
        (port) => port.id === 'studio.port/model',
      ) ?? false
    );
  }

  #resourcePortAdvertised(): boolean {
    return (
      this.configuration?.session.hostCapabilities.ports.some(
        (port) =>
          port.id === 'studio.port/resource' &&
          port.operations.includes('studio.operation/resource.search'),
      ) ?? false
    );
  }

  #setFieldBinding(node: BlueprintNode, port: string, candidate: FieldBindingCandidate): void {
    const session = this.#session;
    const document = this.document;
    if (
      session === undefined ||
      document === undefined ||
      !this.#permits('studio.command/set-binding')
    ) {
      return;
    }
    const current = node.bindings[port];
    const binding: FieldBinding =
      current?.source.kind === 'entry-field'
        ? {
            ...current,
            source: { fieldPath: [...candidate.fieldPath], kind: 'entry-field' },
          }
        : {
            onError: 'error',
            onNull: 'empty',
            source: { fieldPath: [...candidate.fieldPath], kind: 'entry-field' },
            transforms: [],
          };
    const command: SetBindingCommand = {
      ...this.#commandEnvelope(document, session),
      payload: { binding, nodeId: node.id, port },
      type: 'studio.command/set-binding',
    };
    if (this.#runShellCommand(command)) {
      this.#announce('studio.shell/announce-field-bound', {
        field: candidate.fieldPath.join('.'),
        port,
      });
    }
  }

  #setBinding(node: BlueprintNode): void {
    const session = this.#session;
    const document = this.document;
    const portInput =
      this.shadowRoot?.querySelector<HTMLInputElement>('input.inspector-binding-port') ?? null;
    const valueInput =
      this.shadowRoot?.querySelector<HTMLInputElement>('input.inspector-binding-value-input') ??
      null;
    if (
      session === undefined ||
      document === undefined ||
      !this.#permits('studio.command/set-binding') ||
      portInput === null ||
      valueInput === null
    ) {
      return;
    }
    const port = portInput.value.trim();
    if (port.length === 0) {
      this.#announce('studio.shell/announce-name-required');
      return;
    }
    if (
      this.#findDefinition(node)?.ports.some(
        (entry) => entry.id === port && entry.valueType === 'resource',
      )
    ) {
      this.#announce('studio.shell/announce-invalid-value', { label: port });
      return;
    }
    const parsed = this.#parseJsonInput(valueInput.value, port);
    if (parsed === undefined) {
      return;
    }
    const value = parsed.value;
    if (value === null || typeof value !== 'object' || Array.isArray(value)) {
      this.#announce('studio.shell/announce-invalid-value', { label: port });
      return;
    }
    const command: SetBindingCommand = {
      ...this.#commandEnvelope(document, session),
      payload: { binding: value as unknown as FieldBinding, nodeId: node.id, port },
      type: 'studio.command/set-binding',
    };
    if (this.#runShellCommand(command)) {
      portInput.value = '';
      valueInput.value = '';
      this.#announce('studio.shell/announce-binding-set', { port });
    }
  }

  /**
   * Dispatches set-property for a base value or, with a viewport, for a
   * responsive override, and announces the outcome — naming the viewport for
   * overrides. Returns whether the command applied.
   */
  #setNodeProperty(
    node: BlueprintNode,
    property: string,
    value: JsonValue,
    viewport: ThemeViewport | undefined,
  ): boolean {
    const session = this.#session;
    const document = this.document;
    if (
      session === undefined ||
      document === undefined ||
      !this.#permits('studio.command/set-property')
    ) {
      return false;
    }
    const payload: SetPropertyPayload = { nodeId: node.id, property, value };
    if (viewport !== undefined) {
      payload.viewport = viewport.id;
    }
    const command: SetPropertyCommand = {
      ...this.#commandEnvelope(document, session),
      payload,
      type: 'studio.command/set-property',
    };
    if (!this.#runShellCommand(command)) {
      return false;
    }
    if (viewport === undefined) {
      this.#announce('studio.shell/announce-property-set', { property });
    } else {
      this.#announce('studio.shell/announce-override-set', {
        property,
        viewport: referenceText(viewport.label),
      });
    }
    return true;
  }

  /**
   * Dispatches set-size-role for one axis, targeting the base assignment or
   * the active viewport's override per `#sizeRoleTargetViewport`, and
   * announces the outcome naming the axis, the role, and — for overrides —
   * the viewport. Returns whether the command applied.
   */
  #setSizeRole(node: BlueprintNode, axis: SizeRoleAxis, role: string): boolean {
    const session = this.#session;
    const document = this.document;
    if (
      session === undefined ||
      document === undefined ||
      !this.#permits('studio.command/set-size-role')
    ) {
      return false;
    }
    const viewport = this.#sizeRoleTargetViewport();
    const payload: SetSizeRolePayload = { axis, nodeId: node.id, role };
    if (viewport !== undefined) {
      payload.viewport = viewport.id;
    }
    const command: SetSizeRoleCommand = {
      ...this.#commandEnvelope(document, session),
      payload,
      type: 'studio.command/set-size-role',
    };
    if (!this.#runShellCommand(command)) {
      return false;
    }
    if (viewport === undefined) {
      this.#announce('studio.shell/announce-size-role-set', {
        axis: this.#axisText(axis),
        role,
      });
    } else {
      this.#announce('studio.shell/announce-size-role-set-viewport', {
        axis: this.#axisText(axis),
        role,
        viewport: referenceText(viewport.label),
      });
    }
    return true;
  }

  /**
   * The responsive context size-role edits target: the active viewport when
   * the switcher is on a non-base viewport, otherwise the base assignment —
   * the same base-versus-viewport split responsive property dispatch uses,
   * resolved from the viewport switcher.
   */
  #sizeRoleTargetViewport(): ThemeViewport | undefined {
    const viewport = this.activeViewport;
    return viewport === undefined || viewport.base ? undefined : viewport;
  }

  /**
   * The declared size-role vocabulary of the active theme: the choices of
   * every `size-role` design control the host feeds through
   * `designControls`, deduplicated by identifier in declaration order.
   * Undefined when the host supplies no theme design controls at all —
   * the layout editor then falls back to a validated identifier input.
   */
  #sizeRoleVocabulary(): ThemeDesignChoice[] | undefined {
    const controls = this.#activeDesignControls();
    if (controls === undefined) {
      return undefined;
    }
    const choices: ThemeDesignChoice[] = [];
    const seen = new Set<string>();
    for (const control of controls) {
      if (control.kind !== 'size-role') {
        continue;
      }
      for (const choice of control.choices) {
        if (!seen.has(choice.id)) {
          seen.add(choice.id);
          choices.push(choice);
        }
      }
    }
    return choices;
  }

  /**
   * The visible outline label for a slot: the declared slot label from the
   * parent's block definition when resolvable, otherwise the raw slot name,
   * rendered through the catalog's slot template.
   */
  #slotLabel(node: BlueprintNode, slot: string): string {
    const declared = this.#findDefinition(node)?.slots.find((candidate) => candidate.id === slot);
    return this.#text('studio.shell/outline-slot', {
      slot: declared === undefined ? slot : referenceText(declared.label),
    });
  }

  #syncDirty(): void {
    const dirty = this.#session?.dirty ?? false;
    if (dirty === this.#lastDirty) {
      return;
    }
    this.#lastDirty = dirty;
    this.dispatchEvent(
      new CustomEvent<StudioDirtyChangedDetail>('studio-dirty-changed', {
        bubbles: true,
        composed: true,
        detail: { dirty },
      }),
    );
  }

  #text(key: StudioMessageKey, parameters?: Readonly<Record<string, string>>): string {
    return messageText(key, this.messages, parameters);
  }

  #togglePalette(event?: Event): void {
    if (this.paletteOpen === true) {
      this.#closePalette(true);
      return;
    }
    const origin = event?.composedPath()[0];
    this.#paletteInvoker = origin instanceof HTMLElement ? origin : undefined;
    this.paletteOpen = true;
    this.paletteFilter = '';
    this.#pendingPaletteFocus = true;
  }

  #unsetNodeProperty(
    node: BlueprintNode,
    property: string,
    viewport: ThemeViewport | undefined,
  ): void {
    const session = this.#session;
    const document = this.document;
    if (
      session === undefined ||
      document === undefined ||
      !this.#permits('studio.command/unset-property')
    ) {
      return;
    }
    const payload: UnsetPropertyPayload = { nodeId: node.id, property };
    if (viewport !== undefined) {
      payload.viewport = viewport.id;
    }
    const command: UnsetPropertyCommand = {
      ...this.#commandEnvelope(document, session),
      payload,
      type: 'studio.command/unset-property',
    };
    if (!this.#runShellCommand(command)) {
      return;
    }
    if (viewport === undefined) {
      this.#announce('studio.shell/announce-property-unset', { property });
    } else {
      this.#announce('studio.shell/announce-override-removed', {
        property,
        viewport: referenceText(viewport.label),
      });
    }
  }

  /**
   * Dispatches unset-size-role for one axis against the context
   * `#sizeRoleTargetViewport` resolves, announcing the removal with the
   * axis and — for overrides — the viewport.
   */
  #unsetSizeRole(node: BlueprintNode, axis: SizeRoleAxis): void {
    const session = this.#session;
    const document = this.document;
    if (
      session === undefined ||
      document === undefined ||
      !this.#permits('studio.command/unset-size-role')
    ) {
      return;
    }
    const viewport = this.#sizeRoleTargetViewport();
    const payload: UnsetSizeRolePayload = { axis, nodeId: node.id };
    if (viewport !== undefined) {
      payload.viewport = viewport.id;
    }
    const command: UnsetSizeRoleCommand = {
      ...this.#commandEnvelope(document, session),
      payload,
      type: 'studio.command/unset-size-role',
    };
    if (!this.#runShellCommand(command)) {
      return;
    }
    if (viewport === undefined) {
      this.#announce('studio.shell/announce-size-role-removed', {
        axis: this.#axisText(axis),
      });
    } else {
      this.#announce('studio.shell/announce-size-role-removed-viewport', {
        axis: this.#axisText(axis),
        viewport: referenceText(viewport.label),
      });
    }
  }
}

/**
 * Session-level rejections meaning the document/session pairing is stale or
 * non-writable rather than the command being malformed. They surface through
 * the conflict announcement, which carries recovery guidance.
 */
const CONFLICT_ERROR_CODES: ReadonlySet<StudioCommandErrorCode> = new Set([
  'read-only-session',
  'stale-generation',
  'stale-state',
]);

const AXIS_MESSAGE_KEYS: Record<SizeRoleAxis, StudioMessageKey> = {
  block: 'studio.shell/inspector-layout-axis-block',
  inline: 'studio.shell/inspector-layout-axis-inline',
};

/** Both layout axes in the order the layout section renders them. */
const SIZE_ROLE_AXES: readonly SizeRoleAxis[] = ['inline', 'block'];

/**
 * The canonical bounded lower-case identifier shape (the shared local-name
 * pattern of the command schema) the fallback role input validates against
 * before dispatching, with the prototype-polluting names the schema also
 * excludes.
 */
const SIZE_ROLE_IDENTIFIER = /^[a-z][a-z0-9]*(?:[._-][a-z0-9]+)*$/;

const FORBIDDEN_ROLE_IDENTIFIERS: ReadonlySet<string> = new Set([
  '__proto__',
  'constructor',
  'prototype',
]);

const SEVERITY_MESSAGE_KEYS: Record<StudioDiagnostic['severity'], StudioMessageKey> = {
  blocking: 'studio.shell/severity-blocking',
  error: 'studio.shell/severity-error',
  information: 'studio.shell/severity-information',
  warning: 'studio.shell/severity-warning',
};

const SEVERITY_RANK: Record<StudioDiagnostic['severity'], number> = {
  blocking: 0,
  error: 1,
  information: 3,
  warning: 2,
};

const STUDIO_AUTHORING_CONTROLS: ReadonlySet<string> = new Set(
  Object.values(STUDIO_AUTHORING_CONTROL_IDS),
);

function isStudioAuthoringControlId(value: string): value is StudioAuthoringControlId {
  return STUDIO_AUTHORING_CONTROLS.has(value);
}

function defaultAuthoringControlValue(control: StudioAuthoringControlId): unknown {
  switch (control) {
    case 'studio.control/rich-text':
      return { content: [{ type: 'paragraph' }], type: 'doc' };
    case 'studio.control/source':
      return '';
    case 'studio.control/chart':
      return {
        datasets: [{ label: 'Series 1', values: [0] }],
        labels: ['Label 1'],
        type: 'bar',
      };
    case 'studio.control/drawing':
      return { alt: 'Drawing', height: 600, strokes: [], width: 800 };
    case 'studio.control/money':
      return { amount: '0', currency: 'USD' };
    case 'studio.control/media-collection':
      return [];
    case 'studio.control/media-reference':
      return undefined;
    case 'studio.control/scoped-css':
      return { rules: [] };
    case 'studio.control/table':
      return { columns: ['Column 1'], rows: [['']] };
  }
}

function authoringTargetSignature(target: InspectorAuthoringTarget): string {
  return JSON.stringify({
    bindingKind: target.binding?.source.kind,
    control: target.control,
    kind: target.kind,
    name: target.name,
    profile: target.profile,
    readOnly: target.readOnly,
    value: target.value,
  });
}

function resourceBindingTargetSignature(target: InspectorResourceBindingTarget): string {
  return JSON.stringify({
    binding: target.binding,
    multiple: target.multiple,
    readOnly: target.readOnly,
  });
}

/**
 * Copy an editor-produced value into the bounded language-neutral JSON
 * domain. Unsupported objects, non-finite numbers and excessive structures
 * fail closed instead of being coerced into persisted protocol data.
 */
function toJsonValue(value: unknown, depth = 0): JsonValue | undefined {
  if (depth > 32) return undefined;
  if (value === null || typeof value === 'boolean') return value;
  if (typeof value === 'number') return Number.isFinite(value) ? value : undefined;
  if (typeof value === 'string') return value.length <= 1_000_000 ? value : undefined;
  if (Array.isArray(value)) {
    if (value.length > 10_000) return undefined;
    const result: JsonValue[] = [];
    for (const item of value) {
      const parsed = toJsonValue(item, depth + 1);
      if (parsed === undefined) return undefined;
      result.push(parsed);
    }
    return result;
  }
  if (typeof value !== 'object' || value === undefined) return undefined;
  const prototype = Object.getPrototypeOf(value) as unknown;
  if (prototype !== Object.prototype && prototype !== null) return undefined;
  const entries = Object.entries(value);
  if (entries.length > 1_000) return undefined;
  const result: Record<string, JsonValue> = {};
  for (const [key, item] of entries) {
    if (key === '__proto__' || key === 'constructor' || key === 'prototype') return undefined;
    const parsed = toJsonValue(item, depth + 1);
    if (parsed === undefined) return undefined;
    result[key] = parsed;
  }
  return result;
}

function diagnosticText(entry: StudioDiagnostic): string {
  const template = referenceText(entry.message);
  if (entry.parameters === undefined) {
    return template;
  }
  let text = template;
  for (const [name, value] of Object.entries(entry.parameters)) {
    text = text.replaceAll(`{${name}}`, String(value));
  }
  return text;
}

function boundingPreviewRect(rects: readonly PreviewMarkerRect[]): PreviewMarkerRect | undefined {
  const visible = rects.filter((rect) => rect.width > 0 && rect.height > 0);
  const first = visible[0];
  if (first === undefined) {
    return undefined;
  }
  let left = first.x;
  let top = first.y;
  let right = first.x + first.width;
  let bottom = first.y + first.height;
  for (const rect of visible.slice(1)) {
    left = Math.min(left, rect.x);
    top = Math.min(top, rect.y);
    right = Math.max(right, rect.x + rect.width);
    bottom = Math.max(bottom, rect.y + rect.height);
  }
  return { height: bottom - top, width: right - left, x: left, y: top };
}

/** A CSP-safe SVG indicator for one ordered insertion boundary. */
function collectionPositionTarget(
  rects: readonly PreviewMarkerRect[],
  position: number,
): PreviewMarkerRect {
  const first = rects[0];
  const last = rects.at(-1);
  if (first === undefined || last === undefined) {
    return { height: 4, width: 4, x: 0, y: 0 };
  }
  const bounds = boundingPreviewRect(rects) ?? first;
  const xSpread = Math.abs(last.x + last.width / 2 - (first.x + first.width / 2));
  const ySpread = Math.abs(last.y + last.height / 2 - (first.y + first.height / 2));
  const before = rects[Math.max(0, position - 1)] ?? first;
  const after = rects[Math.min(rects.length - 1, position)] ?? last;
  if (xSpread > ySpread) {
    const boundary =
      position === 0
        ? first.x
        : position >= rects.length
          ? last.x + last.width
          : (before.x + before.width + after.x) / 2;
    return {
      height: Math.max(4, bounds.height),
      width: 4,
      x: boundary - 2,
      y: bounds.y,
    };
  }
  const boundary =
    position === 0
      ? first.y
      : position >= rects.length
        ? last.y + last.height
        : (before.y + before.height + after.y) / 2;
  return {
    height: 4,
    width: Math.max(4, bounds.width),
    x: bounds.x,
    y: boundary - 2,
  };
}

function isSizeRoleIdentifier(text: string): boolean {
  return (
    text.length > 0 &&
    text.length <= 100 &&
    SIZE_ROLE_IDENTIFIER.test(text) &&
    !FORBIDDEN_ROLE_IDENTIFIERS.has(text)
  );
}

function referenceText(reference: MessageReference): string {
  return reference.defaultMessage ?? reference.key;
}

/** The column counts the add layer and the command palette offer as one batch each. */
const COLUMN_COUNTS = [2, 3, 4] as const;

const PANE_LABELS = {
  canvas: 'studio.shell/canvas-pane',
  library: 'studio.shell/palette-heading',
  outline: 'studio.shell/outline-heading',
  inspector: 'studio.shell/inspector-heading',
} as const satisfies Record<string, StudioMessageKey>;
