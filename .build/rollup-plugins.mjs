import { visualizer } from 'rollup-plugin-visualizer';
import license from 'rollup-plugin-license';
import esbuild from 'rollup-plugin-esbuild';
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
 * Emits a module per alias next to the icon modules, so the `icons/*` subpath
 * of the `exports` map resolves for alias names too. The main entry re-exports
 * aliases straight from the canonical icon module, so with `preserveModules`
 * they get no file of their own.
 *
 * @param {object} [options]
 * @param {'pascal' | 'kebab'} [options.moduleNaming] file names of the icon
 *   modules (same as `moduleNaming` of `buildJsIcons`)
 * @param {string} [options.extension] extension of the emitted icon modules
 */
export const aliasModules = ({ moduleNaming = 'pascal', extension = 'mjs' } = {}) => {
  const moduleName = (name) => (moduleNaming === 'pascal' ? `Icon${toPascalCase(name)}` : name);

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
          source: `export * from './${target}';\nexport { default } from './${target}';\n`,
        });
      }
    },
  };
};

/**
 * Rollup plugin that puts the `'use client'` directive back on the given
 * modules of a `preserveModules` build. Rollup drops module-level directives
 * when it bundles, and a directive only means something as the first
 * statement of a module, so it is restored on the emitted chunk.
 *
 * @param {string[]} modules chunk names, relative to `src` and without extension
 */
export const clientModules = (modules = []) => ({
  name: 'client-modules',
  renderChunk(code, chunk) {
    if (!modules.includes(chunk.name)) return null;
    return { code: `'use client';\n${code}`, map: null };
  },
  generateBundle(_options, bundle) {
    const names = Object.values(bundle).map((chunk) => chunk.name);
    for (const name of modules) {
      if (!names.includes(name)) {
        this.error(`Client module "${name}" has no chunk in the bundle`);
      }
    }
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
