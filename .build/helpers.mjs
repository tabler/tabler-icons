import { readFileSync, writeFileSync, mkdirSync, copyFileSync } from 'fs';
import path, { resolve, basename } from 'path';
import { fileURLToPath } from 'url';
import { execFile, execFileSync, execSync } from 'child_process';
import { promisify } from 'util';
import { availableParallelism } from 'os';
import svgParse from 'parse-svg-path';
import svgpath from 'svgpath';
import { parseSync } from 'svgson';
import { optimize } from 'svgo';
import minimist from 'minimist';
import matter from 'gray-matter';
import { globSync } from 'glob';
import slash from 'slash';

const execFileAsync = promisify(execFile);

export const strokes = {
  200: 1,
  300: 1.5,
  400: 2,
};

export const categories = [
  'Animals',
  'Arrows',
  'Badges',
  'Brand',
  'Buildings',
  'Charts',
  'Communication',
  'Computers',
  'Currencies',
  'Database',
  'Design',
  'Development',
  'Devices',
  'Document',
  'E-commerce',
  'Electrical',
  'Extensions',
  'Food',
  'Games',
  'Gender',
  'Gestures',
  'Health',
  'Laundry',
  'Letters',
  'Logic',
  'Map',
  'Math',
  'Media',
  'Mood',
  'Nature',
  'Numbers',
  'Photography',
  'Shapes',
  'Sport',
  'Symbols',
  'System',
  'Text',
  'Vehicles',
  'Version control',
  'Weather',
  'Zodiac',
];

export const iconTemplate = (type) =>
  type === 'outline'
    ? `<svg
  xmlns="http://www.w3.org/2000/svg"
  width="24"
  height="24"
  viewBox="0 0 24 24"
  fill="none"
  stroke="currentColor"
  stroke-width="2"
  stroke-linecap="round"
  stroke-linejoin="round"
>`
    : `<svg
  xmlns="http://www.w3.org/2000/svg"
  width="24"
  height="24"
  viewBox="0 0 24 24"
  fill="currentColor"
>`;

export const blankSquare = '<path stroke="none" d="M0 0h24v24H0z" fill="none" />';

export const types = ['outline', 'filled'];

export const getCurrentDirPath = () => {
  return path.dirname(fileURLToPath(import.meta.url));
};

export const HOME_DIR = resolve(getCurrentDirPath(), '..');

export const ICONS_SRC_DIR = resolve(HOME_DIR, 'icons');
export const PACKAGES_DIR = resolve(HOME_DIR, 'packages');
export const GITHUB_DIR = resolve(HOME_DIR, '.github');

// gray-matter picks the parser from the word after the opening delimiter, and
// its `javascript` parser runs `eval`. Icon metadata is YAML, and icons from
// pull requests are untrusted (the "Validate PR Comment" workflow validates
// them with a write token), so metadata written as JavaScript is rejected.
const matterEngines = {
  javascript: {
    parse() {
      throw new Error('Icon metadata must be YAML');
    },
  },
};

export const parseMatter = (icon) => {
  const { data, content } = matter.read(icon, {
    delimiters: ['<!--', '-->'],
    engines: matterEngines,
  });

  return { data, content };
};

const getSvgContent = (svg, type, name) => {
  return svg
    .replace(/<svg([^>]+)>/, (m, m1) => {
      return `<svg${m1}  class="icon icon-tabler icons-tabler-${type} icon-tabler-${name}"\n>\n  ${blankSquare}`;
    })
    .trim();
};

const typeSuffix = (type) => (type !== 'outline' ? `-${type}` : '');

/**
 * Icon name as used outside of the `icons/<type>` directories: outline icons
 * keep their name, other types get the type as a suffix (`heart-filled`)
 */
export const getIconName = (name, type) => `${name}${typeSuffix(type)}`;

// Source files are read and parsed once per process — a single package build
// asks for the icons several times
let iconFilesCache;

const getIconFiles = () => {
  if (!iconFilesCache) {
    const limit = process.env['ICONS_LIMIT'] ? parseInt(process.env['ICONS_LIMIT'], 10) : Infinity;
    // A limited build keeps the icons the aliases point to as well, so that
    // it still has aliases to build and test.
    const aliases = Number.isFinite(limit)
      ? JSON.parse(readFileSync(resolve(HOME_DIR, 'aliases.json'), 'utf-8'))
      : {};

    iconFilesCache = Object.fromEntries(
      types.map((type) => [
        type,
        globSync(slash(path.join(ICONS_SRC_DIR, `${type}/*.svg`)))
          .sort((a, b) => a.localeCompare(b))
          .filter(
            (file, i) =>
              i < limit || Object.values(aliases[type] ?? {}).includes(basename(file, '.svg')),
          )
          .map((file) => ({ file, name: basename(file, '.svg'), ...parseMatter(file) })),
      ]),
    );
  }

  return iconFilesCache;
};

export const getAllIcons = (withContent = false, withObject = false) => {
  const icons = {};

  for (const [type, files] of Object.entries(getIconFiles())) {
    icons[type] = files.map(({ file, name, data, content }) => ({
      name,
      namePascal: toPascalCase(name),
      path: file,
      category: data.category || '',
      tags: data.tags || [],
      version: data.version || '',
      unicode: data.unicode || '',
      ...(withContent ? { content: getSvgContent(content, type, name) } : {}),
      ...(withObject ? { obj: parseSync(content.replace(blankSquare, '')) } : {}),
    }));
  }

  return icons;
};

/**
 * Icons first released in `version`, i.e. those whose `version` frontmatter is
 * its minor part (`3.49` for `3.49.0`). Patch releases never add icons.
 *
 * @param {string} version
 */
export const getIconsReleasedIn = (version) =>
  Object.entries(getAllIcons()).flatMap(([type, icons]) =>
    icons
      .filter((icon) => icon.version && `${icon.version}.0` === version)
      .map((icon) => ({ ...icon, type })),
  );

export const getAllIconsMerged = (withContent = false, withObject = false) => {
  const allIcons = getAllIcons(withContent, withObject);

  const getStyle = (icon) => ({
    version: icon.version,
    unicode: icon.unicode,
    ...(withContent ? { content: icon.content } : {}),
    ...(withObject ? { obj: icon.obj } : {}),
  });

  const icons = {};
  allIcons.outline.forEach((icon) => {
    icons[icon.name] = {
      name: icon.name,
      category: icon.category,
      tags: icon.tags,
      styles: {
        outline: getStyle(icon),
      },
    };
  });

  allIcons.filled.forEach((icon) => {
    if (icons[icon.name]) {
      icons[icon.name].styles.filled = getStyle(icon);
    }
  });

  return icons;
};

export const getArgvs = () => {
  return minimist(process.argv.slice(2));
};

export const getPackageDir = (packageName) => {
  return `${PACKAGES_DIR}/${packageName}`;
};

/**
 * Return project package.json
 * @returns {any}
 */
export const getPackageJson = () => {
  return JSON.parse(readFileSync(resolve(HOME_DIR, 'package.json'), 'utf-8'));
};

/**
 * Aliases whose target icon exists
 *
 * @param grouped when true, return `{ [type]: { [alias]: name } }`; otherwise
 *   a flat `{ [alias]: name }` map using suffixed icon names (see `getIconName`)
 * @returns {Record<string, any>}
 */
export const getAliases = (grouped = false) => {
  const allAliases = JSON.parse(readFileSync(resolve(HOME_DIR, 'aliases.json'), 'utf-8'));
  const allIcons = getAllIcons();
  const aliases = {};

  types.forEach((type) => {
    const icons = new Set(allIcons[type].map((i) => i.name));
    const target = grouped ? (aliases[type] = {}) : aliases;

    for (const [from, to] of Object.entries(allAliases[type])) {
      if (icons.has(to)) {
        target[grouped ? from : getIconName(from, type)] = grouped ? to : getIconName(to, type);
      }
    }
  });

  return aliases;
};

/**
 * Convert string to CamelCase
 * @param string
 * @returns {*}
 */
export const toCamelCase = (string) => {
  return string.replace(/^([A-Z])|[\s-_]+(\w)/g, (match, p1, p2) =>
    p2 ? p2.toUpperCase() : p1.toLowerCase(),
  );
};

export const toPascalCase = (string) => {
  const camelCase = toCamelCase(string);

  return camelCase.charAt(0).toUpperCase() + camelCase.slice(1);
};

export const optimizePath = function (path) {
  let transformed = svgpath(path).rel().round(3).toString();

  return svgParse(transformed)
    .map(function (a) {
      return a.join(' ');
    })
    .join('');
};

const CLOSE_PATH_EPSILON = 0.001;

// Outline icons must not contain the closepath command. `z` draws a straight
// line back to the subpath start, so it can only be dropped when the path
// already ends there — otherwise it is replaced with an explicit line to keep
// the geometry identical (with round caps/joins both render the same).
export const removeClosePath = (d) => {
  // `segments` is not part of svgpath's public typings
  /** @type {ReturnType<typeof svgpath> & { segments: any[][] }} */
  const path = /** @type {any} */ (svgpath(d).abs().unshort());

  let cx = 0,
    cy = 0,
    sx = 0,
    sy = 0;
  const segments = [];

  path.segments.forEach((segment) => {
    const [command, ...args] = segment;

    if (command === 'Z') {
      if (Math.abs(cx - sx) > CLOSE_PATH_EPSILON || Math.abs(cy - sy) > CLOSE_PATH_EPSILON) {
        segments.push(['L', sx, sy]);
      }
      cx = sx;
      cy = sy;
      return;
    }

    if (command === 'M') {
      sx = args[0];
      sy = args[1];
    }

    if (command === 'H') {
      cx = args[0];
    } else if (command === 'V') {
      cy = args[0];
    } else {
      cx = args[args.length - 2];
      cy = args[args.length - 1];
    }

    segments.push(segment);
  });

  path.segments = segments;
  return path.toString();
};

/**
 * Keep the fill of the small dots. In the source files a dot is a `<circle>`
 * with `r` of at most 1 that has a black fill. The import strips every colour,
 * and once the parent's `fill="none"` is gone svgo drops a black fill as the
 * default, so the dot would end up as a hollow ring. The dots are the only
 * elements that keep a fill in outline icons; every other fill is removed.
 */
export const convertDotFills = (data) => {
  return data
    .replace(/<circle\b([^>]*?)\s*\/>/g, (match, attrs) => {
      const r = attrs.match(/\sr="([^"]+)"/);
      const fill = attrs.match(/\sfill="([^"]+)"/);

      if (r && fill && Number(r[1]) <= 1 && fill[1] !== 'none') {
        return `<circle${attrs.replace(/\sfill="[^"]+"/, '')} fill="currentColor" />`;
      }

      return match;
    })
    .replace(/\sfill="(#000000|#000|black)"/gi, '');
};

export const optimizeSVG = (data) => {
  return optimize(data, {
    js2svg: {
      indent: 2,
      pretty: true,
    },
    plugins: [
      {
        name: 'preset-default',
        params: {
          overrides: {
            mergePaths: false,
            // never turn a trailing line back into a closepath — outline
            // icons must not contain `z` (see removeClosePath above)
            convertPathData: {
              convertToZ: false,
            },
          },
        },
      },
    ],
  }).data;
};

export const asyncForEach = async (array, callback) => {
  for (let index = 0; index < array.length; index++) {
    await callback(array[index], index, array);
  }
};

export const isRsvgConvertAvailable = () => {
  try {
    execSync('command -v rsvg-convert', { stdio: 'ignore' });
    return true;
  } catch {
    return false;
  }
};

// librsvg cannot render images larger than this on either side
const MAX_IMAGE_SIZE = 32767;

/**
 * Render an SVG file to PNG at 2x (and 4x when `retina` is set)
 *
 * @param filePath path of the SVG file
 * @param retina
 * @param height height of the SVG; when given, the zoom is lowered as needed to
 *   keep the image within the librsvg size limit
 */
export const createScreenshot = (filePath, retina = true, height = 0) => {
  if (!isRsvgConvertAvailable()) {
    console.log(`\nWarning: rsvg-convert not found. Skipping screenshot of ${filePath}.`);
    return;
  }

  const convert = (maxZoom, suffix) => {
    const zoom = String(height ? Math.min(maxZoom, (MAX_IMAGE_SIZE - 1) / height) : maxZoom);

    execFileSync('rsvg-convert', [
      '-x',
      zoom,
      '-y',
      zoom,
      filePath,
      '-o',
      filePath.replace('.svg', `${suffix}.png`),
    ]);
  };

  convert(2, '');

  if (retina) {
    convert(4, '@2x');
  }
};

export const createSvgSymbol = (svg, name, stroke) => {
  return svg
    .replace('<svg', `<symbol id="${name}"`)
    .replace(' width="24" height="24"', '')
    .replace(' stroke-width="2"', ` stroke-width="${stroke}"`)
    .replace('</svg>', '</symbol>')
    .replace(/\n\s+/g, ' ')
    .replace(/<!--(.*?)-->/gis, '')
    .trim();
};

const escapeXml = (text) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/**
 * Render icons into a single SVG (and PNG) grid
 *
 * @param files paths of the icons, in the order they are drawn
 * @param destFile path of the SVG file
 * @param options `getGroup` returns the group name of a file; when set, icons
 *   are split into alphabetical groups, each under its own heading
 */
export const generateIconsPreview = async function (
  files,
  destFile,
  {
    columnsCount = 19,
    paddingOuter = 7,
    color = '#354052',
    background = '#fff',
    png = true,
    stroke = 2,
    retina = true,
    getGroup = undefined,
  } = {},
) {
  const padding = 20,
    iconSize = 24,
    step = iconSize + padding,
    headingHeight = 40,
    groupGap = 24;

  const groups = new Map();
  files.forEach((file) => {
    const group = getGroup ? getGroup(file) : '';
    groups.set(group, [...(groups.get(group) ?? []), file]);
  });

  const width = columnsCount * step + 2 * paddingOuter - padding;

  let svgContentSymbols = '',
    svgContentIcons = '',
    y = paddingOuter;

  [...groups]
    .sort(([a], [b]) => a.localeCompare(b))
    .forEach(([group, groupFiles], groupIndex) => {
      if (getGroup) {
        y += groupIndex > 0 ? groupGap : 0;
        svgContentIcons += `\t<text x="${paddingOuter}" y="${y + 18}" fill="currentColor" font-family="Inter, Helvetica, Arial, sans-serif" font-size="18" font-weight="600">${escapeXml(group)}<tspan dx="8" font-size="14" font-weight="400" fill-opacity=".6">${groupFiles.length}</tspan></text>\n`;
        y += headingHeight;
      }

      groupFiles.forEach((file, i) => {
        const name = file.replace(/^(.*)\/([^/]+)\/([^.]+).svg$/g, '$2-$3');
        const x = paddingOuter + (i % columnsCount) * step;
        const iconY = y + Math.floor(i / columnsCount) * step;

        svgContentSymbols += `\t${createSvgSymbol(readFileSync(file, 'utf-8'), name, stroke)}\n`;
        svgContentIcons += `\t<use xlink:href="#${name}" x="${x}" y="${iconY}" width="${iconSize}" height="${iconSize}" />\n`;
      });

      y += Math.ceil(groupFiles.length / columnsCount) * step - padding;
    });

  const height = y + paddingOuter;

  const svgContent = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" style="color: ${color}"><rect x="0" y="0" width="${width}" height="${height}" fill="${background}"></rect>\n${svgContentSymbols}\n${svgContentIcons}\n</svg>`;

  console.log(destFile);

  writeFileSync(destFile, svgContent);

  if (png) {
    await createScreenshot(destFile, retina, height);
  }
};

export const printChangelog = function (newIcons, modifiedIcons, renamedIcons, pretty = false) {
  const plural = (items) => (items.length > 1 ? 's' : '');
  const list = (items) => items.map((icon) => `\`${icon}\``).join(', ');

  if (newIcons.length > 0) {
    if (pretty) {
      console.log(`### ${newIcons.length} new icon${plural(newIcons)}:\n`);

      newIcons.forEach((icon) => {
        console.log(`- \`${icon}\``);
      });
    } else {
      console.log(`${newIcons.length} new icon${plural(newIcons)}: ${list(newIcons)}`);
    }

    console.log('');
  }

  if (modifiedIcons.length > 0) {
    console.log(`Fixed icon${plural(modifiedIcons)}: ${list(modifiedIcons)}`);
    console.log('');
  }

  if (renamedIcons.length > 0) {
    console.log(`Renamed icons: `);

    renamedIcons.forEach(([from, to]) => {
      console.log(`- \`${from}\` renamed to \`${to}\``);
    });
  }

  console.log('');
};

export const convertIconsToImages = async (dir, extension, size = 240) => {
  if (!isRsvgConvertAvailable()) {
    console.log(`\nWarning: rsvg-convert not found. Skipping ${extension} conversion.`);
    return;
  }

  const jobs = [];
  for (const [type, icons] of Object.entries(getAllIcons())) {
    mkdirSync(path.join(dir, type), { recursive: true });

    for (const icon of icons) {
      jobs.push({ src: icon.path, dest: path.join(dir, type, `${icon.name}.${extension}`) });
    }
  }

  // Each conversion is a separate `rsvg-convert` process, so run as many at a
  // time as there are CPUs instead of one after another.
  let next = 0;
  const worker = async () => {
    while (next < jobs.length) {
      const { src, dest } = jobs[next++];

      try {
        await execFileAsync('rsvg-convert', ['-f', extension, '-h', String(size), src, '-o', dest]);
      } catch (error) {
        // stop the other workers from starting new conversions
        next = jobs.length;
        throw error;
      }
    }
  };

  await Promise.all(
    Array.from({ length: Math.min(availableParallelism(), jobs.length) }, () => worker()),
  );

  // Old icon names keep their file: a copy of the image of the renamed icon
  for (const [type, aliases] of Object.entries(getAliases(true))) {
    for (const [from, to] of Object.entries(aliases)) {
      copyFileSync(
        path.join(dir, type, `${to}.${extension}`),
        path.join(dir, type, `${from}.${extension}`),
      );
    }
  }
};

export const getMaxUnicode = () => {
  const files = globSync(path.join(ICONS_SRC_DIR, '**/*.svg'));
  let maxUnicode = 0;

  files.forEach((file) => {
    const match = readFileSync(file, 'utf-8').match(/unicode: "([a-f0-9.]+)"/i);
    const unicode = match ? parseInt(match[1], 16) : 0;

    if (unicode) {
      maxUnicode = Math.max(maxUnicode, unicode);
    }
  });

  console.log(`Max unicode: ${maxUnicode}`);

  return maxUnicode;
};
