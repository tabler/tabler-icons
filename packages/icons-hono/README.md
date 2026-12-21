# Tabler Icons for Hono

<p align="center">
  <a href="https://tabler.io/icons?ref=tabler-icons-readme"><img src="https://raw.githubusercontent.com/tabler/tabler-icons/main/.github/packages/og-package-hono.png" alt="Tabler Icons" width="838"></a>
</p>

<p align="center">
  Implementation of the Tabler Icons library for <a href="https://hono.dev">Hono</a> JSX, on the server and in the browser.
</p>

<p align="center">
  <a href="https://tabler.io/icons"><strong>Browse all icons at tabler.io &rarr;</strong></a>
</p>

<p align="center">
  <a href="https://www.npmjs.com/package/@tabler/icons-hono"><img src="https://img.shields.io/npm/v/@tabler/icons-hono" alt="Latest release"></a>
  <a href="https://github.com/tabler/tabler-icons/blob/main/LICENSE"><img src="https://img.shields.io/npm/l/@tabler/icons-hono.svg" alt="License"></a>
</p>

## Sponsors

**If you want to support our project and help us grow it, you can [become a sponsor on GitHub](https://github.com/sponsors/codecalm) or [donate on PayPal](https://paypal.me/codecalm).**

<a href="https://github.com/sponsors/codecalm">
  <img src="https://cdn.jsdelivr.net/gh/tabler/sponsors@latest/sponsors.svg" alt="Tabler sponsors">
</a>

## Installation

```sh
npm install @tabler/icons-hono
```

```sh
yarn add @tabler/icons-hono
```

```sh
pnpm add @tabler/icons-hono
```

You can also [download the latest release from GitHub](https://github.com/tabler/tabler-icons/releases).

## Usage

Each icon is exported as a [Hono JSX](https://hono.dev/docs/guides/jsx) component. The package requires Hono 4 or 5 and is built with ES modules, so unused icons are tree-shaken from your bundle.

### Server rendering

Set `jsxImportSource` to `hono/jsx` in your `tsconfig.json`, as for any Hono JSX code, and use the icons in the markup your routes return:

```tsx
import { Hono } from 'hono';
import { IconArrowDown } from '@tabler/icons-hono';

const app = new Hono();

app.get('/', (c) =>
  c.html(
    <button type="button">
      <IconArrowDown /> Download
    </button>,
  ),
);

export default app;
```

The icon is rendered to an inline `<svg>` in the HTML response; no JavaScript is sent to the browser.

### Client rendering

The same components work with [`hono/jsx/dom`](https://hono.dev/docs/guides/jsx-dom), Hono's client-side renderer:

```tsx
/** @jsxImportSource hono/jsx/dom */
import { render, useState } from 'hono/jsx/dom';
import { IconHeart, IconHeartFilled } from '@tabler/icons-hono';

const Like = () => {
  const [liked, setLiked] = useState(false);

  return (
    <button type="button" onClick={() => setLiked(!liked)}>
      {liked ? <IconHeartFilled color="red" /> : <IconHeart />}
    </button>
  );
};

render(<Like />, document.getElementById('root')!);
```

### Props

Pass props to adjust the icon:

```tsx
<IconArrowDown color="red" size={48} stroke={1.5} />
```

| Name     | Type     | Default      | Description                                                                                                                                                                       |
| -------- | -------- | ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `size`   | _number  | string_      | 24                                                                                                                                                                                | Width and height of the icon     |
| `color`  | _string_ | currentColor | Stroke color for outline icons, fill color for filled icons                                                                                                                       |
| `stroke` | _number  | string_      | 2                                                                                                                                                                                 | Stroke width, outline icons only |
| `title`  | _string_ | –            | Adds a `<title>` element for accessibility                                                                                                                                        |
| `class`  | _string_ | –            | Extra classes added to `tabler-icon tabler-icon-{{name}}`, `className` is accepted as well. Classes made with `css` from [`hono/css`](https://hono.dev/docs/helpers/css) work too |

Any other attribute is forwarded to the rendered `<svg>` element. SVG attributes can be written the way they appear in markup, for example `stroke-linejoin`. The package ships with TypeScript declarations.

### Importing a single icon

Every icon is also available on its own, and by name through lazy loaders:

```tsx
import IconArrowDown from '@tabler/icons-hono/icons/IconArrowDown';
import dynamicImports from '@tabler/icons-hono/dynamic-imports';
import iconsList from '@tabler/icons-hono/icons-list';
```

## Animation

Mark the icons in your server-rendered JSX.

```tsx
import { IconBell, IconHeart } from '@tabler/icons-hono';

const Example = () => (
  <div>
    <IconBell motion />
    <IconHeart motion={{ trigger: 'click', preset: 'pulse' }} />
  </div>
);
```

Call this once in your browser entry point on pages that use animations.
Pages without that entry display ordinary SVG.

```ts
import { initMotion } from '@tabler/icons-hono/motion';
initMotion();
```

Set `motion` to true or `hover` for mouse entry and focus, `click` for
click or tap, or `loop` to repeat. The options object accepts `trigger`,
a positive `speed` multiplier, `delay` in milliseconds and an optional `preset`
such as `spin`, `draw` or `pulse`. Omit the preset to use the icon's own motion.

`initMotion()` watches for new icons, including after client-side navigation.
Pass a container to limit its scope. The returned function disconnects the
observer, removes listeners and restores the original SVGs.

Icons without a motion definition remain static. With reduced motion enabled,
hover and loops stay off and clicks use a brief opacity change.

## Contributing

Bug reports and icon requests are welcome in the [issue tracker](https://github.com/tabler/tabler-icons/issues). Caught a mistake in this page? [Edit it on GitHub](https://github.com/tabler/tabler-icons/blob/main/packages/icons-hono/README.md).

## License

Tabler Icons is licensed under the [MIT License](https://github.com/tabler/tabler-icons/blob/main/LICENSE).
