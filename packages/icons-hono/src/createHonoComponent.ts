import { jsx } from 'hono/jsx';
import defaultAttributes from './defaultAttributes';
import type { Icon, IconNode, IconProps } from './types';

const createHonoComponent = (
  type: 'outline' | 'filled',
  iconName: string,
  iconNamePascal: string,
  iconNode: IconNode,
): Icon => {
  const Component: Icon = ({
    color = 'currentColor',
    size = 24,
    stroke = 2,
    title,
    children,
    className = '',
    class: classes = '',
    style,
    ...rest
  }: IconProps) =>
    jsx(
      'svg',
      {
        ...defaultAttributes[type],
        width: String(size),
        height: String(size),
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
      title ? jsx('title', {}, title) : null,
      ...iconNode.map(([tag, attrs]) => jsx(tag, attrs)),
      children,
    );

  Component.displayName = `${iconNamePascal}`;

  return Component;
};

export default createHonoComponent;
