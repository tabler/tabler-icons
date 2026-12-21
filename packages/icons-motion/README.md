# @tabler/icons-motion

Internal workspace package. Use the `motion` prop on icons from
`@tabler/icons-react` and `@tabler/icons-vue` in applications. The examples
below exercise the standalone development build.

Animated outline SVGs with the Web Animations API. ESM with TypeScript declarations.
Import each icon by name. Only the optional React and Vue entry points need their
respective framework. The core has no runtime dependencies.

## JavaScript

```js
import { createIcon, bindMotion, playMotion, stopMotion } from '@tabler/icons-motion'
import refresh from '@tabler/icons-motion/icons/refresh'

const button = document.querySelector('button')
const svg = createIcon(refresh, { size: 24, interactive: false })
button.prepend(svg)
const dispose = bindMotion(svg, refresh, { speed: 1 }, button)
```

With a labeled button, binding to the button covers its entire hit area and
responds to keyboard focus. Call `dispose()` on teardown. For a standalone
SVG, `createIcon(refresh)` binds events directly to the icon by default.

Use `await playMotion(svg, refresh, { speed: 0.8, delay: 50 })` for manual
playback. Replaying cancels previous motion on this SVG. `stopMotion(svg)`
restores the resting state. The promise settles after completion or cancellation.

## React

```tsx
import { IconBell, IconHeart, IconRefresh } from '@tabler/icons-motion/react'

export function Actions() {
  return (
    <>
      <IconBell animate="hover" size={24} />
      <IconHeart animate="click" preset="pulse" />
      <IconRefresh animate="loop" speed={0.8} />
    </>
  )
}
```

## Vue

```vue
<script setup>
import { IconBell, IconHeart, IconRefresh } from '@tabler/icons-motion/vue'
</script>

<template>
  <IconBell animate="hover" :size="24" />
  <IconHeart animate="click" preset="pulse" />
  <IconRefresh animate="loop" :speed="0.8" />
</template>
```

## Component playback

The same options work with the generic `IconMotion` component and an explicit
`icon` prop imported from `@tabler/icons-motion/icons/bell` or another icon path.
Named exports use PascalCase, for example `circle-check` becomes `IconCircleCheck`.
Use a bundler with tree shaking for named imports.

| animate | Trigger |
| --- | --- |
| omitted | Mouse entry, focus and click (including tap) |
| hover | Mouse entry and focus |
| click | Click or tap only |
| loop | Start on mount and repeat the entire sequence, including delays |

Set `interactive` to false to disable all automatic playback, including loops.
Loops stop on unmount and while the OS requests reduced motion. Prefer loops for
short-lived activity indicators. The component listens on the SVG itself.

Omit `preset` to use the icon's original choreography. Set it to one of
`spin`, `turn`, `swing`, `shake`, `pulse`, `bounce`, `nudge`, `draw`, `flash`,
`pop`, `flip`, `stretch`, `float` or `twinkle` to replace the animation.
The draw preset targets visible paths. Other presets transform or style
the group. Use turn on rotationally symmetric icons to avoid a snap at rest.

Both components render a decorative SVG during server rendering and listen on
the SVG itself after hydration. Supply the accessible name on the control.
For a larger trigger use `interactive=false` and bind the parent as in the
JavaScript example. React forwards its ref to the SVG. Vue exposes the SVG
as the component instance's `$el`.

| Option | Default | Meaning |
| --- | --- | --- |
| size | 24 | SVG width and height |
| stroke | 2 | Stroke width |
| color | currentColor | Stroke color |
| speed | 1 | Positive playback rate |
| delay | 0 | Start delay in milliseconds |
| interactive | true | Play on mouse entry, focus and click |

Set `--tabler-motion-paper` to the surface color for icons with masking
paths. With reduced motion enabled, hover and focus stay static. Explicit
playback uses a short opacity change. Without Web Animations the icon stays static.

## Development

From the repository root run `pnpm --filter @tabler/icons-motion build`,
then `pnpm --filter @tabler/icons-motion test` with Google Chrome installed.
The build generates individual modules from the source SVG animation metadata.
