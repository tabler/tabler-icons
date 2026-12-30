# @tabler/icons-react

## 3.65.1

### Patch Changes

- [#1957](https://github.com/tabler/tabler-icons/pull/1957) [`c85b1d2`](https://github.com/tabler/tabler-icons/commit/c85b1d2a4cb0ec82b50c72473d04876f6dcffe42) - Added a README note to `@tabler/icons-react` on the cost of loading icons by name at runtime.
- Updated dependencies []:
  - @tabler/icons@3.65.1

## 3.65.0

### Patch Changes

- Updated dependencies [[`59afe5b`](https://github.com/tabler/tabler-icons/commit/59afe5bd3e6b075454db1b1d65eea95f7418e043)]:
  - @tabler/icons@3.65.0

## 3.64.0

### Patch Changes

- [#1939](https://github.com/tabler/tabler-icons/pull/1939) [`b40cd5a`](https://github.com/tabler/tabler-icons/commit/b40cd5acdbb2a2de801519244f4223441d65e099) - Updated the React, Preact, Vue, Astro, Hono, React Native and Angular packages to ship smaller icon modules in `dist`.

- [#1939](https://github.com/tabler/tabler-icons/pull/1939) [`b40cd5a`](https://github.com/tabler/tabler-icons/commit/b40cd5acdbb2a2de801519244f4223441d65e099) - Updated `@tabler/icons-react` type declarations to be smaller, with the icon previews kept.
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

### Patch Changes

- Updated dependencies []:
  - @tabler/icons@3.60.0

## 3.59.0

### Patch Changes

- [#1885](https://github.com/tabler/tabler-icons/pull/1885) [`72b75c3`](https://github.com/tabler/tabler-icons/commit/72b75c3974173d630f534442b3174590f0275fce) - Fixed the `color` prop not reaching icon parts filled with `currentColor`, like the dots in outline icons.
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

- [#1804](https://github.com/tabler/tabler-icons/pull/1804) [`d9ba2c9`](https://github.com/tabler/tabler-icons/commit/d9ba2c90f361c9eeb7ae761db0b738678e8acad8) - Fixed icon aliases not resolving in `icons/*` imports of `@tabler/icons-react`, `icons-preact`, `icons-vue`, `icons-astro` and `icons-angular`.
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

### Minor Changes

- [#1723](https://github.com/tabler/tabler-icons/pull/1723) [`1b42da3`](https://github.com/tabler/tabler-icons/commit/1b42da3c761a813f1e0b0325078c077b327f580b) - Add typed `@tabler/icons-react/icons-list` and `@tabler/icons-react/dynamic-imports` entry points, and fix `dynamic-imports`, whose loaders imported non-existent `./icons/*.ts` files instead of the built `.mjs` modules. The `icons` and `iconsList` namespaces exported from the main entry are now marked `@deprecated` in favour of these entries and per-icon imports; they keep working and will be removed in the next major version.

- [#1722](https://github.com/tabler/tabler-icons/pull/1722) [`8cb1ff4`](https://github.com/tabler/tabler-icons/commit/8cb1ff4ececd975ea8ffac02dfcca18195436921) - Added `/* @__PURE__ */` annotations, an `exports` map and typed `@tabler/icons-react/icons/*` per-icon imports.

### Patch Changes

- Updated dependencies [[`e45f1c1`](https://github.com/tabler/tabler-icons/commit/e45f1c1d0cdc8d033a7143fb19dd3c437a79152d)]:
  - @tabler/icons@3.52.0

## 3.51.0

### Patch Changes

- Updated dependencies [[`1d35ae6`](https://github.com/tabler/tabler-icons/commit/1d35ae6181206c93ffd0f0f22e07df7fd39dca26)]:
  - @tabler/icons@3.51.0

## 3.50.0

### Patch Changes

- Updated dependencies []:
  - @tabler/icons@3.50.0

## 3.49.0

### Patch Changes

- [#1634](https://github.com/tabler/tabler-icons/pull/1634) [`9fba485`](https://github.com/tabler/tabler-icons/commit/9fba485e7545e53e7fcbeb19c63fd66587c66b3e) - Stop publishing source maps, which made up about 70% of the package size
- Updated dependencies [[`c3ca84f`](https://github.com/tabler/tabler-icons/commit/c3ca84f875a0c77bb2620127babe5a66d2714a01), [`c3ca84f`](https://github.com/tabler/tabler-icons/commit/c3ca84f875a0c77bb2620127babe5a66d2714a01), [`c3ca84f`](https://github.com/tabler/tabler-icons/commit/c3ca84f875a0c77bb2620127babe5a66d2714a01), [`c3ca84f`](https://github.com/tabler/tabler-icons/commit/c3ca84f875a0c77bb2620127babe5a66d2714a01), [`c3ca84f`](https://github.com/tabler/tabler-icons/commit/c3ca84f875a0c77bb2620127babe5a66d2714a01)]:
  - @tabler/icons@3.49.0
