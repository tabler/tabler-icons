# Tabler Icons for React Native

<p align="center">
  <a href="https://tabler.io/icons?ref=tabler-icons-readme">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/tabler/tabler-icons/main/.github/packages/og-package-react-native-dark.png">
      <source media="(prefers-color-scheme: light)" srcset="https://raw.githubusercontent.com/tabler/tabler-icons/main/.github/packages/og-package-react-native.png">
      <img src="https://raw.githubusercontent.com/tabler/tabler-icons/main/.github/packages/og-package-react-native.png" alt="Tabler Icons" width="838">
    </picture>
  </a>
</p>

<p align="center">
  All <!--icons-count-->7027<!--/icons-count--> Tabler Icons as React Native components.
</p>

<p align="center">
  <a href="https://tabler.io/icons"><strong>Browse all icons at tabler.io &rarr;</strong></a>
</p>

<p align="center">
  <a href="https://www.npmjs.com/package/@tabler/icons-react-native"><img src="https://img.shields.io/npm/v/@tabler/icons-react-native" alt="Latest release"></a>
  <a href="https://github.com/tabler/tabler-icons/blob/main/LICENSE"><img src="https://img.shields.io/npm/l/@tabler/icons-react-native.svg" alt="License"></a>
</p>

## Sponsors

If you want to support our project and help us grow it, you can [become a sponsor on GitHub](https://github.com/sponsors/codecalm) or [donate on PayPal](https://paypal.me/codecalm).

<a href="https://github.com/sponsors/codecalm">
  <img src="https://cdn.jsdelivr.net/gh/tabler/sponsors@latest/sponsors.svg" alt="Tabler sponsors">
</a>

## Installation

```sh
npm install @tabler/icons-react-native
```

```sh
yarn add @tabler/icons-react-native
```

```sh
pnpm add @tabler/icons-react-native
```

The package requires [`react-native-svg`](https://github.com/software-mansion/react-native-svg) 13 or newer as a peer dependency.

You can also [download the latest release from GitHub](https://github.com/tabler/tabler-icons/releases).

## Usage

The package is built with ES modules, so unused icons are tree-shaken from your bundle. Each icon is exported as a component that renders with `react-native-svg`.

```jsx
import { IconArrowLeft } from '@tabler/icons-react-native';

const App = () => {
  return <IconArrowLeft />;
};

export default App;
```

Component names are the icon name in PascalCase with the `Icon` prefix, so `arrow-left` is `IconArrowLeft`. Filled icons end with `Filled`, for example `IconHeartFilled`. Renamed icons keep their old names as aliases. You can look up icon names on [tabler.io/icons](https://tabler.io/icons).

Pass props to adjust the icon:

```jsx
<IconArrowLeft color="red" size={48} strokeWidth={1.5} />
```

### Importing individual icons

Metro does not remove unused exports by default, so importing from the package root adds every icon to your bundle. To include only the icons you use, import each one from its own path:

```jsx
import IconArrowLeft from '@tabler/icons-react-native/IconArrowLeft';
import IconHeartFilled from '@tabler/icons-react-native/IconHeartFilled';
```

The path is the component name. This relies on the package `exports` map, which Metro resolves by default since React Native 0.79 (in earlier versions, enable `resolver.unstable_enablePackageExports`).

### Props

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `size` | _number \| string_ | 24 | Width and height of the icon |
| `color` | _string_ | currentColor | Stroke color for outline icons, fill color for filled icons |
| `strokeWidth` | _number \| string_ | 2 | Stroke width, outline icons only |
| `title` | _string_ | – | Accessibility label read by screen readers (sets `accessible`, `accessibilityRole="image"` and `accessibilityLabel` on the `Svg`) |

Any other prop is forwarded to the underlying `Svg` component. Components forward refs and ship with TypeScript declarations.

## Contributing

Bug reports and icon requests are welcome in the [issue tracker](https://github.com/tabler/tabler-icons/issues). Caught a mistake in this page? [Edit it on GitHub](https://github.com/tabler/tabler-icons/blob/main/packages/icons-react-native/README.md).

## License

Tabler Icons is licensed under the [MIT License](https://github.com/tabler/tabler-icons/blob/main/LICENSE).
