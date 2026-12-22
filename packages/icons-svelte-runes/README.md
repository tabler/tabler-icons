# Tabler Icons for Svelte 5

<p align="center">
  <a href="https://tabler.io/icons?ref=tabler-icons-readme">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/tabler/tabler-icons/main/.github/packages/og-package-svelte-runes-dark.png">
      <source media="(prefers-color-scheme: light)" srcset="https://raw.githubusercontent.com/tabler/tabler-icons/main/.github/packages/og-package-svelte-runes.png">
      <img src="https://raw.githubusercontent.com/tabler/tabler-icons/main/.github/packages/og-package-svelte-runes.png" alt="Tabler Icons" width="838">
    </picture>
  </a>
</p>

<p align="center">
  All <!--icons-count-->7027<!--/icons-count--> Tabler Icons as Svelte 5 components, built with runes.
</p>

<p align="center">
  <a href="https://tabler.io/icons"><strong>Browse all icons at tabler.io &rarr;</strong></a>
</p>

<p align="center">
  <a href="https://www.npmjs.com/package/@tabler/icons-svelte-runes"><img src="https://img.shields.io/npm/v/@tabler/icons-svelte-runes" alt="Latest release"></a>
  <a href="https://github.com/tabler/tabler-icons/blob/main/LICENSE"><img src="https://img.shields.io/npm/l/@tabler/icons-svelte-runes.svg" alt="License"></a>
</p>

## Sponsors

If you want to support our project and help us grow it, you can [become a sponsor on GitHub](https://github.com/sponsors/codecalm) or [donate on PayPal](https://paypal.me/codecalm).

<a href="https://github.com/sponsors/codecalm">
  <img src="https://cdn.jsdelivr.net/gh/tabler/sponsors@latest/sponsors.svg" alt="Tabler sponsors">
</a>

## Installation

```sh
npm install @tabler/icons-svelte-runes
```

```sh
yarn add @tabler/icons-svelte-runes
```

```sh
pnpm add @tabler/icons-svelte-runes
```

You can also [download the latest release from GitHub](https://github.com/tabler/tabler-icons/releases).

## Requirements

This package is built for **Svelte 5** and uses the runes reactivity system (`$props()`, `$derived`). For Svelte 3 and 4 projects, use [`@tabler/icons-svelte`](https://www.npmjs.com/package/@tabler/icons-svelte) instead.

## Usage

The package is built with ES modules, so unused icons are tree-shaken from your bundle. Each icon is exported as a component.

```svelte
<script lang="ts">
  import { IconHeart } from '@tabler/icons-svelte-runes';
</script>

<IconHeart />
```

Component names are the icon name in PascalCase with the `Icon` prefix, so `heart` is `IconHeart`. Filled icons end with `Filled`, for example `IconHeartFilled`. Renamed icons keep their old names as aliases. You can look up icon names on [tabler.io/icons](https://tabler.io/icons).

Pass props to adjust the icon:

```svelte
<IconHeart color="red" size={48} stroke={1.5} />
```

### Props

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `size` | _number \| string_ | 24 | Width and height of the icon |
| `color` | _string_ | currentColor | Stroke color for outline icons, fill color for filled icons |
| `stroke` | _number \| string_ | 2 | Stroke width, outline icons only |
| `class` | _string_ | – | Extra classes added to `tabler-icon tabler-icon-{{name}}` |

Any other attribute is forwarded to the rendered `<svg>` element.

## Importing individual icons

Importing from the package root keeps your bundle small, because unused icons are removed. The bundler still has to compile every icon component before it can drop the unused ones, though, and with thousands of icons that slows down builds. To avoid that, import each icon from its own file:

```svelte
<script lang="ts">
  import IconHeart from '@tabler/icons-svelte-runes/icons/heart';
  import IconHeartFilled from '@tabler/icons-svelte-runes/icons/heart-filled';
</script>

<IconHeart />
<IconHeartFilled />
```

The path is the icon name in kebab-case, as listed on [tabler.io/icons](https://tabler.io/icons); filled icons end with `-filled`. Old icon names kept for backwards compatibility (aliases) resolve to the renamed icon, from the package root and from `icons/*` alike.

With Vite 8 you can keep importing from the package root and let Rolldown skip compiling unused icons with [lazy barrel optimization](https://rolldown.rs/in-depth/lazy-barrel-optimization):

```js
// vite.config.js
import { defineConfig } from 'vite';

export default defineConfig({
  build: {
    rolldownOptions: {
      experimental: { lazyBarrel: true },
    },
  },
});
```

## Accessibility

Icons render without ARIA attributes. Hide an icon that sits next to a text label, and label the button when the icon is its only content:

```svelte
<button type="button">
  <IconDownload aria-hidden="true" /> Download
</button>

<button type="button" aria-label="Download">
  <IconDownload aria-hidden="true" />
</button>
```

For an icon that carries meaning on its own, pass `role="img"` and `aria-label`.

## TypeScript

The package includes TypeScript definitions. Icons are typed as Svelte 5 `Component<IconProps>`:

```ts
import type { Icon } from '@tabler/icons-svelte-runes';
import { IconHeart } from '@tabler/icons-svelte-runes';

const MyIcon: Icon = IconHeart;
```

When passing icons as props, use the `Component` type from Svelte:

```svelte
<script lang="ts">
  import type { Component } from 'svelte';

  interface Props {
    icon: Component<any>;
    label: string;
  }

  let { icon: Icon, label }: Props = $props();
</script>

<button>
  <Icon size={20} />
  {label}
</button>
```

## Examples

### Dynamic icons

```svelte
<script lang="ts">
  import { IconHeart, IconStar, IconCircle } from '@tabler/icons-svelte-runes';

  const icons = {
    heart: IconHeart,
    star: IconStar,
    circle: IconCircle,
  };

  let selected = $state('heart');
  let DynamicIcon = $derived(icons[selected]);
</script>

<DynamicIcon size={32} />

<button onclick={() => (selected = 'heart')}>Heart</button>
<button onclick={() => (selected = 'star')}>Star</button>
<button onclick={() => (selected = 'circle')}>Circle</button>
```

### Reactive size

```svelte
<script lang="ts">
  import { IconHeart } from '@tabler/icons-svelte-runes';

  let isLarge = $state(false);
  let iconSize = $derived(isLarge ? 48 : 24);
</script>

<IconHeart size={iconSize} />
<button onclick={() => (isLarge = !isLarge)}>Toggle size</button>
```

## Migrating from `@tabler/icons-svelte`

The API is identical, so only the package name changes:

```diff
- import { IconHeart } from '@tabler/icons-svelte';
+ import { IconHeart } from '@tabler/icons-svelte-runes';
```

Internally this package uses `$props()` instead of `export let` and `$derived` for computed values.

## Contributing

Bug reports and icon requests are welcome in the [issue tracker](https://github.com/tabler/tabler-icons/issues). Caught a mistake in this page? [Edit it on GitHub](https://github.com/tabler/tabler-icons/blob/main/packages/icons-svelte-runes/README.md).

## License

Tabler Icons is licensed under the [MIT License](https://github.com/tabler/tabler-icons/blob/main/LICENSE).
