# @tabler/icons-webfont

## 3.65.1

### Patch Changes

- Updated dependencies []:
  - @tabler/icons@3.65.1

## 3.65.0

### Patch Changes

- Updated dependencies [[`59afe5b`](https://github.com/tabler/tabler-icons/commit/59afe5bd3e6b075454db1b1d65eea95f7418e043)]:
  - @tabler/icons@3.65.0

## 3.64.0

### Patch Changes

- Updated dependencies [[`64fc30c`](https://github.com/tabler/tabler-icons/commit/64fc30c886998bd5b8509c8e5274085cf5575343)]:
  - @tabler/icons@3.64.0

## 3.63.0

### Patch Changes

- Updated dependencies []:
  - @tabler/icons@3.63.0

## 3.62.0

### Patch Changes

- [#1933](https://github.com/tabler/tabler-icons/pull/1933) [`8274fc6`](https://github.com/tabler/tabler-icons/commit/8274fc637765c4219ff3c33bbba3a316d6fd7a3c) - Updated the `description` in the `package.json` of every package to say what the package contains.

- [#1933](https://github.com/tabler/tabler-icons/pull/1933) [`8274fc6`](https://github.com/tabler/tabler-icons/commit/8274fc637765c4219ff3c33bbba3a316d6fd7a3c) - Updated the `README.md` of every package with a new header, clearer wording and notes on requirements and accessibility.
- Updated dependencies [[`e0b3366`](https://github.com/tabler/tabler-icons/commit/e0b3366c31e26549c3c66017c3cbf54fe3bb6030), [`8274fc6`](https://github.com/tabler/tabler-icons/commit/8274fc637765c4219ff3c33bbba3a316d6fd7a3c), [`8274fc6`](https://github.com/tabler/tabler-icons/commit/8274fc637765c4219ff3c33bbba3a316d6fd7a3c)]:
  - @tabler/icons@3.62.0

## 3.61.0

### Patch Changes

- Updated dependencies [[`cea4b41`](https://github.com/tabler/tabler-icons/commit/cea4b41971ac4f5734b9304f9d9bd7ffd0750b32)]:
  - @tabler/icons@3.61.0

## 3.60.0

### Minor Changes

- [#1511](https://github.com/tabler/tabler-icons/pull/1511) [`5daf412`](https://github.com/tabler/tabler-icons/commit/5daf4129f84adece3b0dc18bd93a00155923b7e9) - Fixed filled icons missing from `tabler-icons.css` and added outline-only `tabler-icons-outline.css` to `@tabler/icons-webfont`.

### Patch Changes

- Updated dependencies []:
  - @tabler/icons@3.60.0

## 3.59.0

### Patch Changes

- Updated dependencies [[`cae62fb`](https://github.com/tabler/tabler-icons/commit/cae62fb08778e5e8731c23903ef04e27e8fa7a9c), [`0238990`](https://github.com/tabler/tabler-icons/commit/0238990cce3ce22a1b67ad6c0b8d5356b282e4c2)]:
  - @tabler/icons@3.59.0

## 3.58.0

### Patch Changes

- Updated dependencies []:
  - @tabler/icons@3.58.0

## 3.57.0

### Patch Changes

- Updated dependencies []:
  - @tabler/icons@3.57.0

## 3.56.0

### Patch Changes

- Updated dependencies []:
  - @tabler/icons@3.56.0

## 3.55.0

### Patch Changes

- Updated dependencies [[`a4b20d8`](https://github.com/tabler/tabler-icons/commit/a4b20d8a8238bf9a8695159eae02e1724e1a1f7a), [`273b383`](https://github.com/tabler/tabler-icons/commit/273b383392db26a84eca0046df405c438fae47fa), [`d000a7c`](https://github.com/tabler/tabler-icons/commit/d000a7c4df32b0da38454ffa597d992699ae59de)]:
  - @tabler/icons@3.55.0

## 3.54.0

### Patch Changes

- Updated dependencies []:
  - @tabler/icons@3.54.0

## 3.53.0

### Patch Changes

- Updated dependencies []:
  - @tabler/icons@3.53.0

## 3.52.0

### Patch Changes

- Updated dependencies [[`e45f1c1`](https://github.com/tabler/tabler-icons/commit/e45f1c1d0cdc8d033a7143fb19dd3c437a79152d)]:
  - @tabler/icons@3.52.0

## 3.51.0

### Patch Changes

- [#1651](https://github.com/tabler/tabler-icons/pull/1651) [`647229d`](https://github.com/tabler/tabler-icons/commit/647229d29cd10cf33bbd59819134d727ca1ddb59) - Refresh cached webfont icons when their source SVGs change.

- [#1716](https://github.com/tabler/tabler-icons/pull/1716) [`fd72a45`](https://github.com/tabler/tabler-icons/commit/fd72a451bbb664f6a83fad1718c457dbce0c1527) - Add `U+20` to the `unicode-range` of the `core` chunk so that browsers take the line metrics from Tabler Icons and not from the system fallback font. Since 3.50.0 icons rendered taller than `1em` and sat too high in their line box.
- Updated dependencies [[`1d35ae6`](https://github.com/tabler/tabler-icons/commit/1d35ae6181206c93ffd0f0f22e07df7fd39dca26)]:
  - @tabler/icons@3.51.0

## 3.50.0

### Minor Changes

- [#1654](https://github.com/tabler/tabler-icons/pull/1654) [`668df3f`](https://github.com/tabler/tabler-icons/commit/668df3f00a3ba8f5aa386426b9242837ae45af6e) - Split the webfont into chunks loaded with `unicode-range`: one with the 300 most popular icons and one per icon category (for the filled font: the popular icons and the rest). A page now downloads only the chunks with the icons it shows, e.g. about 40 KB instead of about 500 KB when it uses only popular icons. Set `$ti-font-split: false` in SCSS to load the single font file as before.

### Patch Changes

- Updated dependencies []:
  - @tabler/icons@3.50.0

## 3.49.0

### Patch Changes

- [#1616](https://github.com/tabler/tabler-icons/pull/1616) [`cc89283`](https://github.com/tabler/tabler-icons/commit/cc892831fe45ec012be1ebb8539ae2b19ddf5ab2) - Fix filled `home` webfont glyph having zero width in Chrome

- [#1633](https://github.com/tabler/tabler-icons/pull/1633) [`3ee9aeb`](https://github.com/tabler/tabler-icons/commit/3ee9aeb1613cb0e72b5f112cf35dfe05b5f6a7ad) - Fix `sass` and `style` fields in `package.json` to point to `dist/`, and stop publishing the intermediate SVG fonts, which the CSS never referenced

- [#1624](https://github.com/tabler/tabler-icons/pull/1624) [`5387c3e`](https://github.com/tabler/tabler-icons/commit/5387c3ef144934d3a9c399c1451bc986b9eeb296) - Make webfont builds reproducible, so font files no longer change between builds of the same icons

- [#1620](https://github.com/tabler/tabler-icons/pull/1620) [`5529115`](https://github.com/tabler/tabler-icons/commit/55291156b4249946fae2862ce477aa892e39f906) - Drop the unused `svgtofont` dependency
- Updated dependencies [[`c3ca84f`](https://github.com/tabler/tabler-icons/commit/c3ca84f875a0c77bb2620127babe5a66d2714a01), [`c3ca84f`](https://github.com/tabler/tabler-icons/commit/c3ca84f875a0c77bb2620127babe5a66d2714a01), [`c3ca84f`](https://github.com/tabler/tabler-icons/commit/c3ca84f875a0c77bb2620127babe5a66d2714a01), [`c3ca84f`](https://github.com/tabler/tabler-icons/commit/c3ca84f875a0c77bb2620127babe5a66d2714a01), [`c3ca84f`](https://github.com/tabler/tabler-icons/commit/c3ca84f875a0c77bb2620127babe5a66d2714a01)]:
  - @tabler/icons@3.49.0
