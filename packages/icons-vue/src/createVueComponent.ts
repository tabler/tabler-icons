import type { MotionBinding } from './icons/motion/bridge';
import { h, type VNode, type ComponentObjectPropsOptions } from 'vue';
import defaultAttributes from './defaultAttributes';
import type { Icon, IconNode, IconProps } from './types';

const createVueComponent = (
  type: 'outline' | 'filled',
  iconName: string,
  iconNamePascal: string,
  iconNode: IconNode,
  binding?: MotionBinding,
): Icon => {
  const component: Icon = (
    { color = 'currentColor', size = 24, stroke = 2, strokeWidth, title, motion }: IconProps,
    { slots },
  ) => {
    let paths = iconNode.map((child) => h(...child));
    if (motion && binding) {
      const update = (vnode: VNode) => binding.mount(vnode.el as SVGGElement, motion);
      paths = [
        h(
          'g',
          {
            key: 'motion',
            onVnodeMounted: update,
            onVnodeUpdated: update,
            onVnodeBeforeUnmount: (vnode: VNode) => binding.release(vnode.el as SVGGElement),
          },
          paths,
        ),
      ];
    }
    let children = [...paths, ...(slots.default ? [slots.default()] : [])];
    if (title) children = [h('title', title), ...children];
    return h(
      'svg',
      {
        ...defaultAttributes[type],
        width: size,
        height: size,
        // What `currentColor` resolves to, for the nodes that set it as their
        // own `fill` (the dots of outline icons, some filled icons).
        color: color === 'currentColor' ? undefined : color,
        class: ['tabler-icon', `tabler-icon-${iconName}`],
        ...(type === 'filled'
          ? {
              fill: color,
            }
          : {
              'stroke-width': strokeWidth ?? stroke,
              stroke: color,
            }),
      },
      children,
    );
  };

  // Declared props stay out of `attrs`, so they are not rendered as DOM
  // attributes. Everything else (class, style, listeners, extra SVG
  // attributes) falls through to the root `<svg>` and overrides the defaults.
  component.props = {
    color: null,
    size: null,
    stroke: null,
    strokeWidth: null,
    title: null,
    motion: [Boolean, String, Object],
  } as ComponentObjectPropsOptions<IconProps>;
  component.displayName = iconNamePascal;

  return component;
};

export default createVueComponent;
