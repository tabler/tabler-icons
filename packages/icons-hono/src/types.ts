import type { IconAnimation } from './icons/motion/bridge';
export type { IconAnimation };
import type { Child, FC } from 'hono/jsx';

export type IconNode = [elementName: string, attrs: Record<string, string>][];

export interface IconProps {
  color?: string;
  size?: string | number;
  stroke?: string | number;
  title?: string;
  motion?: IconAnimation;
  /** A class name, or one made with `css` from `hono/css`. */
  class?: string | Promise<string>;
  className?: string | Promise<string>;
  style?: string | Record<string, unknown>;
  children?: Child;
  /**
   * Any other attribute is forwarded to the `<svg>` element. Hono has no
   * typings for SVG attributes (it types `svg` as a record of any props), so
   * they are not narrowed here either.
   */
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  [attribute: string]: any;
}

export type Icon = FC<IconProps>;
