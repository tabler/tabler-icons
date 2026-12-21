import type { MotionBinding } from './icons/motion/bridge';
import { h, toChildArray } from 'preact';
import defaultAttributes from './defaultAttributes';
import type { Icon, IconNode, IconProps } from './types';

const createPreactComponent = (
  type: 'outline' | 'filled',
  iconName: string,
  iconNamePascal: string,
  iconNode: IconNode,
  binding?: MotionBinding,
): Icon => {
  const Component = ({
    color = 'currentColor',
    size = 24,
    stroke = 2,
    title,
    children,
    className = '',
    class: classes = '',
    style,
    motion,
    ...rest
  }: IconProps) => {
    const paths = iconNode.map(([tag, attrs]) => h(tag, attrs));
    let group: SVGGElement | null = null;
    const ref = (node: SVGGElement | null) => {
      if (group) binding?.release(group);
      if (node && motion) binding?.mount(node, motion);
      group = node;
    };
    return h(
      'svg',
      {
        ...defaultAttributes[type],
        width: String(size),
        height: String(size),
        // What `currentColor` resolves to, for the nodes that set it as their
        // own `fill` (the dots of outline icons, some filled icons).
        color: color === 'currentColor' ? undefined : color,
        class: [`tabler-icon`, `tabler-icon-${iconName}`, classes, className]
          .filter(Boolean)
          .join(' '),
        ...(type === 'filled'
          ? {
              fill: color,
            }
          : {
              'stroke-width': stroke,
              stroke: color,
            }),
        style,
        ...rest,
      },
      [
        title && h('title', {}, title),
        motion && binding ? h('g', { ref }, paths) : paths,
        ...toChildArray(children),
      ],
    );
  };
  Component.displayName = `${iconNamePascal}`;

  return Component;
};

export default createPreactComponent;
