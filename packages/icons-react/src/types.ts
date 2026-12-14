import { ForwardRefExoticComponent, FunctionComponent, ReactNode, RefAttributes } from 'react';
export type { ReactNode } from 'react';

/**
 * Names of the SVG elements an icon can be built from.
 *
 * This used to be `keyof ReactSVG`, but `ReactSVG` was removed in
 * @types/react 19, which broke type-checking for anyone not running with
 * `skipLibCheck`. The set below reproduces `ReactSVG`'s keys exactly, so the
 * type is unchanged for consumers while no longer depending on a React type
 * that comes and goes between majors.
 */
export type SvgElementName =
  | 'animate'
  | 'circle'
  | 'clipPath'
  | 'defs'
  | 'desc'
  | 'ellipse'
  | 'feBlend'
  | 'feColorMatrix'
  | 'feComponentTransfer'
  | 'feComposite'
  | 'feConvolveMatrix'
  | 'feDiffuseLighting'
  | 'feDisplacementMap'
  | 'feDistantLight'
  | 'feDropShadow'
  | 'feFlood'
  | 'feFuncA'
  | 'feFuncB'
  | 'feFuncG'
  | 'feFuncR'
  | 'feGaussianBlur'
  | 'feImage'
  | 'feMerge'
  | 'feMergeNode'
  | 'feMorphology'
  | 'feOffset'
  | 'fePointLight'
  | 'feSpecularLighting'
  | 'feSpotLight'
  | 'feTile'
  | 'feTurbulence'
  | 'filter'
  | 'foreignObject'
  | 'g'
  | 'image'
  | 'line'
  | 'linearGradient'
  | 'marker'
  | 'mask'
  | 'metadata'
  | 'path'
  | 'pattern'
  | 'polygon'
  | 'polyline'
  | 'radialGradient'
  | 'rect'
  | 'stop'
  | 'svg'
  | 'switch'
  | 'symbol'
  | 'text'
  | 'textPath'
  | 'tspan'
  | 'use'
  | 'view';

export type IconNode = [elementName: SvgElementName, attrs: Record<string, string>][];

export interface IconProps extends Partial<Omit<React.ComponentPropsWithoutRef<'svg'>, 'stroke'>> {
  size?: string | number;
  stroke?: string | number;
  title?: string;
}

export type Icon = FunctionComponent<IconProps>;

/** Defaults an `IconsProvider` sets for the icons rendered below it. */
export interface IconsConfig {
  /** Width and height of the icons. */
  size?: string | number;
  /** Stroke color of outline icons, fill color of filled icons. */
  color?: string;
  /** Stroke width of outline icons. */
  stroke?: string | number;
  /** Classes added to every icon, before the icon's own `className`. */
  className?: string;
}

export interface IconsProviderProps extends IconsConfig {
  children?: ReactNode;
}

export type TablerIcon = ForwardRefExoticComponent<IconProps & RefAttributes<SVGSVGElement>>;
