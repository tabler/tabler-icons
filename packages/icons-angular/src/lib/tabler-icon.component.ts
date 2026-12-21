import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  effect,
  ElementRef,
  inject,
  input,
  Renderer2,
  signal,
} from '@angular/core';
import { motionFor, type MotionBinding } from '../icons/motion/bridge';
import defaultAttributes from '../defaultAttributes';
import { TablerIcon, TablerIconNode, type IconAnimation } from '../types';
import { TABLER_ICON_CONFIG } from './tabler-icon.config';
import { ITablerIconProvider, TABLER_ICONS } from './tabler-icon.provider';

type SvgAttributes = { [key: string]: string | number | undefined };

/**
 * Component for rendering Tabler icons in Angular applications.
 * Supports both outline and filled icon types.
 *
 * @example
 * ```html
 * <!-- Using icon name (requires provideTablerIcons) -->
 * <tabler-icon icon="home" [size]="24" color="blue" />
 *
 * <!-- Using direct icon object (best for tree-shaking) -->
 * <tabler-icon [icon]="IconHome" [size]="24" />
 * ```
 */
@Component({
  selector: 'tabler-icon',
  template: '',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[style.height.px]': 'size() ?? config().size',
    '[style.width.px]': 'size() ?? config().size',
  },
})
export class TablerIconComponent {
  /**
   * Icon to display. Can be a TablerIcon object or a string name.
   * @required
   */
  icon = input.required<TablerIcon | string>();

  /**
   * Color of the icon. For outline icons, this sets the stroke color.
   * For filled icons, this sets the fill color.
   */
  color = input<string>();

  /** Bare motion and true both enable hover and keyboard focus. */
  motion = input<IconAnimation | ''>(false);

  /**
   * Stroke width for outline icons. Defaults to 2.
   */
  stroke = input<number>();

  /**
   * Additional CSS classes to apply to the icon element.
   */
  svgClass = input<string>();

  size = input<number>();

  /**
   * Additional attributes to apply to the SVG element (e.g. aria-label, role).
   * Component-managed attributes (size, color, stroke, etc.) always take precedence.
   */
  svgAttributes = input<Record<string, string | number | undefined>>();

  private readonly renderer = inject(Renderer2);
  private readonly iconProviders = inject<ITablerIconProvider[]>(TABLER_ICONS);
  private readonly elementRef = inject(ElementRef<HTMLElement>);
  private readonly iconConfig = inject(TABLER_ICON_CONFIG, { optional: true });
  private readonly destroyRef = inject(DestroyRef);

  protected readonly config = signal({
    size: defaultAttributes.outline.width,
    color: defaultAttributes.outline.stroke,
    stroke: defaultAttributes.outline['stroke-width'],
    ...(this.iconConfig ?? {}),
  });

  private svgElement: SVGElement | null = null;

  /** Names of the attributes set on the SVG by the last render. */
  private appliedAttributes: string[] = [];

  private active?: { group: SVGGElement; binding: MotionBinding };
  private stop() {
    if (this.active) this.active.binding.release(this.active.group);
    this.active = undefined;
  }
  constructor() {
    this.destroyRef.onDestroy(() => {
      this.stop();
      this.svgElement = null;
    });

    effect(() => {
      const iconData = this.icon();
      const color = this.color();
      const stroke = this.stroke();
      const size = this.size();
      const className = this.svgClass();
      const extraAttributes = this.svgAttributes();

      const icon = this.resolveIcon(iconData);

      const value = this.motion();
      const animate = value === '' ? true : value;
      const enabled = !!animate && icon.type === 'outline' && typeof window !== 'undefined';
      if (!this.svgElement || this.shouldRecreateSvg(icon) || !!this.active !== enabled) {
        this.stop();
        this.renderNewSvg(icon, color, stroke, size, className, extraAttributes);
        if (enabled) {
          // Keep the public icon descriptor plain data, even after cloning.
          const name = icon.name;
          const binding = motionFor(async () => {
            const { loaders } = await import('../icons/motion/loaders');
            if (!Object.prototype.hasOwnProperty.call(loaders, name))
              return { attach: () => () => {} };
            return loaders[name as keyof typeof loaders]();
          });
          const svg = this.svgElement!;
          const group: SVGGElement = this.renderer.createElement('g', 'http://www.w3.org/2000/svg');
          while (svg.firstChild) this.renderer.appendChild(group, svg.firstChild);
          this.renderer.appendChild(svg, group);
          this.active = { group, binding };
        }
      } else {
        this.updateExistingSvg(icon, color, stroke, size, className, extraAttributes);
      }
      if (animate && this.active) this.active.binding.mount(this.active.group, animate);
    });
  }

  private resolveIcon(iconData: TablerIcon | string): TablerIcon {
    if (typeof iconData === 'string') {
      if (!iconData || iconData.trim() === '') {
        throw new Error('Icon name cannot be empty.');
      }
      // A kebab-case name (`arrow-left`) is looked up in PascalCase; a name
      // that is already an export name (`IconArrowLeft`) is looked up as it is.
      const foundIcon =
        this.getIconFromProviders(this.toPascalCase(iconData)) ??
        this.getIconFromProviders(iconData);
      if (foundIcon) {
        return foundIcon;
      } else {
        throw new Error(`The ${iconData} icon is not provided by any of the icon providers.`);
      }
    } else if (iconData != null && Array.isArray(iconData.nodes)) {
      return iconData;
    } else {
      throw new Error('Icon must be provided as a TablerIcon object or a string name.');
    }
  }

  private shouldRecreateSvg(icon: TablerIcon): boolean {
    if (!this.svgElement) return true;
    // If the icon name or type changed, SVG structure has to be recreated
    const currentIconName = this.svgElement.getAttribute('data-tabler-icon');
    const currentIconType = this.svgElement.getAttribute('data-tabler-type');
    return currentIconName !== icon.name || currentIconType !== icon.type;
  }

  private renderNewSvg(
    icon: TablerIcon,
    color?: string,
    stroke?: number,
    size?: number,
    className?: string,
    extraAttributes?: Record<string, string | number | undefined>,
  ): void {
    if (icon.type !== 'outline' && icon.type !== 'filled') {
      throw new Error(`Invalid icon type: ${icon.type}. Must be 'outline' or 'filled'.`);
    }

    const attributes = this.getSvgAttributes(icon, color, stroke, size, extraAttributes);
    const iconElement = this.createElement(['svg', attributes, icon.nodes]);
    this.appliedAttributes = this.definedKeys(attributes);

    // Use Renderer2 for attribute setting to ensure zoneless compatibility
    this.renderer.setAttribute(iconElement, 'data-tabler-icon', icon.name);
    this.renderer.setAttribute(iconElement, 'data-tabler-type', icon.type);

    this.applyClasses(iconElement, icon.name, className);

    // Remove only previous SVG, preserve ng-content
    if (this.svgElement) {
      this.renderer.removeChild(this.elementRef.nativeElement, this.svgElement);
    }

    this.svgElement = iconElement;
    this.renderer.appendChild(this.elementRef.nativeElement, iconElement);
  }

  private updateExistingSvg(
    icon: TablerIcon,
    color?: string,
    stroke?: number,
    size?: number,
    className?: string,
    extraAttributes?: Record<string, string | number | undefined>,
  ): void {
    if (!this.svgElement) return;

    const attributes = this.getSvgAttributes(icon, color, stroke, size, extraAttributes);

    Object.entries(attributes).forEach(([key, value]) => {
      if (value !== undefined && value !== null) {
        this.renderer.setAttribute(this.svgElement!, key, value.toString());
      }
    });

    // Attributes of the previous render that are gone now (a key dropped from
    // `svgAttributes`, a `color` that is no longer set) must not stay behind.
    const defined = this.definedKeys(attributes);
    this.appliedAttributes
      .filter((key) => !defined.includes(key))
      .forEach((key) => this.renderer.removeAttribute(this.svgElement!, key));
    this.appliedAttributes = defined;

    this.applyClasses(this.svgElement, icon.name, className);
  }

  private getSvgAttributes(
    icon: TablerIcon,
    color?: string,
    stroke?: number,
    size?: number,
    extraAttributes?: Record<string, string | number | undefined>,
  ): SvgAttributes {
    const typeAttributes =
      icon.type === 'outline'
        ? {
            stroke: color ?? this.config().color,
            'stroke-width': stroke ?? this.config().stroke,
          }
        : {
            fill: color ?? this.config().color,
          };

    // What `currentColor` resolves to, for the nodes that set it as their own
    // `fill` (the dots of outline icons, some filled icons).
    const resolvedColor = color ?? this.config().color;

    const componentAttributes: SvgAttributes = {
      ...defaultAttributes[icon.type],
      ...typeAttributes,
      ...(resolvedColor && resolvedColor !== 'currentColor' ? { color: resolvedColor } : {}),
      width: size ?? this.config().size,
      height: size ?? this.config().size,
    };

    return {
      ...(extraAttributes ?? {}),
      ...componentAttributes,
    };
  }

  private definedKeys(attributes: SvgAttributes): string[] {
    return Object.keys(attributes).filter(
      (key) => attributes[key] !== undefined && attributes[key] !== null,
    );
  }

  private applyClasses(element: SVGElement, iconName: string, className?: string): void {
    // Reset classes to base using Renderer2 for zoneless compatibility
    const baseClasses = `tabler-icon tabler-icon-${iconName}`;
    this.renderer.setAttribute(element, 'class', baseClasses);

    if (className) {
      const classes = className
        .trim()
        .split(/\s+/)
        .filter((cls) => cls.length > 0);
      if (classes.length > 0) {
        // Use Renderer2 for class manipulation to ensure zoneless compatibility
        classes.forEach((cls) => this.renderer.addClass(element, cls));
      }
    }
  }

  private createElement([tag, attributes, nodes]: readonly [
    string,
    SvgAttributes,
    TablerIconNode[]?,
  ]) {
    const element = this.renderer.createElement(tag, 'http://www.w3.org/2000/svg');

    Object.keys(attributes).forEach((key) => {
      const attrValue = attributes[key];
      if (attrValue !== undefined && attrValue !== null) {
        const value = typeof attrValue === 'string' ? attrValue : attrValue.toString();
        this.renderer.setAttribute(element, key, value);
      }
    });

    if (nodes && nodes.length > 0) {
      nodes.forEach((node: TablerIconNode) => {
        const childElement = this.createElement(node);
        this.renderer.appendChild(element, childElement);
      });
    }

    return element;
  }

  private getIconFromProviders(iconName: string): TablerIcon | null {
    for (const provider of this.iconProviders) {
      const icon = provider.getIcon(iconName);
      if (icon) return icon;
    }
    return null;
  }

  private toPascalCase(value: string): string {
    return value
      .split('-')
      .map((v) => v.charAt(0).toUpperCase() + v.slice(1).toLowerCase())
      .join('');
  }
}
