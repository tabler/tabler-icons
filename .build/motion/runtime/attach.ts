import { createIcon } from './index.js';
import { handlers } from './render.js';
import { mountMotion, withPreset } from './component.js';
import type { MotionIcon } from './player.js';
import type { Settings } from './bridge.js';

export function attachIcon(
  group: SVGGElement,
  source: MotionIcon,
  options: Settings,
  clicked: boolean,
) {
  const svg = group.ownerSVGElement!;
  const icon = withPreset(source, options.preset);
  const layer = createIcon(icon, { interactive: false }).firstElementChild!;
  group.before(layer);
  group.style.display = 'none';
  const events = handlers(icon, options);
  const enter = (e: PointerEvent) =>
    events.onPointerEnter({ currentTarget: svg, pointerType: e.pointerType });
  const focus = () => events.onFocus({ currentTarget: svg });
  const click = () => events.onClick({ currentTarget: svg });
  const stop = mountMotion(svg, icon, options);
  svg.addEventListener('pointerenter', enter);
  svg.addEventListener('focus', focus);
  svg.addEventListener('click', click);
  if (clicked) click();
  else if (svg.matches(':hover,:focus-visible')) focus();
  return () => {
    svg.removeEventListener('pointerenter', enter);
    svg.removeEventListener('focus', focus);
    svg.removeEventListener('click', click);
    stop();
    layer.remove();
    group.style.removeProperty('display');
  };
}
