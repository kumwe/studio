import { CORE_LAYOUT_BLOCK_TYPES as layout, coreLayoutInitialProperties } from '@kumwe/studio-core';
import type {
  BlockDefinition,
  BlueprintBatchOperation,
  BlueprintNode,
  StudioTracks,
  StudioTrackPlan,
  ThemeViewport,
} from '@kumwe/studio-protocol';
import { css, html, svg, nothing, type TemplateResult, type CSSResult } from 'lit';
import type { StudioMessageKey } from './messages.js';
type Text = (key: StudioMessageKey, parameters?: Record<string, string>) => string;

export interface ColumnPicker {
  choose: (widths: number[]) => void;
  available: (count: number) => boolean;
}

const FIXED = -240;
const fixedPlans: [StudioMessageKey, number[]][] = [
  ['studio.shell/layout-fixed-left', [FIXED, 1]],
  ['studio.shell/layout-fixed-right', [1, FIXED]],
  ['studio.shell/layout-fixed-inner', [1, FIXED, 1]],
  ['studio.shell/layout-fixed-outer', [FIXED, 1, FIXED]],
];
const ratios = [
  [2, 1],
  [1, 2],
  [3, 1],
  [1, 3],
  [2, 1, 1],
  [1, 1, 2],
  [1, 2, 1],
  [2, 3],
  [3, 2],
  [1, 4],
  [4, 1],
  [3, 1, 1],
  [1, 1, 3],
  [1, 3, 1],
  [2, 1, 1, 1],
  [1, 1, 1, 2],
  [1, 5],
  [5, 1],
];

function equal(count: number): number[] {
  return Array.from({ length: count }, () => 1);
}

export function trackView(viewport: ThemeViewport | undefined): keyof StudioTracks {
  return viewport?.id === 'compact' || viewport?.id === 'medium' ? viewport.id : 'expanded';
}

export function columnPlan(
  node: BlueprintNode,
  viewport: ThemeViewport | undefined,
  count: number,
): StudioTrackPlan {
  const plan = node.tracks?.[trackView(viewport)];
  return {
    widths: plan?.widths.length === count ? plan.widths : equal(count),
    ...(plan?.reverse ? { reverse: true } : {}),
  };
}

/** Configure rows created by either the palette or the in-place split command. */
export function applyColumnPlan(
  node: BlueprintNode,
  across: number,
  viewport: ThemeViewport | undefined,
  viewports: ThemeViewport[],
  widths?: number[],
): void {
  if (viewport && !viewport.base) {
    const counts: Record<string, number> = { [viewport.id]: across };
    if (viewport.id === 'expanded' && viewports.some((entry) => entry.id === 'medium')) {
      counts.medium = Math.min(2, across);
    }
    node.responsive = { columns: counts };
    node.properties.columns = 1;
  } else {
    node.properties.columns = across;
  }
  if (widths?.some((value) => value !== 1)) node.tracks = { [trackView(viewport)]: { widths } };
}

/** A bounded visual approximation for the narrow outline. Keep every item keyboard reachable. */
export function columnMap(
  node: BlueprintNode,
  viewport: ThemeViewport | undefined,
  count: number,
): (element?: Element) => void {
  return (element) => {
    if (!(element instanceof HTMLElement)) return;
    const plan = columnPlan(node, viewport, count);
    const minimum = element.classList.contains('column-cells') ? '2.75rem' : '3.75rem';
    element.style.gridTemplateColumns = node.tracks
      ? plan.widths
          .map((value) =>
            Number.isInteger(value) && value < 0
              ? `minmax(${minimum},${Math.max(60, Math.min(240, -value / 4))}px)`
              : `minmax(${minimum},${Number.isInteger(value) ? Math.min(100, Math.max(1, value)) : 1}fr)`,
          )
          .join(' ')
      : '';
    // Lit updates the parent attributes before it installs the new list of children.
    queueMicrotask(() => {
      for (const [index, child] of [...element.children].entries())
        if (child instanceof HTMLElement)
          child.style.order = plan.reverse ? String(-index - 1) : '';
    });
  };
}

export function renderColumnPicker(
  picker: ColumnPicker,
  text: Text,
  close: () => void,
): TemplateResult {
  const card = (widths: number[], label: string): TemplateResult => {
    const visual = widths.map((width) => (width < 0 ? 1 : widths.includes(FIXED) ? 2 : width));
    const unit = 120 / visual.reduce((sum, width) => sum + width, 0);
    let position = 0;
    return html`<button
      type="button"
      data-layout=${widths.join(':')}
      ?disabled=${!picker.available(widths.length)}
      @click=${(): void => {
        close();
        picker.choose(widths);
      }}
    >
      <svg viewBox="0 0 120 42" aria-hidden="true">
        ${visual.map((width, index) => {
          const x = position + 2;
          position += width * unit;
          return svg`<rect x=${x} y="2" width=${width * unit - 4} height="38" rx="2" class=${widths[index] === FIXED ? 'fixed' : ''}></rect>`;
        })}
      </svg>
      ${label}
    </button>`;
  };
  return html`<dialog
    class="layout-picker"
    aria-labelledby="layout-title"
    @cancel=${close}
    @keydown=${(event: KeyboardEvent): void => event.stopPropagation()}
  >
    <header>
      <h2 id="layout-title">${text('studio.shell/layout-heading')}</h2>
      <button type="button" aria-label=${text('studio.shell/layout-close')} @click=${close}>
        ×
      </button>
    </header>
    <h3>${text('studio.shell/layout-equal')}</h3>
    <div>
      ${[1, 2, 3, 4, 5, 6].map((count) =>
        card(
          equal(count),
          count === 1
            ? text('studio.shell/region-one')
            : text('studio.shell/add-columns', { count: String(count) }),
        ),
      )}
    </div>
    <h3>${text('studio.shell/layout-proportional')}</h3>
    <div>${ratios.map((widths) => card(widths, widths.join(' : ')))}</div>
    <h3>${text('studio.shell/layout-fixed')}</h3>
    <div>${fixedPlans.map(([key, widths]) => card(widths, text(key)))}</div>
  </dialog>`;
}

export function renderTrackControls(
  plan: StudioTrackPlan,
  text: Text,
  change: (plan: StudioTrackPlan) => void,
): TemplateResult {
  const { widths } = plan;
  const update = (index: number, width: number): void => {
    if (width !== widths[index]) change({ ...plan, widths: widths.with(index, width) });
  };
  return html`${
      widths.length === 1
        ? nothing
        : html`
            <details class="track-widths">
              <summary>${text('studio.shell/layout-adjust')}</summary>
              ${widths.map((width, i) => {
                const fixed = width < 0;
                const number = String(i + 1);
                return html`<div>
                  <span>${text('studio.shell/columns-cell', { number })}</span>
                  <input
                    type="number"
                    min=${fixed ? 64 : 1}
                    max=${fixed ? 960 : 100}
                    step="1"
                    ?disabled=${!fixed && widths.filter((value) => value > 0).length === 1}
                    aria-label=${text('studio.shell/layout-size', { number })}
                    .value=${String(Math.abs(width))}
                    @change=${(event: Event): void => {
                      const input = event.currentTarget as HTMLInputElement;
                      const value = input.valueAsNumber;
                      if (Number.isInteger(value) && input.checkValidity())
                        update(i, fixed ? -value : value);
                      else input.value = String(Math.abs(width));
                    }}
                  />
                  <select
                    aria-label=${text('studio.shell/layout-unit', { number })}
                    @change=${(event: Event): void => update(i, (event.currentTarget as HTMLSelectElement).value === 'px' ? FIXED : 1)}
                  >
                    <option value="share" .selected=${!fixed}>
                      ${text('studio.shell/layout-share')}
                    </option>
                    <option value="px" .selected=${fixed}>
                      ${text('studio.shell/layout-unit-pixels')}
                    </option>
                  </select>
                </div>`;
              })}
              <p>${text('studio.shell/layout-width-hint')}</p>
            </details>
          `
    }
    <label class="track-order"
      ><input
        type="checkbox"
        .checked=${!!plan.reverse}
        @change=${(event: Event): void =>
          change(
            (event.currentTarget as HTMLInputElement).checked
              ? { widths, reverse: true }
              : { widths },
          )}
      />
      ${text('studio.shell/layout-reverse')}</label
    >
    ${plan.reverse ? html`<p>${text('studio.shell/layout-reverse-hint')}</p>` : nothing}`;
}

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
  plan?: StudioTrackPlan;
  newRow?: boolean;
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
    const slot = section.type === layout.stack ? 'items' : 'content';
    const children = section.slots[slot] ?? [];
    const content = change.newRow ? [] : children;
    const reuse = content.length === 1 && content[0]?.type === layout.stack;
    const first = reuse ? undefined : create('stack');
    const columns = create('columns', [
      ...(first ? [first] : []),
      ...Array.from({ length: across - 1 }, () => create('stack')),
    ]);
    applyColumnPlan(columns, across, viewport, viewports, change.plan?.widths);
    // In an empty cell, adding a lower row must leave a place for content above it.
    if (change.newRow && section.type === layout.stack && !children.length) {
      operations.push({
        type: 'studio.command/insert-node',
        payload: {
          destination: { parentNodeId: section.id, position: 0, slot },
          node: create('columns', [create('stack')]),
        },
      });
    }
    operations.push({
      type: 'studio.command/insert-node',
      payload: {
        destination: {
          parentNodeId: section.id,
          position: change.newRow ? children.length + operations.length : 0,
          slot,
        },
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
  if (change.plan) {
    const target = trackView(viewport);
    const tracks = { ...row.tracks, [target]: change.plan };
    if (JSON.stringify(row.tracks?.[target]) !== JSON.stringify(change.plan))
      operations.push({
        type: 'studio.command/set-tracks',
        payload: { nodeId: row.id, tracks },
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
  .layout-picker {
    box-sizing: border-box;
    color: inherit;
    background: var(--studio-surface, white);
    padding: 0 1.5rem 1.5rem;
    border: 1px solid var(--studio-border);
    border-radius: 0.75rem;
    inline-size: min(50rem, 96vw);
    max-block-size: 90dvh;
    box-shadow: 0 18px 60px #17212d30;
    overscroll-behavior: contain;
  }
  .layout-picker::backdrop {
    background: #17212d60;
  }
  .layout-picker header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    position: sticky;
    inset-block-start: 0;
    background: inherit;
    border-block-end: 1px solid var(--studio-border);
    padding-block: 0.75rem;
  }
  .layout-picker header button {
    font-size: 1.5rem;
    padding: 0.25rem 0.6rem;
  }
  .layout-picker h2 {
    margin: 0;
    font-size: 1.125rem;
  }
  .layout-picker h3 {
    font-size: 0.875rem;
    margin: 1.25rem 0 0.625rem;
  }
  .layout-picker > div {
    display: grid;
    gap: 0.5rem;
    grid-template-columns: repeat(auto-fit, minmax(min(6.5rem, 100%), 1fr));
  }
  .layout-picker > div button {
    display: grid;
    justify-items: center;
    gap: 0.5rem;
    padding: 0.5rem;
    font-size: 0.8125rem;
    font-variant-numeric: tabular-nums;
    background: transparent;
    min-inline-size: 0;
    border: 1px solid var(--studio-border);
  }
  .layout-picker svg {
    inline-size: 100%;
    max-inline-size: 7rem;
  }
  .layout-picker rect {
    fill: #8698ab14;
    stroke: currentColor;
  }
  .layout-picker .fixed {
    fill: #8296aa85;
  }
  .layout-picker > div button:enabled:is(:hover, :focus-visible) {
    color: var(--studio-primary);
    background: #0070cf0b;
    border-color: currentColor;
  }
  .layout-picker > div button:enabled:is(:hover, :focus-visible) rect:not(.fixed) {
    fill: #0070cf1a;
  }
  .layout-actions,
  .track-order,
  .track-widths > div {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 0.375rem;
  }
  .layout-actions button {
    flex: 1 1 auto;
    color: var(--studio-primary);
  }
  .track-widths > div {
    margin-block: 0.5rem;
    font-size: 0.8125rem;
  }
  .track-widths summary,
  .track-order {
    cursor: pointer;
    font-size: 0.875rem;
  }
  .track-widths input,
  .track-widths select {
    color: inherit;
    font: inherit;
    border: 1px solid var(--studio-border);
    border-radius: 0.25rem;
    min-inline-size: 0;
    min-block-size: 2.25rem;
    padding: 0.25rem;
    flex: 1 1 4.5rem;
    inline-size: 4.5rem;
  }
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
