import { forwardRef, createElement } from 'react';
import { useIconsConfig } from './context';
import defaultAttributes from './defaultAttributes';
import type { IconNode, IconProps } from './types';

const createReactComponent = (
  type: 'outline' | 'filled',
  iconName: string,
  iconNamePascal: string,
  iconNode: IconNode,
) => {
  const Component = forwardRef<SVGSVGElement, IconProps>((props: IconProps, ref) => {
    const config = useIconsConfig();
    // Destructuring defaults apply to `undefined` only, so an explicit `null`
    // prop still reaches the `<svg>` and removes the attribute, as it always has.
    const {
      color = config.color ?? 'currentColor',
      size = config.size ?? 24,
      stroke = config.stroke ?? 2,
      title,
      className,
      children,
      ...rest
    } = props;

    return createElement(
      'svg',
      {
        ref,
        ...defaultAttributes[type],
        width: size,
        height: size,
        className: [`tabler-icon`, `tabler-icon-${iconName}`, config.className, className]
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
        ...iconNode.map(([tag, attrs]) => createElement(tag, attrs)),
        ...(Array.isArray(children) ? children : [children]),
      ],
    );
  });

  Component.displayName = `${iconNamePascal}`;

  return Component;
};

export default createReactComponent;
