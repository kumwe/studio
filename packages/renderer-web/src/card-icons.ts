import { CORE_PRODUCTION_BLOCK_TYPES as blocks } from '@kumwe/studio-core';
import type { BlueprintNode } from '@kumwe/studio-protocol';

/** Trusted paths shared by the picker and the renderer. Icon names never become SVG markup. */
const paths = {
  'card-boxes': `M12 2l5 3v5l-5 3-5-3V5zM7 5l5 3 5-3m-5 3v5M7 10l-5 3v6l5 3 5-3 5 3 5-3v-6l-5-3M2 13l5 3 5-3 5 3 5-3M7 16v6m5-9v6m5-3v6`,
  'card-cube': `M12 2l9 5v10l-9 5-9-5V7zM12 6l5.5 3v6L12 18l-5.5-3V9zM6.5 9l5.5 3 5.5-3M12 12v6`,
  'card-puzzle': `M9 3h6v4a2.5 2.5 0 1 1 3 3h4v6h-4a2.5 2.5 0 1 1-3 3v3H9v-3a2.5 2.5 0 1 1-3-3H2v-6h4a2.5 2.5 0 1 1 3-3z`,
  'card-code': `M7 6l-5 6 5 6M17 6l5 6-5 6M14 3l-4 18`,
  'card-star': `M12 2l3 6.5 7 .9-5 5 1.2 7L12 18l-6.2 3.4 1.2-7-5-5 7-.9z`,
  'card-heart': `M12 21 3.7 13a5.8 5.8 0 0 1 8.3-8 5.8 5.8 0 0 1 8.3 8z`,
  'card-check': `M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M7 12l3 3 7-7`,
  'card-globe': `M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M2 12h20M12 2q-9 10 0 20 9-10 0-20`,
  'card-arrow': 'M3 12h18m-7-7 7 7-7 7',
} as const;
export const STUDIO_CARD_ICONS: Readonly<typeof paths> = Object.freeze(paths);

export function isStudioCardIconName(value: unknown): value is keyof typeof STUDIO_CARD_ICONS {
  return typeof value === 'string' && Object.hasOwn(STUDIO_CARD_ICONS, value);
}

/** A leading library icon keeps its independent identity and bindings in the existing actions slot. */
export function studioCardIcon(node: Readonly<BlueprintNode>): BlueprintNode | undefined {
  const first = node.slots.actions?.[0];
  return node.type === blocks.card &&
    first?.type === blocks.icon &&
    first.properties.decorative === true &&
    isStudioCardIconName(first.properties.name)
    ? first
    : undefined;
}
