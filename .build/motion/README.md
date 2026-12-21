# Tabler Motion

See [React](../../packages/icons-react/README.md#animation) and [Vue](../../packages/icons-vue/README.md#animation) for the public motion prop. The shared [motion runtime](../../packages/icons-motion/README.md) is private.

Preact, SolidJS, Angular and both Svelte packages also support `motion`.
For server-rendered pages, see the client setup in [Astro](../../packages/icons-astro/README.md#animation),
[Hono](../../packages/icons-hono/README.md#animation) or [HTML](../../packages/icons/README.md#animation).
Run `node --test .build/motion/framework.test.mjs` after building the web packages.

Add an optional `animation` entry to the existing YAML comment of an outline SVG.
Run `pnpm motion:preview` and open `motion-preview.html` in a browser. The generated
file contains all animated icons, including those outside the curated Top 100.
Choose Galeria to see them. Hover, focus or tap an icon to replay it. With reduced
motion enabled, explicit activation gives a short opacity change.

## Presets

```yaml
animation: draw
```

```yaml
animation:
  preset: spin
  direction: counterclockwise
```

| Preset | Options |
| --- | --- |
| spin | angle (360), direction (clockwise or counterclockwise) |
| turn, swing, shake | angle in degrees (90, 15, 6 respectively) |
| pulse | scale (1.14) |
| nudge | x and y displacement in SVG units. Defaults to two units up |
| bounce, float | distance (2) |
| flip | axis (x or y) |
| stretch | axis (x or y), scale (0.45) |
| draw, flash, pop, twinkle | Common track settings only |

A turn finishes at the given angle. Use it for symmetric geometry such as a
plus sign. The animation releases its transforms when playback finishes.

## Combining tracks

```yaml
animation:
  tracks:
    - target: root
      origin: [12, 4]
      rotate: [0, -14, 10, -4, 0]
    - target: 1
      origin: [12, 16]
      rotate: [0, 22, -16, 5, 0]
      delay: 62
```

- Target the whole icon with `root` (default), a zero-based path index, or a list
  of indices. `draw` defaults to all visible paths. Set `stagger` in milliseconds
  to offset each target in list order.
- Use `target: badge` for a suffix whose paths match the add-on geometry in
  add-variants-addons.mjs. For example, user-plus has two badge paths followed by
  a shoulder path. Missing or ambiguous matches fail validation.
- Set `duration` and `delay` in milliseconds. A parent delay is added to each
  track. A track can override the parent duration and easing.
- Coordinates and `origin` use the 24 × 24 viewBox. The default origin is [12, 12].
- Use one preset or explicit arrays of values per track. Supported transforms
  are x, y, rotate, scale, scaleX, scaleY, skewX and skewY in declaration order.
  Other properties are opacity, fill (transparent or currentColor), fillOpacity,
  strokeDashoffset and strokeDasharray (strings of space-separated integers).
  Combine concurrent transforms on the same target into a single track.
- Arrays in a track have equal length. Optional `times` increase strictly from 0 to 1.
  Custom tracks default to a 640 ms gesture. Five-frame gestures use
  [0, 0.28, 0.54, 0.73, 1]. Other frame counts use equal intervals by default.
  Easing choices are gesture, linear, ease-in-out and spin.

## Animation-only geometry

Keep the original SVG intact. Use `parts` only when a source path combines
strokes that move independently. Its entries are original path indices, SVG
path data, or a mapping with d and clip ([x, y, width, height]). Track indices
refer to the resulting list. See clock.svg and movie.svg.

```yaml
animation:
  elements:
    wave: "M14 7a3 3 0 0 1 3 3"
  tracks:
    - target: wave
      opacity: [0, 1, 0]
      scale: [0.7, 1, 1.15]
      origin: [14, 10]
```

Elements are named paths hidden at rest. Each needs an opacity track. A mapping
can supply d, width, dash and fill (paper or solid). These paths only appear
during playback. Path morphing is unsupported.

## Checks

Run `pnpm validate` and `pnpm test:build`. The compiler checks the schema,
geometry references, timing, unused elements and overlapping property writes.
The PR validator also checks for moved indexed paths when the animation
definition is unchanged. Review geometry edits and the transition back to
rest in the preview, especially after changing parts or track targets.

## Browser checks and PR previews

With Google Chrome installed, run `pnpm motion:test` to check all animated
outlines or `pnpm motion:test trash refresh` to check particular icons.
`pnpm motion:report` also writes a Markdown report and numbered GIF sheets
to `motion-report/`. The sheets synchronize each animation to 800 ms and
pause at rest. Use `pnpm motion:preview` to see the original timing.

Chrome renders the preview at 16, 24 and 64 px. The test samples 20 evenly
spaced frames plus keyframes. A missing animation, invisible change, browser
error, or mismatch with the static source or resting state fails the build.
Differences are normalized by the amount of ink in the reference image.
The source comparison allows 8% for split strokes and the final comparison
allows 1%. A nearly blank frame, a jump at the end or ink outside the
viewBox at 64 px raises a warning for manual review. Sampling cannot rule out
problems between frames.

Build runs the full check. Validate PR uses `BASE_SHA` to select changed
outlines, or all animations for shared motion changes. Its comment links
to a GitHub Actions artifact with the report and GIFs for 14 days.

## Backward compatibility

Web components reserve the optional `motion` prop. Existing SVG attributes,
including `animate`, keep their previous behavior. Plain HTML uses `data-animate`.
Angular icon data must survive `structuredClone()` with no functions attached.

After building the web packages, run
`MOTION_BASE=$(git rev-parse origin/main) node --test .build/motion/compatibility.test.mjs`.
The baseline defaults to HEAD. Pull requests use the base commit SHA.
The React and Vue checks render the same icon geometry with both versions of
the renderer to isolate markup changes. They also limit the gzipped initial
bundle to 1024 bytes for IconAccessible and 1400 bytes for IconAlarm,
excluding the framework. The checks cover the icons in the current build.
