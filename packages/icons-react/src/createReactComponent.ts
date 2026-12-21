import type { MotionBinding } from './icons/motion/bridge';
import { forwardRef, createElement } from 'react';
import defaultAttributes from './defaultAttributes';
import type { IconNode, IconProps } from './types';

const createReactComponent = (
  type: 'outline' | 'filled',
  iconName: string,
  iconNamePascal: string,
  iconNode: IconNode,
  binding?: MotionBinding,
) => {
  const Component = forwardRef<SVGSVGElement, IconProps>(
    (
      {
        color = 'currentColor',
        size = 24,
        stroke = 2,
        title,
        className,
        children,
        motion,
        ...rest
      }: IconProps,
      ref,
    ) => {
      let paths = iconNode.map(([tag, attrs]) => createElement(tag, attrs));
      if (motion && binding) {
        let current: SVGGElement | null = null;
        const groupRef =
          typeof window === 'undefined'
            ? undefined
            : (group: SVGGElement | null) => {
                if (current) binding.release(current);
                if (group) binding.mount(group, motion);
                current = group;
              };
        paths = [createElement('g', { key: 'motion', ref: groupRef }, paths)];
      }
      return createElement(
        'svg',
        {
          ref,
          ...defaultAttributes[type],
          width: size,
          height: size,
          // What `currentColor` resolves to, for the nodes that set it as their
          // own `fill` (the dots of outline icons, some filled icons).
          color: color === 'currentColor' ? undefined : color,
          className: [`tabler-icon`, `tabler-icon-${iconName}`, className]
            .filter(Boolean)
            .join(' '),
          ...(type === 'filled'
            ? {
                fill: color,
              }
            : {
                strokeWidth: stroke,
                stroke: color,
              }),
          ...rest,
        },
        [
          title && createElement('title', { key: 'svg-title' }, title),
          ...paths,
          ...(Array.isArray(children) ? children : [children]),
        ],
      );
    },
  );

  Component.displayName = `${iconNamePascal}`;

  return Component;
};

export default createReactComponent;
