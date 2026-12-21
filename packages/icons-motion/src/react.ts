'use client';
import {
  createElement,
  forwardRef,
  useRef,
  useEffect,
  useImperativeHandle,
  type ReactElement,
  type SVGProps,
} from 'react';
import { handlers, render } from './render.js';
import type { MotionIcon } from './player.js';

import { withPreset, mountMotion, type ComponentOptions } from './component.js';
export type MotionIconProps = ComponentOptions &
  Omit<SVGProps<SVGSVGElement>, keyof ComponentOptions | 'children' | 'dangerouslySetInnerHTML'> & {
    icon: MotionIcon;
  };

export const IconMotion = forwardRef<SVGSVGElement, MotionIconProps>(function IconMotion(
  {
    icon: source,
    preset,
    animate,
    size,
    color,
    stroke,
    speed,
    delay,
    interactive,
    onPointerEnter,
    onClick,
    onFocus,
    ...rest
  },
  ref,
) {
  const svg = useRef<SVGSVGElement>(null);
  useImperativeHandle(ref, () => svg.current!, []);
  useEffect(() => {
    if (svg.current)
      return mountMotion(svg.current, withPreset(source, preset), {
        animate,
        speed,
        delay,
        interactive,
      });
  }, [source, preset, animate, speed, delay, interactive]);
  const icon = withPreset(source, preset);
  const events = handlers(icon, { speed, delay, interactive, animate });
  return render<ReactElement>(
    (tag, attrs, children) => {
      const props = Object.fromEntries(
        Object.entries(attrs).map(([k, v]) => [
          k.replace(/^stroke-([a-z])/, (_, c) => 'stroke' + c.toUpperCase()),
          v,
        ]),
      );
      if (tag === 'svg' && attrs.xmlns) {
        return createElement(
          'svg',
          {
            ...props,
            ...rest,
            ref: svg,
            onPointerEnter: (e) => {
              onPointerEnter?.(e);
              if (!e.defaultPrevented) events.onPointerEnter(e);
            },
            onClick: (e) => {
              onClick?.(e);
              if (!e.defaultPrevented) events.onClick(e);
            },
            onFocus: (e) => {
              onFocus?.(e);
              if (!e.defaultPrevented) events.onFocus(e);
            },
          },
          ...children,
        );
      }
      return createElement(tag, props, ...children);
    },
    icon,
    { size, color, stroke },
  );
});

export function createComponent(name: string, icon: MotionIcon) {
  const Component = forwardRef<SVGSVGElement, Omit<MotionIconProps, 'icon'>>((props, ref) =>
    createElement(IconMotion, { ...props, ref, icon }),
  );
  Component.displayName = name;
  return Component;
}
