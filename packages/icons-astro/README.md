# Tabler Icons for Astro

<p align="center">
  <a href="https://tabler.io/icons?ref=tabler-icons-readme">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/tabler/tabler-icons/main/.github/packages/og-package-astro-dark.png">
      <source media="(prefers-color-scheme: light)" srcset="https://raw.githubusercontent.com/tabler/tabler-icons/main/.github/packages/og-package-astro.png">
      <img src="https://raw.githubusercontent.com/tabler/tabler-icons/main/.github/packages/og-package-astro.png" alt="Tabler Icons" width="838">
    </picture>
  </a>
</p>

<p align="center">
  All <!--icons-count-->7027<!--/icons-count--> Tabler Icons as Astro components.
</p>

<p align="center">
  <a href="https://tabler.io/icons"><strong>Browse all icons at tabler.io &rarr;</strong></a>
</p>

<p align="center">
  <a href="https://www.npmjs.com/package/@tabler/icons-astro"><img src="https://img.shields.io/npm/v/@tabler/icons-astro" alt="Latest release"></a>
  <a href="https://github.com/tabler/tabler-icons/blob/main/LICENSE"><img src="https://img.shields.io/npm/l/@tabler/icons-astro.svg" alt="License"></a>
</p>

## Sponsors

If you want to support our project and help us grow it, you can [become a sponsor on GitHub](https://github.com/sponsors/codecalm) or [donate on PayPal](https://paypal.me/codecalm).

<a href="https://github.com/sponsors/codecalm">
  <img src="https://cdn.jsdelivr.net/gh/tabler/sponsors@latest/sponsors.svg" alt="Tabler sponsors">
</a>

## Installation

```sh
npm install @tabler/icons-astro
```

```sh
yarn add @tabler/icons-astro
```

```sh
pnpm add @tabler/icons-astro
```

The package requires Astro 4 or later as a peer dependency.

You can also [download the latest release from GitHub](https://github.com/tabler/tabler-icons/releases).

## Usage

The package is built with ES modules, so unused icons are tree-shaken from your bundle. Each icon is exported as an Astro component.

```astro
---
import { IconArrowRight } from '@tabler/icons-astro';
---

<IconArrowRight />
```

Component names are the icon name in PascalCase with the `Icon` prefix, so `arrow-right` is `IconArrowRight`. Filled icons end with `Filled`, for example `IconHeartFilled`. Renamed icons keep their old names as aliases. You can look up icon names on [tabler.io/icons](https://tabler.io/icons).

Pass props to adjust the icon:

```astro
<IconArrowRight color="red" size={48} stroke={1.5} />
```

### Props

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `size` | _number \| string_ | 24 | Width and height of the icon |
| `color` | _string_ | currentColor | Stroke color for outline icons, fill color for filled icons |
| `stroke` | _number \| string_ | 2 | Stroke width, outline icons only. `strokeWidth` is accepted as an alias |
| `title` | _string_ | – | Adds a `<title>` element for accessibility |
| `class` | _string_ | – | Extra classes added to `tabler-icon tabler-icon-{{name}}` |

Any other attribute is forwarded to the rendered `<svg>` element. The package ships with TypeScript declarations.

### Importing individual icons

Every icon is also available from its own path, so you can load one icon without the rest of the package:

```astro
---
import IconArrowRight from '@tabler/icons-astro/icons/arrow-right';
---

<IconArrowRight />
```

The path is the icon name in kebab-case. Filled icons end with `-filled`.

To load icons by name at runtime, use the lazy loaders from `@tabler/icons-astro/dynamic-imports`. The names are listed in `@tabler/icons-astro/icons-list`, an array of icon names in kebab-case where filled icons end with `-filled`:

```js
import dynamicImports from '@tabler/icons-astro/dynamic-imports';
import iconsList from '@tabler/icons-astro/icons-list';

const { default: IconArrowRight } = await dynamicImports['arrow-right']();
```

### Accessibility

Icons render without ARIA attributes. Hide an icon that sits next to a text label, and label the button when the icon is its only content:

```astro
<button type="button">
  <IconDownload aria-hidden="true" /> Download
</button>

<button type="button" aria-label="Download">
  <IconDownload aria-hidden="true" />
</button>
```

For an icon that carries meaning on its own, pass `title`, or `role="img"` with `aria-label`.

## Contributing

Bug reports and icon requests are welcome in the [issue tracker](https://github.com/tabler/tabler-icons/issues). Caught a mistake in this page? [Edit it on GitHub](https://github.com/tabler/tabler-icons/blob/main/packages/icons-astro/README.md).

## License

Tabler Icons is licensed under the [MIT License](https://github.com/tabler/tabler-icons/blob/main/LICENSE).
