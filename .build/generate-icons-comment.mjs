import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ICONS_SRC_DIR, parseMatter } from './helpers.mjs';

const ICON_PATH = /^icons\/((outline|filled)\/([a-z0-9-]+)\.svg)$/;
const PREVIEW_SIZE = 240;
const CHANGED_PREVIEW_SIZE = 160;
const SMALL_SIZES = [16, 24, 32, 48];

// GitHub rejects comments over 65,536 characters, so big PRs only show the first icons
export const MAX_ICONS = 40;

const git = (...args) =>
  execFileSync('git', args, { encoding: 'utf-8', maxBuffer: 64 * 1024 * 1024 });

const parseIconPath = (filePath) => {
  const match = ICON_PATH.exec(filePath);
  return match && { path: match[1], type: match[2], name: match[3] };
};

/**
 * Icons from the output of `git diff --name-status`. Modified and renamed icons
 * also get the `previous` icon, which is how they looked before the PR.
 */
export const parseDiff = (output) => {
  const added = [];
  const changed = [];

  for (const line of output.split('\n')) {
    const [status, ...paths] = line.split('\t');
    const icon = parseIconPath(paths.at(-1));
    if (!icon) continue;

    if (status === 'A') {
      added.push(icon);
    } else if (status === 'M' || status.startsWith('R')) {
      const previous = parseIconPath(paths[0]);
      if (previous) changed.push({ ...icon, previous });
      else added.push(icon);
    }
  }

  return { added, changed };
};

/** Whether two icon files draw the same thing, whatever their tags or formatting */
export const isSameDrawing = (a, b) => {
  const normalize = (svg) => svg.replace(/<!--[\s\S]*?-->/g, '').replace(/\s+/g, '');
  return normalize(a) === normalize(b);
};

const image = (url, size, alt) =>
  `<img src="${url}" width="${size}" height="${size}" alt="${alt}" />`;

const smallImages = (url, name) =>
  SMALL_SIZES.map((size) => image(url, size, `${name} ${size}px`)).join(' ');

const table = (header, rows) =>
  [header, header.map(() => '---'), ...rows].map((cells) => `| ${cells.join(' | ')} |`).join('\n');

const sizesHeader = `${SMALL_SIZES.join(' / ')} px`;
const typeNames = { outline: 'Outline', filled: 'Filled' };

const addedTable = (icons, type, { headUrl, getMeta }) => {
  const isOutline = type === 'outline';

  return table(
    ['Icon', sizesHeader, 'Name', ...(isOutline ? ['Category', 'Tags'] : [])],
    icons.map((icon) => {
      const url = `${headUrl}/${icon.path}`;
      const cells = [
        image(url, PREVIEW_SIZE, icon.name),
        smallImages(url, icon.name),
        `\`${icon.name}.svg\``,
      ];
      if (isOutline) {
        const { category, tags } = getMeta(icon);
        cells.push(category || '❌ No category', (tags || []).join(', ') || '❌ No tags');
      }
      return cells;
    }),
  );
};

const changedTable = (icons, { headUrl, baseUrl }) =>
  table(
    ['Before', 'After', `After, ${sizesHeader}`, 'Name'],
    icons.map(({ path, name, previous }) => [
      image(`${baseUrl}/${previous.path}`, CHANGED_PREVIEW_SIZE, `${previous.name} before`),
      image(`${headUrl}/${path}`, CHANGED_PREVIEW_SIZE, `${name} after`),
      smallImages(`${headUrl}/${path}`, name),
      previous.path === path ? `\`${name}.svg\`` : `\`${previous.path}\` → \`${path}\``,
    ]),
  );

const count = (icons, adjective) =>
  `**${icons.length}** ${adjective} icon${icons.length === 1 ? '' : 's'}`;

/** Markdown comment with the icons of a PR, empty when there is nothing to show */
export const renderComment = ({ added, changed }, options) => {
  const total = added.length + changed.length;
  if (total === 0) return '';

  // Changed icons go first: they affect everyone who already uses them
  const shownChanged = changed.slice(0, MAX_ICONS);
  const shownAdded = added.slice(0, MAX_ICONS - shownChanged.length);

  const summary = [
    added.length && count(added, 'new'),
    changed.length && count(changed, 'changed'),
  ].filter(Boolean);
  const blocks = [`## 📦 Icons in this PR`, `This PR has ${summary.join(' and ')}.`];

  const addSection = (title, icons, renderTable) => {
    for (const type of ['outline', 'filled']) {
      const typeIcons = icons.filter((icon) => icon.type === type);
      if (typeIcons.length === 0) continue;
      blocks.push(
        `### ${title} ${typeNames[type]} Icons (${typeIcons.length})`,
        renderTable(typeIcons, type),
      );
    }
  };

  addSection('Changed', shownChanged, (icons) => changedTable(icons, options));
  addSection('Added', shownAdded, (icons, type) => addedTable(icons, type, options));

  if (total > MAX_ICONS) {
    blocks.push(`Showing the first ${MAX_ICONS} of ${total} icons.`);
  }

  return blocks.join('\n\n');
};

const main = () => {
  const {
    BASE_SHA,
    BASE_REF,
    GITHUB_REPOSITORY = 'tabler/tabler-icons',
    PR_REPO = GITHUB_REPOSITORY,
    PR_SHA,
  } = process.env;

  // Compare with the commit the PR started from, so that icons changed on the
  // base branch in the meantime are left out
  const base = git('merge-base', BASE_SHA || BASE_REF || 'origin/main', 'HEAD').trim();
  const head = PR_SHA || git('rev-parse', 'HEAD').trim();
  const { added, changed } = parseDiff(
    git('diff', '--find-renames', '--name-status', base, 'HEAD', '--', 'icons'),
  );

  const comment = renderComment(
    {
      added,
      // Most edits only touch the tags or the category, there is nothing to see there
      changed: changed.filter(
        ({ path, previous }) =>
          !isSameDrawing(
            git('show', `${base}:icons/${previous.path}`),
            readFileSync(join(ICONS_SRC_DIR, path), 'utf-8'),
          ),
      ),
    },
    {
      headUrl: `https://raw.githubusercontent.com/${PR_REPO}/${head}/icons`,
      baseUrl: `https://raw.githubusercontent.com/${GITHUB_REPOSITORY}/${base}/icons`,
      getMeta: ({ path }) => parseMatter(join(ICONS_SRC_DIR, path)).data,
    },
  );

  if (comment) console.log(comment);
};

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main();
}
