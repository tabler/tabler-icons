import { render, handlers, type MotionOptions } from './render.js';
import { stopMotion, type MotionIcon } from './player.js';
export { playMotion, stopMotion, type MotionIcon, type PlaybackOptions } from './player.js';
export type { MotionOptions } from './render.js';

export function createIcon(icon: MotionIcon, options: MotionOptions = {}): SVGSVGElement {
  const svg = render<SVGElement>(
    (tag, attrs, children) => {
      const el = document.createElementNS('http://www.w3.org/2000/svg', tag);
      for (const [key, value] of Object.entries(attrs)) el.setAttribute(key, String(value));
      el.append(...children);
      return el;
    },
    icon,
    options,
  ) as SVGSVGElement;
  if (options.interactive !== false) bindMotion(svg, icon, options);
  return svg;
}

/** Pass a parent button as trigger to include its entire hit area. */
export function bindMotion(
  svg: SVGSVGElement,
  icon: MotionIcon,
  options: MotionOptions = {},
  trigger: Element = svg,
) {
  const events = handlers(icon, options);
  const enter = (e: Event) =>
    events.onPointerEnter({ currentTarget: svg, pointerType: (e as PointerEvent).pointerType });
  const focus = () => events.onFocus({ currentTarget: svg });
  const click = () => events.onClick({ currentTarget: svg });
  trigger.addEventListener('pointerenter', enter);
  trigger.addEventListener('focus', focus);
  trigger.addEventListener('click', click);
  return () => {
    trigger.removeEventListener('pointerenter', enter);
    trigger.removeEventListener('focus', focus);
    trigger.removeEventListener('click', click);
    stopMotion(svg);
  };
}
