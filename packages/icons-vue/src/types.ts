import type { IconAnimation } from './icons/motion/bridge';
export type { IconAnimation };
import type { SVGAttributes, FunctionalComponent } from 'vue';

export interface SVGProps extends Partial<SVGAttributes> {
  size?: 24 | number | string;
  strokeWidth?: number | string;
}

export type IconNode = [elementName: string, attrs: Record<string, string>][];
export interface IconProps extends Partial<Omit<SVGProps, 'stroke'>> {
  size?: string | number;
  stroke?: string | number;
  title?: string;
  motion?: IconAnimation;
}

export type Icon = FunctionalComponent<IconProps>;
