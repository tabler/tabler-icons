# Contributing to Tabler Icons

Thanks for helping out. This guide covers what a pull request needs so it passes the automated checks the first time.

Everyone taking part in this project is expected to follow the [Code of Conduct](.github/CODE_OF_CONDUCT.md).

- [Reporting bugs and requesting icons](#reporting-bugs-and-requesting-icons)
- [Setting up the repository](#setting-up-the-repository)
- [Adding a new icon](#adding-a-new-icon)
- [Changing an existing icon](#changing-an-existing-icon)
- [Changing a package](#changing-a-package)
- [Changesets](#changesets)
- [Pull requests](#pull-requests)

## Reporting bugs and requesting icons

Open an issue in the [issue tracker](https://github.com/tabler/tabler-icons/issues/new/choose) and pick the matching template. Search the open and closed issues first, as the icon or bug may already be there.

Questions go to [Discussions](https://github.com/tabler/tabler-icons/discussions). Security problems are reported privately, see [SECURITY.md](.github/SECURITY.md).

## Setting up the repository

You need Node.js 22 or newer and [pnpm](https://pnpm.io) (the version is pinned in `package.json`, so `corepack enable` picks the right one).

```bash
pnpm install
```

The repository is a pnpm workspace:

| Path | Contents |
| --- | --- |
| `icons/outline`, `icons/filled` | Icon sources. Every package is generated from these files. |
| `aliases.json` | Old icon names that still resolve to a renamed icon. |
| `packages/` | The published `@tabler/icons*` packages. |
| `.build/` | Scripts that validate, optimize and build the icons. |
| `test/` | Demo apps that consume the built packages. |

Adding or fixing an icon only needs `pnpm install` and `pnpm run validate`. Building the PNG, PDF and EPS packages also needs `rsvg-convert` (`librsvg`) on your `PATH`.

## Adding a new icon

Read the [Icon Design Guide](https://tabler.io/icons/icon-design-guide) first. It describes the 24×24 grid, the 2px stroke, padding and the drawing style. The rest of this section covers the file format that the validator enforces.

### File name and location

- Outline icons go to `icons/outline/<name>.svg`, filled icons to `icons/filled/<name>.svg`.
- The name uses lowercase letters, digits and hyphens only (`arrow-up`, `brand-github`, `number-10`).
- A filled icon needs an outline icon with the same name. Do not add a `-filled` suffix; the build adds it.

### Outline icon

```svg
<!--
tags: [person, account, profile, avatar]
category: System
-->
<svg
  xmlns="http://www.w3.org/2000/svg"
  width="24"
  height="24"
  viewBox="0 0 24 24"
  fill="none"
  stroke="currentColor"
  stroke-width="2"
  stroke-linecap="round"
  stroke-linejoin="round"
>
  <path d="M8 7a4 4 0 1 0 8 0a4 4 0 0 0 -8 0" />
  <path d="M6 21v-2a4 4 0 0 1 4 -4h4a4 4 0 0 1 4 4v2" />
</svg>
```

The opening `<svg>` tag has to match this template exactly, including the attribute order and the line breaks.

### Filled icon

```svg
<svg
  xmlns="http://www.w3.org/2000/svg"
  width="24"
  height="24"
  viewBox="0 0 24 24"
  fill="currentColor"
>
  <path d="…" />
</svg>
```

Filled icons have no `tags` and no `category`; both are taken from the outline icon.

### Metadata

The comment at the top of the file is YAML:

| Field | Required | Notes |
| --- | --- | --- |
| `category` | Outline icons | One of the categories listed below. |
| `tags` | Recommended | Search keywords, without duplicates. |
| `unicode` | Never in a pull request | Assigned automatically when the icon is released. |
| `version` | Never in a pull request | Assigned automatically when the icon is released. |

A new icon that already has `unicode` or `version` fails validation. Leave both out.

Categories: Animals, Arrows, Badges, Brand, Buildings, Charts, Communication, Computers, Currencies, Database, Design, Development, Devices, Document, E-commerce, Electrical, Extensions, Food, Games, Gender, Gestures, Health, Laundry, Letters, Logic, Map, Math, Media, Mood, Nature, Numbers, Photography, Shapes, Sport, Symbols, System, Text, Vehicles, Version control, Weather, Zodiac.

### SVG content

- Use `<path>` elements only. `<circle>`, `<rect>`, `<ellipse>`, `<line>`, `<polygon>`, `<polyline>` and `<g>` are rejected.
- Set `stroke-width` on the root `<svg>` only, never on a path.
- Do not include the empty bounding path `M0 0h24v24H0z`.
- Outline paths must not use an uppercase `Z`, and a closed rectangle or circle must not end with `z`.
- No empty paths (`d=""`, or a lone `M` command), no `h0` or `v0` segments, no relative `m` right after the initial `M`.

Most of this is handled for you. Running the optimizer converts basic shapes to paths, rounds coordinates and normalizes the formatting:

```bash
pnpm run optimize
```

### Validate

```bash
pnpm run validate
```

The script prints one line per problem and ends with `✅ All icons are valid!` when the icons pass. It compares your branch with `origin/main` to find new icons, so fetch `main` before running it. The same check runs on every pull request, and a bot posts the result together with a preview of the added icons.

## Changing an existing icon

Edit the SVG in place and keep its `unicode` and `version` untouched. Run `pnpm run optimize` and `pnpm run validate`, then add a [changeset](#changesets) for `@tabler/icons`.

To rename an icon, rename the file and add the old name to `aliases.json` so existing imports keep working.

## Changing a package

Each package in `packages/` builds and tests on its own:

```bash
pnpm --filter @tabler/icons-react build
pnpm --filter @tabler/icons-react test
```

Generating components for all icons is slow. Set `ICONS_LIMIT` to build a subset while you iterate (the first icons of each style, plus the icons that aliases point to):

```bash
ICONS_LIMIT=100 pnpm --filter @tabler/icons-react build
```

Before you open the pull request, run the checks that CI runs:

```bash
pnpm run lint
pnpm run format:check
pnpm run typecheck:build
pnpm run test:build
```

Changes to the packages must be additive. Existing imports, exports, props and file paths have to keep working, so a change that would need a major version will not be merged.

## Changesets

A pull request that changes a package or an existing icon adds a changeset:

```bash
pnpm changeset
```

A changeset is one line in the changelog: a single sentence of 130 characters or fewer, starting with `Added`, `Updated`, `Fixed` or `Removed`, with backticks around icon and code names.

```md
---
"@tabler/icons-webfont": patch
---

Fixed filled `home` webfont glyph having zero width in Chrome.
```

Use `patch` for fixes and redrawn icons and `minor` for new exports, props or options. Pick `@tabler/icons` for changes in `icons/` and `aliases.json`.

New icons do not need a changeset. The release script lists them on its own. The details are in [.changeset/README.md](.changeset/README.md).

## Pull requests

- Branch off `main` and keep one topic per pull request.
- Write the title and description in English and link the issue the pull request resolves.
- Commit only the sources. Generated files (`packages/*/dist`, generated icon components, preview images) are built during the release.
- Wait for the validation comment and fix what it reports.

By contributing you agree that your work is released under the [MIT License](LICENSE).
