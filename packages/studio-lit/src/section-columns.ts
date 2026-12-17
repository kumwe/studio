import { CORE_LAYOUT_BLOCK_TYPES as layout, coreLayoutInitialProperties } from '@kumwe/studio-core';
import type {
  BlockDefinition,
  BlueprintBatchOperation,
  BlueprintNode,
  ThemeViewport,
} from '@kumwe/studio-protocol';
import { css, type CSSResult } from 'lit';

interface ColumnChange {
  allocateId: (base: string) => string;
  catalog: { columns: BlockDefinition; stack: BlockDefinition };
  section: BlueprintNode;
  row: BlueprintNode | undefined;
  viewport: ThemeViewport | undefined;
  viewports: ThemeViewport[];
  across: number;
  append: boolean;
  previous: number;
}

/**
 * A Section without an explicit row is already a single column. Introduce
 * structure only on the first edit. Move whole nodes so IDs, bindings and
 * extension data remain intact. One subtree insert leaves room for up to 99
 * moves under the protocol's 100-operation batch limit.
 */
export function columnOperations(change: ColumnChange): BlueprintBatchOperation[] {
  const { allocateId, catalog, section, row, viewport, viewports, across, append, previous } =
    change;
  const create = (kind: 'columns' | 'stack', items: BlueprintNode[] = []): BlueprintNode => ({
    authoring: { mode: 'structural' },
    bindings: {},
    id: allocateId(kind),
    properties: coreLayoutInitialProperties(layout[kind]),
    slots: { items },
    type: layout[kind],
    version: catalog[kind].version,
  });
  const operations: BlueprintBatchOperation[] = [];
  if (row === undefined) {
    const content = section.slots.content ?? [];
    const reuse = content.length === 1 && content[0]?.type === layout.stack;
    const first = reuse ? undefined : create('stack');
    const columns = create('columns', [
      ...(first ? [first] : []),
      ...Array.from({ length: across - 1 }, () => create('stack')),
    ]);
    if (viewport && !viewport.base) {
      const counts: Record<string, number> = { [viewport.id]: across };
      if (viewport.id === 'expanded' && viewports.some((entry) => entry.id === 'medium')) {
        counts.medium = Math.min(2, across);
      }
      columns.responsive = { columns: counts };
    } else {
      columns.properties.columns = across;
    }
    operations.push({
      type: 'studio.command/insert-node',
      payload: {
        destination: { parentNodeId: section.id, position: 0, slot: 'content' },
        node: columns,
      },
    });
    for (const [position, child] of content.entries()) {
      operations.push({
        type: 'studio.command/move-node',
        payload: {
          nodeId: child.id,
          destination: { parentNodeId: first?.id ?? columns.id, position, slot: 'items' },
        },
      });
    }
    return operations;
  }

  // A count change reflows existing cells. Never remove a stack, including an
  // empty one that may carry custom layout, authoring or extension data.
  if (across !== previous) {
    const overrides = row.responsive?.columns;
    const target = viewport
      ? !viewport.base || overrides?.[viewport.id] !== undefined
        ? viewport.id
        : undefined
      : overrides
        ? 'expanded'
        : undefined;
    operations.push({
      type: 'studio.command/set-property',
      payload: {
        nodeId: row.id,
        property: 'columns',
        value: across,
        ...(target ? { viewport: target } : {}),
      },
    });
  }
  const size = row.slots.items?.length ?? 0;
  const total = append ? size + 1 : across;
  for (let position = size; position < total; position++) {
    operations.push({
      type: 'studio.command/insert-node',
      payload: {
        destination: { parentNodeId: row.id, position, slot: 'items' },
        node: create('stack'),
      },
    });
  }
  return operations;
}

export const sectionColumnStyles: CSSResult = css`
  .section-columns {
    display: grid;
    gap: 0.5rem;
    margin-block-end: 1rem;
    min-inline-size: 0;
  }

  .column-controls,
  .column-controls label {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.5rem;
  }

  .column-controls label {
    flex: 1 1 8rem;
    justify-content: space-between;
  }

  .column-controls select {
    background: var(--studio-surface, white);
    color: inherit;
    font: inherit;
    border-radius: 0.375rem;
    border: 1px solid var(--studio-border);
    min-block-size: 2.25rem;
    min-inline-size: 3.5rem;
    padding-inline: 0.5rem;
  }

  .column-add {
    color: var(--studio-primary);
  }

  .column-cells {
    display: grid;
    gap: 0.25rem;
    grid-template-columns: repeat(var(--studio-columns, 1), minmax(2.75rem, 1fr));
    overflow-x: auto;
    padding: 0.25rem;
    margin: -0.25rem;
  }

  .column-cells button {
    text-align: center;
    padding: 0.5rem 0.25rem;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .column-cells button:hover,
  .column-add:enabled:hover {
    border-color: var(--studio-primary);
    background: color-mix(in srgb, var(--studio-primary) 6%, transparent);
  }

  .section-columns p {
    color: var(--studio-muted);
    font-size: 0.8125rem;
    margin: 0;
  }
`;
