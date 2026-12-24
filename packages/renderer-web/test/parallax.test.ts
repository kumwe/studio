import { describe, expect, it } from 'vitest';
import { createStudioParallax, needsStudioPublicEnhancementRuntime } from '../src/index.js';
import { parseStudioMotion } from '@kumwe/studio-core';

const ramp = [
  { position: 0, value: 0 },
  { position: 100, value: 100 },
];
const viewport = { top: 100, width: 1000, height: 800, scale: 0.5 };

function scene(parallax: unknown) {
  const root = document.createElement('section');
  const node = document.createElement('article');
  root.append(node);
  node.dataset.studioAnimation = 'parallax';
  node.dataset.studioNode = 'item';
  node.dataset.studioScope = 's6974656d';
  node.dataset.studioParallax = JSON.stringify({ parallax });
  node.getBoundingClientRect = () => new DOMRect(0, 275, 100, 50);
  root.getBoundingClientRect = () => new DOMRect(0, 100, 200, 400);
  const controller = createStudioParallax(root);
  controller.update(viewport);
  return { style: node.style, controller };
}

describe('scroll-driven presentation', () => {
  it('combines six independent tracks, origin and stacking in scaled viewport coordinates', () => {
    expect(needsStudioPublicEnhancementRuntime([{ kind: 'parallax' }])).toBe(true);
    const { style, controller } = scene({
      x: [
        { position: 0, value: -50, unit: '%' },
        { position: 100, value: 20, unit: 'vw' },
      ],
      y: [
        { position: 0, value: 10, unit: 'vh' },
        { position: 100, value: 0 },
      ],
      rotate: ramp,
      scale: ramp,
      opacity: [
        { position: 0, value: 0 },
        { position: 50, value: 75 },
        { position: 100, value: 0 },
      ],
      blur: [
        { position: 0, value: 10 },
        { position: 100, value: 0 },
      ],
      origin: 'top left',
      zIndex: true,
      breakpoint: 900,
    });
    expect(style.transform).toBe('translateX(50px) translateY(40px) rotate(50deg) scale(0.5)');
    expect(style.transformOrigin).toBe('top left');
    expect(style.opacity).toBe('0.75');
    expect(style.filter).toBe('blur(5px)');
    expect(style.zIndex).toBe('100');
    controller.update({ ...viewport, width: 899 });
    expect(style.filter).toBe('');
    expect(style.transform).toBe('');
    controller.update(viewport);
    expect(style.opacity).toBe('0.75');
    controller.dispose();
    expect(style.opacity).toBe('');
    expect(style.zIndex).toBe('');
  });
  it('measures the requested trigger, resolves mixed offsets and applies easing', () => {
    expect(scene({ opacity: ramp, easing: 25 }).style.opacity).toBe('0.25');
    expect(scene({ opacity: ramp, easing: -25 }).style.opacity).toBe('0.75');
    const { style } = scene({
      opacity: ramp,
      target: 'parent',
      start: { px: 40, vh: 25, percent: 20 },
      end: { px: 200 },
    });
    expect(Number(style.opacity)).toBeCloseTo(0.4);
  });
  it('refuses unsafe or unordered data even if a DOM attribute was modified after rendering', () => {
    for (const parallax of [
      {},
      { x: ramp.slice(0, 1) },
      { x: [...ramp].reverse() },
      { opacity: [ramp[0], ramp[0]] },
      { blur: [ramp[0], { position: 100, value: 101 }] },
      { x: [ramp[0], { position: 100, value: 50, unit: 'em' }] },
      { scale: ramp, origin: 'url(image)' },
      { y: ramp, start: { css: '100%' } },
    ]) {
      expect(() => parseStudioMotion({ parallax })).toThrow();
      expect(scene(parallax).style.transform).toBe('');
    }
  });
});
