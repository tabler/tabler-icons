import { visualizer } from 'rollup-plugin-visualizer';
import license from 'rollup-plugin-license';
import esbuild from 'rollup-plugin-esbuild';
import { transform } from 'esbuild';
import { nodeResolve } from '@rollup/plugin-node-resolve';
import path from 'path';
import { getAliases, toPascalCase } from './helpers.mjs';

/**
 * For the declaration bundle only: resolve the icons index and the aliases to
 * the generated `src/icons-dts` modules (see `buildDtsEntry` in
 * build-icons.mjs), so rollup-plugin-dts emits declarations for one module
 * instead of one per icon. Must be placed before `dts()`.
 */
export const iconsDts = (srcDir = 'src') => {
  const src = path.resolve(srcDir);
  const redirects = {
    [path.join(src, 'icons')]: path.join(src, 'icons-dts/index.ts'),
    [path.join(src, 'icons/index')]: path.join(src, 'icons-dts/index.ts'),
    [path.join(src, 'aliases')]: path.join(src, 'icons-dts/aliases.ts'),
  };

  return {
    name: 'icons-dts',
    resolveId(source, importer) {
      if (!importer || !source.startsWith('.')) {
        return null;
      }

      return redirects[path.resolve(path.dirname(importer), source)] ?? null;
    },
  };
};

/** Declarations of the `icons-list` entry: the names of all icons. */
export const iconsListDts = `\
/** Names of all icons, e.g. \`home\` or \`home-filled\`. */
declare const iconsList: string[];
export default iconsList;
`;

/**
 * For the declaration bundle: tag the namespaces re-exported from the main
 * entry as `@deprecated` (`export * as` cannot carry JSDoc through the bundle,
 * so the tags are added to the bundled namespaces), and emit the declaration
 * files of the subpath entries next to it.
 *
 * @param {object} options
 * @param {Record<string, string>} [options.deprecatedNamespaces] deprecation
 *   message by namespace name; a namespace missing from the bundle is an error
 * @param {Record<string, string>} [options.files] source by file name,
 *   relative to the output directory
 */
export const subpathsDts = ({ deprecatedNamespaces = {}, files = {} }) => ({
  name: 'subpaths-dts',
  renderChunk(code) {
    if (Object.keys(deprecatedNamespaces).length === 0) {
      return null;
    }
    for (const [namespace, message] of Object.entries(deprecatedNamespaces)) {
      const declaration = `declare namespace ${namespace} {`;
      if (!code.includes(declaration)) {
        this.error(`Namespace "${namespace}" not found in the declaration bundle`);
      }
      code = code.replace(declaration, `/** @deprecated ${message} */\n${declaration}`);
    }
    return { code, map: null };
  },
  generateBundle() {
    for (const [fileName, source] of Object.entries(files)) {
      this.emitFile({ type: 'asset', fileName, source });
    }
  },
});

/**
 * The module an alias gets in each kind of bundle: its extension and its
 * source, a re-export of the icon module `target` (a file name without the
 * extension) next to it.
 */
const ALIAS_MODULE_FORMATS = {
  esm: {
    extension: 'mjs',
    source: (target) =>
      `export * from './${target}.mjs';\nexport { default } from './${target}.mjs';\n`,
  },
  cjs: {
    extension: 'cjs',
    source: (target) => `'use strict';\n\nmodule.exports = require('./${target}.cjs');\n`,
  },
  // Relative imports of declarations end with `.js`, as rollup-plugin-dts
  // writes them (see `copyDtsAsCts` in package-recipe.mjs).
  dts: {
    extension: 'd.ts',
    source: (target) => `export { default } from './${target}.js';\n`,
  },
};

/**
 * Emits a module per alias next to the icon modules, so the `icons/*` subpath
 * of the `exports` map resolves for alias names too. The main entry re-exports
 * aliases straight from the canonical icon module, so with `preserveModules`
 * they get no file of their own.
 *
 * @param {object} [options]
 * @param {'pascal' | 'kebab'} [options.moduleNaming] file names of the icon
 *   modules (same as `moduleNaming` of `buildJsIcons`)
 * @param {keyof typeof ALIAS_MODULE_FORMATS} [options.format] what the bundle
 *   the plugin is added to emits: ES modules, CommonJS modules or declarations
 */
export const aliasModules = ({ moduleNaming = 'pascal', format = 'esm' } = {}) => {
  const moduleName = (name) => (moduleNaming === 'pascal' ? `Icon${toPascalCase(name)}` : name);
  const { extension, source } = ALIAS_MODULE_FORMATS[format];

  return {
    name: 'alias-modules',
    generateBundle(_options, bundle) {
      for (const [from, to] of Object.entries(getAliases())) {
        const target = `${moduleName(to)}.${extension}`;
        const fileName = `icons/${moduleName(from)}.${extension}`;

        if (!bundle[`icons/${target}`]) {
          this.error(`Alias "${from}" points to "${to}", which has no icon module in the bundle`);
        }
        if (bundle[fileName]) {
          this.error(`Alias "${from}" would overwrite the icon module "${fileName}"`);
        }

        this.emitFile({
          type: 'asset',
          fileName,
          source: source(moduleName(to)),
        });
      }
    },
  };
};

/**
 * For per-module builds: print the generated icon modules without whitespace
 * and with a one-line license banner. There are thousands of them, so the
 * full banner alone would add about 1 MB to the package. Must be placed after
 * `license()`, whose banner it replaces.
 *
 * esbuild drops `@__PURE__` annotations along with the whitespace, so they are
 * put back: bundlers need them to drop unused icons.
 *
 * @param {Record<string, any>} pkg the package's `package.json`
 */
export const compactIconModules = (pkg) => ({
  name: 'compact-icon-modules',
  async renderChunk(code, chunk) {
    if (!chunk.fileName.startsWith('icons/')) {
      return null;
    }
    const result = await transform(code, {
      minifyWhitespace: true,
      minifySyntax: true,
      legalComments: 'none',
    });
    const [, factory] = code.match(/\/\* @__PURE__ \*\/ (\w+(?:\.\w+)*)\(/) ?? [];
    const compact = factory
      ? result.code.replace(`=${factory}(`, `=/* @__PURE__ */${factory}(`)
      : result.code;
    if (factory && compact === result.code) {
      this.error(`Lost the @__PURE__ annotation of ${chunk.fileName}`);
    }
    return {
      code: `/** @license ${pkg.name} v${pkg.version} - ${pkg.license} */\n${compact}`,
      map: null,
    };
  },
});

const getRollupPlugins = (pkg, minify, plugins = []) => {
  return [
    esbuild({
      minify,
    }),
    nodeResolve({
      extensions: ['.js', '.ts', '.jsx', '.tsx'],
      // resolveOnly: [/^@tabler\/.*$/],
    }),
    license({
      banner: `@license ${pkg.name} v${pkg.version} - ${pkg.license}

This source code is licensed under the ${pkg.license} license.
See the LICENSE file in the root directory of this source tree.`,
    }),
    visualizer({
      sourcemap: false,
      filename: `stats/${pkg.name}${minify ? '-min' : ''}.html`,
    }),
    ...plugins,
  ].filter(Boolean);
};

export const getRollupConfig = (pkg, outputFileName, bundles, globals) => {
  return bundles
    .map(
      ({
        inputs,
        format,
        minify,
        preserveModules,
        outputDir = 'dist',
        extension = 'js',
        exports = 'named',
        outputFile,
        external = [],
        paths,
        plugins,
      }) => {
        return inputs.map((input) => ({
          input,
          plugins: getRollupPlugins(pkg, minify, plugins),
          external: [...Object.keys(globals), ...external],
          output: {
            name: pkg.name,
            ...(preserveModules
              ? {
                  dir: `${outputDir}/${format}`,
                  entryFileNames: `[name].${extension}`,
                }
              : {
                  file:
                    outputFile ??
                    `${outputDir}/${format}/${outputFileName}${minify ? '.min' : ''}.${extension}`,
                }),
            format,
            // The output is not minified and mostly generated icon modules, so
            // source maps add little for debugging but would be about 70% of
            // the published package size.
            sourcemap: false,
            preserveModules,
            preserveModulesRoot: 'src',
            globals,
            exports,
            paths,
          },
        }));
      },
    )
    .flat();
};
