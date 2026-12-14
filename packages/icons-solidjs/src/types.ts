import { JSX } from 'solid-js/jsx-runtime';

export type IconNode = [elementName: keyof JSX.IntrinsicElements, attrs: Record<string, string>][];
export type SVGAttributes = Partial<JSX.SvgSVGAttributes<SVGSVGElement>>;

export interface IconProps extends Omit<SVGAttributes, 'stroke'> {
  key?: string | number;
  color?: string;
  size?: string | number;
  /** Stroke width of an outline icon, same as `strokeWidth`. */
  stroke?: string | number;
  strokeWidth?: string | number;
  title?: string;
  class?: string;
}
