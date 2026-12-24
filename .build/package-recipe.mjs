/**
 * Package recipe: the shared way every framework package is produced from its
 * package descriptor (`packages/<name>/package.recipe.mjs`): the sources it
 * generates, the `exports` map it must declare and, for the layouts it
 * bundles, its rollup configuration. See GLOSSARY.md.
 *
 * What differs between the published shapes of the packages is a package
 * layout (`LAYOUTS` below); a package descriptor picks one and holds only
 * what differs between packages of the same layout.
 *
 * @typedef {object} PackageDescriptor
 * @property {string} name package directory name inside `packages/`, e.g.
 *   `icons-react`
 * @property {keyof typeof LAYOUTS} [layout] package layout, `default` when
 *   omitted
 * @property {(icon: object) => string} componentTemplate source of a single
 *   icon module (see `buildJsIcons`)
 * @property {'pascal' | 'kebab'} [moduleNaming] file names of the icon
 *   modules, and so of the `icons/*` subpaths: `IconArrowLeft` or `arrow-left`
 * @property {boolean} [key] add a `key` attribute to every icon node
 * @property {boolean} [pascalCase] rename `stroke-width` to `strokeWidth` in
 *   icon nodes
 * @property {Array<string | RegExp>} [external] layouts bundled by
 *   `rollupConfig`: imports left to the consumer, e.g. the framework itself
 * @property {boolean} [compactIcons] layouts bundled by `rollupConfig`: publish
 *   the icon modules without whitespace and with a one-line license banner
 * @property {string} [iconDts] default, hono and angular layouts: declarations of
 *   a single icon module, behind `icons/*`, written next to the subpath
 *   entries
 */
import fs from 'fs';
import path from 'path';
import dts from 'rollup-plugin-dts';
import { buildJsIcons } from './build-icons.mjs';
import {
  aliasModules,
  compactIconModules,
  getRollupConfig,
  iconsDts,
  iconsListDts,
  subpathsDts,
} from './rollup-plugins.mjs';

const PACKAGES_DIR = path.resolve(import.meta.dirname, '../packages');

const entryName = ({ name }) => `tabler-${name}`;

/** An `exports` condition object with the same targets under two conditions. */
const both = (types, js) => ({ types, default: js });

/**
 * The `exports` map of the default layout, for the given conditions of the
 * root entry: the subpaths are the same whatever the root resolves to.
 */
const defaultExports = (root) => {
  const icon = both('./dist/icon.d.mts', './dist/esm/icons/*.mjs');
  return {
    '.': root,
    './icons/*': icon,
    './icons-list': both('./dist/icons-list.d.mts', './dist/esm/icons-list.mjs'),
    './dynamic-imports': both('./dist/dynamic-imports.d.mts', './dist/esm/dynamic-imports.mjs'),
    './dist/esm/icons/*.mjs': icon,
    './dist/*': './dist/*',
    './package.json': './package.json',
  };
};

/**
 * Package layouts: the published shapes framework packages come in. Each
 * gives the `buildJsIcons` options it fixes, the `exports` map it declares
 * (for an entry name like `tabler-icons-react`) and its rollup configuration,
 * for what its framework's own tooling does not bundle.
 */
const LAYOUTS = {
  /**
   * React, Preact, Vue, Astro: one CommonJS bundle, per-module ES build, one
   * shared declaration for the `icons/*` subpaths. The root keeps resolving
   * to CommonJS in Node (see adr/0001-package-root-resolves-to-cjs-in-node.md).
   */
  default: {
    sources: { dtsEntry: true },
    bundle: bundleDefault,
    exports: (entry) =>
      defaultExports({
        types: `./dist/${entry}.d.ts`,
        module: `./dist/esm/${entry}.mjs`,
        node: `./dist/cjs/${entry}.cjs`,
        import: `./dist/esm/${entry}.mjs`,
        default: `./dist/cjs/${entry}.cjs`,
      }),
  },

  /**
   * Hono: the files and subpaths of the default layout, but the root resolves
   * to the ES modules under `import` in Node too, so the icons share the
   * application's copy of `hono/jsx`
   * (see adr/0003-hono-root-resolves-to-es-modules-under-import.md).
   */
  hono: {
    sources: { dtsEntry: true },
    bundle: bundleDefault,
    exports: (entry) =>
      defaultExports({
        types: `./dist/${entry}.d.ts`,
        import: `./dist/esm/${entry}.mjs`,
        require: `./dist/cjs/${entry}.cjs`,
        default: `./dist/cjs/${entry}.cjs`,
      }),
  },

  /** Svelte 4 and Svelte 5: `.svelte` components shipped as source. */
  svelte: {
    sources: {
      extension: 'svelte',
      moduleNaming: 'kebab',
      importExtension: true,
      key: false,
      dynamicImports: false,
      aliasModules: true,
    },
    exports: (entry) => {
      const root = {
        types: `./dist/${entry}.d.ts`,
        svelte: `./dist/${entry}.js`,
        default: `./dist/${entry}.js`,
      };
      return {
        '.': root,
        './icons': root,
        './icons-list': both('./dist/icons-list.d.ts', './dist/icons-list.js'),
        './icons/*': {
          types: './dist/icons/*.svelte.d.ts',
          svelte: './dist/icons/*.svelte',
          default: './dist/icons/*.svelte',
        },
      };
    },
  },

  /** Solid: JSX source for Solid's compiler, plus ES and CommonJS bundles. */
  solid: {
    sources: { key: false, dynamicImports: false },
    exports: (entry) => {
      const types = `./dist/types/${entry}.d.ts`;
      const esm = both(types, `./dist/esm/${entry}.js`);
      const cjs = both(types, `./dist/cjs/${entry}.cjs`);
      return {
        '.': {
          solid: `./dist/source/${entry}.jsx`,
          import: esm,
          browser: esm,
          require: cjs,
          node: cjs,
        },
      };
    },
  },

  /**
   * React Native: CommonJS and ES builds per module, with declarations for
   * both (see adr/0002-react-native-keeps-its-own-package-layout.md).
   */
  'react-native': {
    sources: { pascalCase: true, dtsEntry: true, dynamicImports: false },
    bundle: bundleReactNative,
    exports: (entry) => ({
      '.': {
        require: both(`./dist/cjs/${entry}.d.cts`, `./dist/cjs/${entry}.cjs`),
        import: both(`./dist/${entry}.d.ts`, `./dist/esm/${entry}.mjs`),
      },
      './icons-list': {
        require: both('./dist/cjs/icons-list.d.cts', './dist/cjs/icons-list.cjs'),
        import: both('./dist/icons-list.d.ts', './dist/esm/icons-list.mjs'),
      },
      './*': {
        require: both('./dist/cjs/icons/*.d.cts', './dist/cjs/icons/*.cjs'),
        import: both('./dist/icons/*.d.ts', './dist/esm/icons/*.mjs'),
      },
    }),
  },

  /**
   * Angular: an Angular Package Format build for the root, plus one ES module
   * per icon, the icons list and the dynamic imports for the subpaths.
   */
  angular: {
    sources: { pascalCase: true },
    bundle: bundleAngular,
    exports: (entry) => ({
      '.': both(`./dist/types/${entry}.d.ts`, `./dist/fesm2022/${entry}.mjs`),
      './icons/*': both('./dist/esm/icon.d.mts', './dist/esm/icons/*.mjs'),
      './icons-list': both('./dist/esm/icons-list.d.mts', './dist/esm/icons-list.mjs'),
      './dynamic-imports': both(
        './dist/esm/dynamic-imports.d.mts',
        './dist/esm/dynamic-imports.mjs',
      ),
      './dist/*': { default: './dist/*' },
      './package.json': { default: './package.json' },
    }),
  },
};

const layoutOf = ({ layout = 'default' }) => {
  if (!LAYOUTS[layout]) {
    throw new Error(`Unknown package layout "${layout}"`);
  }
  return LAYOUTS[layout];
};

/**
 * Generate the sources of the package: icon modules, icons index, aliases
 * and, depending on the layout, the icons list, the dynamic imports and the
 * stand-in the declarations are built from.
 *
 * @param {PackageDescriptor} descriptor
 */
export const generateSources = (descriptor) => {
  const { name, componentTemplate, moduleNaming, key, pascalCase } = descriptor;
  const perPackage = Object.fromEntries(
    Object.entries({ moduleNaming, key, pascalCase }).filter(([, value]) => value !== undefined),
  );

  buildJsIcons({
    name,
    componentTemplate,
    extension: 'ts',
    ...layoutOf(descriptor).sources,
    ...perPackage,
  });
};

/**
 * The `exports` map the package must declare; `undefined` for a layout
 * without one.
 *
 * @param {PackageDescriptor} descriptor
 */
export const expectedExports = (descriptor) => layoutOf(descriptor).exports(entryName(descriptor));

/**
 * Rollup configuration of the package, for the layouts the recipe bundles:
 * `default`, `hono` and `react-native` as a whole, `angular` for its subpath entries
 * (`ng build` bundles its root). Solid and Svelte are bundled by their
 * framework's own tooling.
 *
 * @param {PackageDescriptor} descriptor
 */
export const rollupConfig = (descriptor) => {
  const { bundle } = layoutOf(descriptor);
  if (!bundle) {
    throw new Error(
      `The "${descriptor.layout}" layout is bundled by its framework's own tooling, not rollupConfig`,
    );
  }
  const pkg = JSON.parse(
    fs.readFileSync(path.resolve(PACKAGES_DIR, descriptor.name, 'package.json'), 'utf-8'),
  );
  return bundle(descriptor, pkg, entryName(descriptor));
};

/**
 * Declarations of the `dynamic-imports` entry. Every icon module has the same
 * shape, so they all share the one `icon.d.mts` next to it.
 */
const dynamicImportsDts = `\
/** Lazy loaders of the icon modules, keyed by icon name (see \`icons-list\`). */
declare const dynamicImports: Record<string, () => Promise<typeof import('./icon.mjs')>>;
export default dynamicImports;
`;

/** The dynamic imports, built against the icon modules of another bundle. */
const dynamicImportsBundle = (external = []) => ({
  format: 'esm',
  extension: 'mjs',
  preserveModules: true,
  inputs: ['./src/dynamic-imports.ts'],
  external: [...external, /src\/icons/],
  // The icon modules are built by another bundle; point the imports at its
  // output instead of the `.ts` sources.
  paths: (id) => id.replace(/^.*\/src\/icons\/(.+)\.ts$/, './icons/$1.mjs'),
});

/**
 * Declarations of the subpath entries and deprecation messages of the
 * namespaces re-exported from the main entry, for the default layout.
 *
 * @param {PackageDescriptor} descriptor
 */
const defaultSubpaths = ({ name, moduleNaming = 'pascal', iconDts }) => {
  const pkgName = `@tabler/${name}`;
  const iconName = moduleNaming === 'pascal' ? '<IconName>' : '<icon-name>';

  return subpathsDts({
    deprecatedNamespaces: {
      index: `Referencing \`icons\` pulls every icon into the bundle. Import icons by name, from \`${pkgName}/icons/${iconName}\`, or load them by name with \`${pkgName}/dynamic-imports\`. Will be removed from the main entry in the next major version.`,
      iconsList: `Import the list from \`${pkgName}/icons-list\` instead. Will be removed from the main entry in the next major version.`,
    },
    files: {
      'icon.d.mts': iconDts,
      'icons-list.d.mts': iconsListDts,
      'dynamic-imports.d.mts': dynamicImportsDts,
    },
  });
};

/**
 * Default and Hono layouts: the declaration bundle with the subpath declarations, the
 * CommonJS bundle, the per-module ES build and the dynamic imports.
 *
 * @param {PackageDescriptor} descriptor
 * @param {object} pkg the package's `package.json`
 * @param {string} entry
 */
function bundleDefault(descriptor, pkg, entry) {
  const { external = [], moduleNaming, compactIcons } = descriptor;
  const inputs = [`./src/${entry}.ts`];

  const bundles = [
    { format: 'cjs', extension: 'cjs', inputs, external },
    {
      format: 'esm',
      extension: 'mjs',
      preserveModules: true,
      inputs,
      external,
      plugins: [compactIcons && compactIconModules(pkg), aliasModules({ moduleNaming })],
    },
    dynamicImportsBundle(external),
  ];

  return [
    {
      input: inputs[0],
      output: [{ file: `dist/${entry}.d.ts`, format: 'es' }],
      external,
      plugins: [
        iconsDts(),
        dts({ compilerOptions: { preserveSymlinks: false } }),
        defaultSubpaths(descriptor),
      ],
    },
    ...getRollupConfig(pkg, entry, bundles, {}),
  ];
}

/**
 * Angular layout: the subpath entries only. `ng build` bundles the root into
 * a single FESM file and empties `dist`, so this runs after it. Icons are
 * plain data and need no Angular compilation: one ES module per icon, the
 * icons list and the dynamic imports, with their declarations.
 *
 * @param {PackageDescriptor} descriptor
 * @param {object} pkg the package's `package.json`
 * @param {string} entry
 */
function bundleAngular(descriptor, pkg, entry) {
  const [icons, ...rest] = getRollupConfig(
    pkg,
    entry,
    [
      {
        format: 'esm',
        extension: 'mjs',
        preserveModules: true,
        inputs: ['./src/icons/index.ts', './src/icons-list.ts'],
        plugins: [descriptor.compactIcons && compactIconModules(pkg)],
      },
      dynamicImportsBundle(),
    ],
    {},
  );

  const subpaths = subpathsDts({
    files: {
      'icon.d.mts': descriptor.iconDts,
      'icons-list.d.mts': iconsListDts,
      'dynamic-imports.d.mts': dynamicImportsDts,
    },
  });

  // Both belong to the build of the icon modules, the first of the inputs.
  const aliases = aliasModules({ moduleNaming: descriptor.moduleNaming });

  return [{ ...icons, plugins: [...icons.plugins, aliases, subpaths] }, ...rest];
}

/**
 * Declarations for the CommonJS build of the React Native layout: the same
 * content with the `.d.cts` extension and `.cjs` relative imports, so
 * TypeScript treats them as CommonJS (the package is `type: module`).
 */
const copyDtsAsCts = (from, to) => {
  fs.mkdirSync(path.dirname(to), { recursive: true });
  fs.writeFileSync(
    to,
    fs.readFileSync(from, 'utf-8').replace(/(from\s+'\.[^']*)\.js'/g, "$1.cjs'"),
  );
};

/**
 * React Native layout: per-module CommonJS and ES builds, the declaration
 * bundle copied as `.d.cts`, and one declaration per icon module, also copied
 * as `.d.cts` (see adr/0002-react-native-keeps-its-own-package-layout.md).
 *
 * @param {PackageDescriptor} descriptor
 * @param {object} pkg the package's `package.json`
 * @param {string} entry
 */
function bundleReactNative(descriptor, pkg, entry) {
  const { name, external = [], compactIcons } = descriptor;
  const pkgName = `@tabler/${name}`;
  const inputs = [`./src/${entry}.ts`];

  const subpaths = subpathsDts({
    deprecatedNamespaces: {
      index: `Referencing \`icons\` pulls every icon into the bundle. Import icons by name or from \`${pkgName}/<IconName>\`. Will be removed from the main entry in the next major version.`,
      iconsList: `Import the list from \`${pkgName}/icons-list\` instead. Will be removed from the main entry in the next major version.`,
    },
    // the `icons-list` entry of the `exports` map, in both module formats
    files: { 'icons-list.d.ts': iconsListDts, 'cjs/icons-list.d.cts': iconsListDts },
  });

  return [
    {
      input: inputs[0],
      output: [{ file: `dist/${entry}.d.ts`, format: 'es' }],
      plugins: [
        iconsDts(),
        dts(),
        subpaths,
        {
          name: 'copy-dts-to-cjs',
          writeBundle() {
            copyDtsAsCts(`dist/${entry}.d.ts`, `dist/cjs/${entry}.d.cts`);
          },
        },
      ],
    },
    {
      input: './src/icons/index.ts',
      output: [
        {
          // `src/icons/*.ts` land at `dist/icons/*.d.ts` (the paths `exports`
          // promises) and the shared `src/types.ts` at `dist/types.d.ts`.
          dir: 'dist',
          format: 'es',
          preserveModules: true,
          preserveModulesRoot: 'src',
        },
      ],
      plugins: [
        dts({ compilerOptions: { declaration: true, emitDeclarationOnly: true } }),
        // Emitted before the copy below, which gives them a `.d.cts` twin too.
        aliasModules({ format: 'dts' }),
        // The CommonJS build ships the same per-icon declarations: copy them
        // as `.d.cts` instead of emitting every icon a second time.
        {
          name: 'copy-icons-dts-to-cjs',
          writeBundle() {
            copyDtsAsCts('dist/types.d.ts', 'dist/cjs/types.d.cts');
            for (const file of fs.readdirSync('dist/icons')) {
              if (file.endsWith('.d.ts')) {
                copyDtsAsCts(
                  `dist/icons/${file}`,
                  `dist/cjs/icons/${file.replace(/\.d\.ts$/, '.d.cts')}`,
                );
              }
            }
          },
        },
      ],
      external,
    },
    ...getRollupConfig(
      pkg,
      entry,
      [
        {
          format: 'cjs',
          inputs,
          extension: 'cjs',
          preserveModules: true,
          plugins: [compactIcons && compactIconModules(pkg), aliasModules({ format: 'cjs' })],
        },
        {
          format: 'esm',
          inputs,
          extension: 'mjs',
          preserveModules: true,
          plugins: [compactIcons && compactIconModules(pkg), aliasModules({ format: 'esm' })],
        },
      ],
      Object.fromEntries(external.map((id) => [id, id])),
    ),
  ];
}
