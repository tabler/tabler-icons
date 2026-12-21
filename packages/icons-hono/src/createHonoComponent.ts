import { motionAttributes } from './icons/motion/attributes';
import { jsx } from 'hono/jsx';
import defaultAttributes from './defaultAttributes';
import type { Icon, IconNode, IconProps } from './types';

type ClassName = IconProps['class'];

/** What a class name made with `css` from `hono/css` resolves to on the server. */
type ResolvedCssClass = string & { callbacks?: unknown[] };

const ENTITIES: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};

const escapeAttribute = (value: string) => value.replace(/[&<>"']/g, (char) => ENTITIES[char]);

/**
 * Join class names, some of which may be made with `css` from `hono/css`.
 * Those are promises and cannot be joined as strings:
 *
 * - on the server they resolve to an escaped string that carries the
 *   callbacks which add the style rule to the page, so the merged class
 *   resolves to the same kind of value and passes the callbacks on;
 * - with `hono/jsx/dom` they are read with `toString()`.
 *
 * `cx` from `hono/css` would do the same, but importing it here would add
 * `hono/css` to every bundle that uses an icon.
 */
const mergeClasses = (...classes: ClassName[]): ClassName => {
  const names = classes.filter((name) => typeof name === 'string' && name).join(' ');
  const cssClasses = classes.filter((name) => name instanceof Promise);

  if (!cssClasses.length) {
    return names;
  }

  const merged = Promise.all(cssClasses).then((resolved: ResolvedCssClass[]) =>
    Object.assign(new String([escapeAttribute(names), ...resolved].join(' ')), {
      isEscaped: true,
      callbacks: resolved.flatMap(({ callbacks = [] }) => callbacks),
    }),
  ) as unknown as Promise<string>;
  merged.toString = () => [names, ...cssClasses.map(String)].join(' ');

  return merged;
};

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
    motion,
    ...rest
  }: IconProps) =>
    jsx(
      'svg',
      {
        ...defaultAttributes[type],
        width: String(size),
        height: String(size),
        // What `currentColor` resolves to, for the nodes that set it as their
        // own `fill` (the dots of outline icons, some filled icons).
        color: color === 'currentColor' ? undefined : color,
        class: mergeClasses(`tabler-icon`, `tabler-icon-${iconName}`, classes, className),
        ...(type === 'filled'
          ? {
              fill: color,
            }
          : {
              'stroke-width': stroke,
              stroke: color,
            }),
        style,
        ...motionAttributes(iconName, motion),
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
