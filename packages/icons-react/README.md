# Tabler Icons for React

<p align="center">
  <a href="https://tabler.io/icons?ref=tabler-icons-readme">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/tabler/tabler-icons/main/.github/packages/og-package-react-dark.png">
      <source media="(prefers-color-scheme: light)" srcset="https://raw.githubusercontent.com/tabler/tabler-icons/main/.github/packages/og-package-react.png">
      <img src="https://raw.githubusercontent.com/tabler/tabler-icons/main/.github/packages/og-package-react.png" alt="Tabler Icons" width="838">
    </picture>
  </a>
</p>

<p align="center">
  All <!--icons-count-->7114<!--/icons-count--> Tabler Icons as React components.
</p>

<p align="center">
  <a href="https://tabler.io/icons">Browse icons</a> ·
  <a href="https://tabler.io/docs/icons">Documentation</a> ·
  <a href="https://www.npmjs.com/package/@tabler/icons-react">npm</a> ·
  <a href="https://github.com/tabler/tabler-icons/releases">Releases</a>
</p>

## Sponsors

If you want to support our project and help us grow it, you can [become a sponsor on GitHub](https://github.com/sponsors/codecalm) or [donate on PayPal](https://paypal.me/codecalm).

<a href="https://github.com/sponsors/codecalm">
  <img src="https://raw.githubusercontent.com/tabler/sponsors/main/sponsors.svg" alt="Tabler sponsors">
</a>

## Installation

```sh
npm install @tabler/icons-react
```

```sh
yarn add @tabler/icons-react
```

```sh
pnpm add @tabler/icons-react
```

The package requires React 16 or later as a peer dependency.

## Usage

The package is built with ES modules, so unused icons are tree-shaken from your bundle. Each icon is exported as a component.

```jsx
import { IconArrowLeft } from '@tabler/icons-react';

const App = () => {
  return <IconArrowLeft />;
};

export default App;
```

Component names are the icon name in PascalCase with the `Icon` prefix, so `arrow-left` is `IconArrowLeft`. Filled icons end with `Filled`, for example `IconHeartFilled`. Renamed icons keep their old names as aliases. You can look up icon names on [tabler.io/icons](https://tabler.io/icons).

Pass props to adjust the icon:

```jsx
<IconArrowLeft color="red" size={48} stroke={1.5} />
```

### Props

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `size` | _number \| string_ | 24 | Width and height of the icon |
| `color` | _string_ | currentColor | Stroke color for outline icons, fill color for filled icons |
| `stroke` | _number \| string_ | 2 | Stroke width, outline icons only |
| `title` | _string_ | – | Adds a `<title>` element for accessibility |
| `className` | _string_ | – | Extra classes added to `tabler-icon tabler-icon-{{name}}` |

Any other attribute is forwarded to the rendered `<svg>` element. Components forward refs to the `<svg>` element and ship with TypeScript declarations.

### Importing individual icons

Every icon is also available from its own path, so you can load one icon without the rest of the package:

```jsx
import IconArrowLeft from '@tabler/icons-react/icons/IconArrowLeft';
```

The path is the component name.

To load icons by name at runtime, use the lazy loaders from `@tabler/icons-react/dynamic-imports`. The names are listed in `@tabler/icons-react/icons-list`, an array of icon names in kebab-case where filled icons end with `-filled`:

```js
import dynamicImports from '@tabler/icons-react/dynamic-imports';
import iconsList from '@tabler/icons-react/icons-list';

const { default: IconArrowLeft } = await dynamicImports['arrow-left']();
```

Avoid `import('@tabler/icons-react')` with a name that is only known at runtime. The bundler cannot tell which icon you need, so the browser downloads all of them.

The loader map has an entry for every icon, which adds about 300 kB (gzipped) to a Vite production build. If you only need a known set of icons, write a smaller map yourself:

```js
const icons = {
  home: () => import('@tabler/icons-react/icons/IconHome'),
  user: () => import('@tabler/icons-react/icons/IconUser'),
};
```

### Accessibility

Icons render without ARIA attributes. Hide an icon that sits next to a text label, and label the button when the icon is its only content:

```jsx
<button type="button">
  <IconDownload aria-hidden="true" /> Download
</button>

<button type="button" aria-label="Download">
  <IconDownload aria-hidden="true" />
</button>
```

For an icon that carries meaning on its own, pass `title`, or `role="img"` with `aria-label`.

## Contributing

Bug reports and icon requests are welcome in the [issue tracker](https://github.com/tabler/tabler-icons/issues). Caught a mistake in this page? [Edit it on GitHub](https://github.com/tabler/tabler-icons/blob/main/packages/icons-react/README.md).

## License

Tabler Icons is licensed under the [MIT License](https://github.com/tabler/tabler-icons/blob/main/LICENSE).
