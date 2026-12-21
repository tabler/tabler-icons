import { playMotion, reduced, type MotionIcon, type PlaybackOptions } from './player.js';

export interface MotionOptions extends PlaybackOptions {
  size?: number | string;
  color?: string;
  stroke?: number | string;
  interactive?: boolean;
}
export interface TriggerOptions extends MotionOptions {
  animate?: 'hover' | 'click' | 'loop';
}

type Target = { currentTarget: SVGSVGElement };
export function handlers(icon: MotionIcon, options: TriggerOptions) {
  function start(svg: SVGSVGElement, explicit = false) {
    if (
      options.animate === 'loop' ||
      (options.animate === 'click' && !explicit) ||
      (options.animate === 'hover' && explicit)
    )
      return;
    if (options.interactive !== false && (explicit || !reduced(svg)))
      void playMotion(svg, icon, options);
  }
  return {
    onPointerEnter: (e: Target & { pointerType: string }) => {
      if (e.pointerType === 'mouse') start(e.currentTarget);
    },
    onClick: (e: Target) => start(e.currentTarget, true),
    onFocus: (e: Target) => start(e.currentTarget),
  };
}

type Attributes = Record<string, string | number>;
export function render<T>(
  h: (tag: string, attr: Attributes, children: T[]) => T,
  icon: MotionIcon,
  { size = 24, color = 'currentColor', stroke = 2 }: MotionOptions,
) {
  const parts = icon.paths.map((part, i) => {
    const attrs: Attributes = { d: part.d, 'data-index': i };
    if (part.hidden) attrs['opacity'] = 0;
    if (part.width) attrs['stroke-width'] = part.width;
    if (part.dash) attrs['stroke-dasharray'] = part.dash;
    if (part.fill === 'paper') attrs['fill'] = 'var(--tabler-motion-paper, var(--paper, white))';
    if (part.fill === 'solid') {
      attrs['fill'] = 'currentColor';
      attrs['stroke'] = 'none';
    }
    const path = h('path', attrs, []);
    if (!part.clip) return path;
    const [x, y, width, height] = part.clip;
    return h('svg', { x, y, width, height, viewBox: part.clip.join(' '), overflow: 'hidden' }, [
      path,
    ]);
  });
  return h(
    'svg',
    {
      xmlns: 'http://www.w3.org/2000/svg',
      'aria-hidden': 'true',
      width: size,
      height: size,
      viewBox: '0 0 24 24',
      fill: 'none',
      stroke: color,
      'stroke-width': stroke,
      'stroke-linecap': 'round',
      'stroke-linejoin': 'round',
    },
    [h('g', {}, parts)],
  );
}
