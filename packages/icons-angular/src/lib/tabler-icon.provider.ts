import { EnvironmentProviders, InjectionToken, makeEnvironmentProviders } from '@angular/core';
import { TablerIcon, TablerIcons } from '../types';

export interface ITablerIconProvider {
  getIcon(name: string): TablerIcon | null;
}

export class TablerIconProvider implements ITablerIconProvider {
  constructor(private readonly icons: TablerIcons) {}

  getIcon(name: string): TablerIcon | null {
    // The prefixed name goes first: `Icons` is the `icons` icon (`IconIcons`),
    // not a name that already carries the prefix.
    const prefixed = `Icon${name}`;
    if (this.iconExists(prefixed)) return this.icons[prefixed];
    return this.iconExists(name) ? this.icons[name] : null;
  }

  private iconExists(name: string): boolean {
    return Object.prototype.hasOwnProperty.call(this.icons, name);
  }
}

export const TABLER_ICONS = new InjectionToken<ITablerIconProvider[]>('TablerIcons', {
  factory: () => [],
});

/**
 * Provides a set of Tabler icons to the application.
 *
 * @example
 * ```ts
 * bootstrapApplication(AppComponent, {
 *   providers: [
 *     provideTablerIcons({ IconHome, IconUser })
 *   ]
 * });
 * ```
 */
export function provideTablerIcons(icons: TablerIcons): EnvironmentProviders {
  return makeEnvironmentProviders([
    {
      provide: TABLER_ICONS,
      multi: true,
      useValue: new TablerIconProvider(icons),
    },
  ]);
}
