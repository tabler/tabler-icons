import { motionFor, type IconAnimation } from './bridge.js';
import { loaders, presetNames } from './loaders.js';
import type { Preset } from './icons.js';

const selector = 'svg[data-animate]';

function options(svg: SVGSVGElement): IconAnimation | undefined {
  const trigger = svg.getAttribute('data-animate') || 'hover';
  if (trigger !== 'hover' && trigger !== 'loop' && trigger !== 'click') return;
  const preset = svg.getAttribute('data-motion-preset');
  if (preset !== null && !presetNames.has(preset)) return;
  const speed = Number(svg.getAttribute('data-motion-speed') ?? 1);
  const delay = Number(svg.getAttribute('data-motion-delay') ?? 0);
  if (!Number.isFinite(speed) || speed <= 0 || !Number.isFinite(delay) || delay < 0) return;
  return {
    trigger,
    preset: (preset ?? undefined) as Preset | undefined,
    speed,
    delay,
  };
}

function bind(svg: SVGSVGElement) {
  const name =
    svg.getAttribute('data-tabler-icon') ??
    Array.from(svg.classList)
      .find((c) => c.startsWith('icon-tabler-') || c.startsWith('tabler-icon-'))
      ?.replace(/^(icon-tabler-|tabler-icon-)/, '');
  const config = options(svg);
  if (!name || !config || !Object.prototype.hasOwnProperty.call(loaders, name)) return;
  const binding = motionFor(loaders[name as keyof typeof loaders]);
  const paths = svg.querySelectorAll(':scope > path');
  if (!paths.length) return;
  const group = svg.ownerDocument.createElementNS('http://www.w3.org/2000/svg', 'g');
  paths[0].before(group);
  group.append(...Array.from(paths));
  binding.mount(group, config);
  return () => {
    binding.release(group);
    group.replaceWith(...Array.from(group.childNodes));
  };
}

/** Enhance server-rendered SVGs, including fragments inserted during navigation. */
export function initMotion(root: Document | Element = document) {
  const active = new Map<SVGSVGElement, () => void>();
  function scan(node: Element | Document) {
    const icons = Array.from(node.querySelectorAll<SVGSVGElement>(selector));
    if (node instanceof SVGSVGElement && node.matches(selector)) icons.push(node);
    for (const svg of icons) {
      if (active.has(svg)) continue;
      const dispose = bind(svg);
      if (dispose) active.set(svg, dispose);
    }
  }
  scan(root);
  const observer = new MutationObserver((records) => {
    for (const record of records) {
      if (record.type === 'attributes' && record.target instanceof SVGSVGElement) {
        const svg = record.target;
        active.get(svg)?.();
        active.delete(svg);
        scan(svg);
      }
      for (const node of Array.from(record.addedNodes))
        if (node instanceof Element && root.contains(node)) scan(node);
    }
    for (const [svg, dispose] of active)
      if (!root.contains(svg)) {
        dispose();
        active.delete(svg);
      }
  });
  observer.observe(root, {
    childList: true,
    subtree: true,
    attributeFilter: [
      'data-animate',
      'data-tabler-icon',
      'data-motion-preset',
      'data-motion-speed',
      'data-motion-delay',
    ],
  });
  return () => {
    observer.disconnect();
    for (const dispose of active.values()) dispose();
    active.clear();
  };
}
