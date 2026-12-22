# Tabler Icons for Angular

<p align="center">
  <a href="https://tabler.io/icons?ref=tabler-icons-readme">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/tabler/tabler-icons/main/.github/packages/og-package-angular-dark.png">
      <source media="(prefers-color-scheme: light)" srcset="https://raw.githubusercontent.com/tabler/tabler-icons/main/.github/packages/og-package-angular.png">
      <img src="https://raw.githubusercontent.com/tabler/tabler-icons/main/.github/packages/og-package-angular.png" alt="Tabler Icons" width="838">
    </picture>
  </a>
</p>

<p align="center">
  All <!--icons-count-->7027<!--/icons-count--> Tabler Icons for Angular, rendered with one <code>&lt;tabler-icon&gt;</code> component.
</p>

<p align="center">
  <a href="https://tabler.io/icons"><strong>Browse all icons at tabler.io &rarr;</strong></a>
</p>

<p align="center">
  <a href="https://www.npmjs.com/package/@tabler/icons-angular"><img src="https://img.shields.io/npm/v/@tabler/icons-angular" alt="Latest release"></a>
  <a href="https://github.com/tabler/tabler-icons/blob/main/LICENSE"><img src="https://img.shields.io/npm/l/@tabler/icons-angular.svg" alt="License"></a>
</p>

## Sponsors

If you want to support our project and help us grow it, you can [become a sponsor on GitHub](https://github.com/sponsors/codecalm) or [donate on PayPal](https://paypal.me/codecalm).

<a href="https://github.com/sponsors/codecalm">
  <img src="https://cdn.jsdelivr.net/gh/tabler/sponsors@latest/sponsors.svg" alt="Tabler sponsors">
</a>

## Requirements

This package needs Angular 21 or later (`@angular/core` and `@angular/common` `>=21.0.0`).

## Installation

```sh
npm install @tabler/icons-angular
```

```sh
yarn add @tabler/icons-angular
```

```sh
pnpm add @tabler/icons-angular
```

You can also [download the latest release from GitHub](https://github.com/tabler/tabler-icons/releases).

## Usage

The package is built with ES modules, so only the icons you import end up in your bundle.

There are two ways to render an icon. Register icons with `provideTablerIcons()` and refer to them by name in templates, or pass a `TablerIcon` object straight to the component.

Every icon is a named export of `@tabler/icons-angular` that starts with `Icon`, for example `IconHome`. Filled icons end with `Filled`, for example `IconHeartFilled`. Old icon names are exported the same way.

### Registering icons by name

#### Standalone applications

This is the recommended setup. Register the icons in `main.ts`:

```ts
import { provideTablerIcons, IconBrandAngular, IconHome } from '@tabler/icons-angular';

bootstrapApplication(AppComponent, {
  providers: [
    provideTablerIcons({ IconBrandAngular, IconHome })
  ]
});
```

Add more icons by passing more `Icon*` imports to `provideTablerIcons()`.

You can also register icons for a single route:

```ts
import { IconBrandAngular, provideTablerIcons } from '@tabler/icons-angular';

export const routes: Routes = [
  {
    path: 'demo',
    component: DemoComponent,
    providers: [provideTablerIcons({ IconBrandAngular })]
  }
];
```

Then add `TablerIconComponent` to the `imports` array of every component that renders icons, including the root component:

```ts
import { TablerIconComponent } from '@tabler/icons-angular';

@Component({
  imports: [TablerIconComponent],
  // ...
})
export class DemoComponent {}
```

#### NgModule applications

Angular 21 still supports `NgModule`. Add `TablerIconComponent` to the module's `imports`, and pass `provideTablerIcons()` and `provideTablerIconConfig()` to its `providers`, as you would with `bootstrapApplication`.

```ts
import { TablerIconComponent, provideTablerIcons, IconBrandAngular, IconHome } from '@tabler/icons-angular';

@NgModule({
  imports: [TablerIconComponent],
  providers: [provideTablerIcons({ IconBrandAngular, IconHome })],
  // ...
})
export class AppModule {}
```

#### Using an icon in a template

Refer to a registered icon by its name, with or without the `icon-` prefix:

```html
<tabler-icon icon="brand-angular" />
<tabler-icon icon="icon-brand-angular" />
```

### Passing an icon object

Without a provider, import the icon and keep it in a component property:

```ts
import { TablerIconComponent, IconBrandAngular } from '@tabler/icons-angular';

@Component({
  imports: [TablerIconComponent],
  // ...
})
export class AppComponent {
  iconBrandAngular = IconBrandAngular;
}
```

Then bind the property to the `icon` input:

```html
<tabler-icon [icon]="iconBrandAngular" />
```

If you use `NgModule`, add `TablerIconComponent` to the module's `imports` instead. You do not need `provideTablerIcons()` when you only bind `[icon]` to imported `TablerIcon` objects.

### Importing individual icons

Every icon is also available from its own path, so a single icon can be loaded without the rest of the package:

```ts
import IconBrandAngular from '@tabler/icons-angular/icons/IconBrandAngular';
```

The path is the symbol name, and the default export is the same `TablerIcon` object as the named export from `@tabler/icons-angular`, so it works with both `provideTablerIcons()` and the `[icon]` input.

To load icons by name at runtime, use the lazy loaders from `@tabler/icons-angular/dynamic-imports`; the names are listed in `@tabler/icons-angular/icons-list`:

```ts
import dynamicImports from '@tabler/icons-angular/dynamic-imports';

const { default: icon } = await dynamicImports['brand-angular']();
```

## Props

The component uses Angular `input()` APIs (signal inputs) and supports both outline and filled icon types.

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `icon` | _TablerIcon \| string_ | required | A `TablerIcon` object, or the name of an icon registered with `provideTablerIcons()` |
| `size` | _number_ | 24 | Width and height of the icon in pixels |
| `color` | _string_ | currentColor | Stroke color for outline icons, fill color for filled icons |
| `stroke` | _number_ | 2 | Stroke width, outline icons only |
| `svgClass` | _string_ | – | Extra classes added to `tabler-icon tabler-icon-{name}` |
| `svgAttributes` | _Record<string, string \| number \| undefined>_ | – | Extra attributes for the `<svg>` element, such as `aria-label` or `role` |

`svgAttributes` cannot override the attributes the component sets from `size`, `color` and `stroke`.

```html
<tabler-icon icon="brand-angular" [size]="48" color="blue" [stroke]="1.75" svgClass="my-icon" />
<!-- When using a TablerIcon object, bind a component property (e.g. alarmIcon = IconAlarm in the class): -->
<tabler-icon [icon]="alarmIcon" [svgAttributes]="{ 'aria-label': 'Alarm', 'role': 'img' }" />
```

## Accessibility

Icons render without ARIA attributes. Hide an icon that sits next to a text label, and label the button when the icon is its only content:

```html
<button type="button">
  <tabler-icon icon="download" aria-hidden="true" /> Download
</button>

<button type="button" aria-label="Download">
  <tabler-icon icon="download" aria-hidden="true" />
</button>
```

For an icon that carries meaning on its own, pass `role` and `aria-label` through `svgAttributes`, as in the example above.

## Global configuration

To change default property values globally, use `provideTablerIconConfig()` in your providers. You can set any combination of `size`, `color`, and `stroke`.

```ts
import { provideTablerIconConfig, provideTablerIcons, IconHome } from '@tabler/icons-angular';

bootstrapApplication(AppComponent, {
  providers: [
    provideTablerIcons({ IconHome }),
    provideTablerIconConfig({
      size: 40,
      stroke: 1,
      color: 'blue'
    })
  ]
});
```

Or only some defaults:

```ts
provideTablerIconConfig({ size: 40 })
```

## Contributing

Bug reports and icon requests are welcome in the [issue tracker](https://github.com/tabler/tabler-icons/issues). Caught a mistake in this page? [Edit it on GitHub](https://github.com/tabler/tabler-icons/blob/main/packages/icons-angular/README.md).

## License

Tabler Icons is licensed under the [MIT License](https://github.com/tabler/tabler-icons/blob/main/LICENSE).
