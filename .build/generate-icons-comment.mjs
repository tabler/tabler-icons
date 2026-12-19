import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { getPreviewUrl } from '../api/icon-preview.mjs';
import { ICONS_SRC_DIR, parseMatter } from './helpers.mjs';

const ICON_PATH = /^icons\/((outline|filled)\/([a-z0-9-]+)\.svg)$/;
const FALLBACK_SIZE = 160;

export const MAX_ICONS = 40;

// GitHub rejects comments over 65,536 characters, this leaves room for the footer
const MAX_LENGTH = 65000;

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

/** Preview card, or the plain files for icons that can't be drawn on one */
const preview = (icon, { headUrl, baseUrl, getSvg }) => {
  const { name, type, path, previous } = icon;
  const url = getPreviewUrl({ name, type, ...getSvg(icon) });
  if (url) {
    return `<img src="${url.replaceAll('&', '&amp;')}" alt="${name} (${previous ? 'changed' : 'added'})" />`;
  }

  return [
    previous && image(`${baseUrl}/${previous.path}`, FALLBACK_SIZE, `${previous.name} before`),
    image(`${headUrl}/${path}`, FALLBACK_SIZE, name),
  ]
    .filter(Boolean)
    .join(' ');
};

const caption = (icon, { getMeta }) => {
  const { name, path, type, previous } = icon;
  if (previous) {
    return previous.path === path ? `\`${name}.svg\`` : `\`${previous.path}\` → \`${path}\``;
  }
  if (type === 'filled') return `\`${name}.svg\``;

  const { category, tags } = getMeta(icon);
  return [
    `\`${name}.svg\``,
    category || '❌ No category',
    (tags || []).join(', ') || '❌ No tags',
  ].join(' · ');
};

const count = (icons, adjective) =>
  `**${icons.length}** ${adjective} icon${icons.length === 1 ? '' : 's'}`;

/** Markdown comment with the icons of a PR, empty when there is nothing to show */
export const renderComment = ({ added, changed }, options) => {
  const total = added.length + changed.length;
  if (total === 0) return '';

  const summary = [
    added.length && count(added, 'new'),
    changed.length && count(changed, 'changed'),
  ].filter(Boolean);
  const header = `## 📦 Icons in this PR\n\nThis PR has ${summary.join(' and ')}.`;

  // Changed icons go first: they affect everyone who already uses them
  const blocks = [];
  let length = header.length;
  for (const icon of [...changed, ...added]) {
    const block = `${caption(icon, options)}\n\n${preview(icon, options)}`;
    if (blocks.length === MAX_ICONS || length + block.length > MAX_LENGTH) break;
    blocks.push(block);
    length += block.length + 2;
  }

  const footer = blocks.length < total && `Showing the first ${blocks.length} of ${total} icons.`;

  return [header, ...blocks, footer].filter(Boolean).join('\n\n');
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

  const getSvg = ({ path, previous }) => ({
    svg: readFileSync(join(ICONS_SRC_DIR, path), 'utf-8'),
    previousSvg: previous && git('show', `${base}:icons/${previous.path}`),
  });

  const comment = renderComment(
    {
      added,
      // Most edits only touch the tags or the category, there is nothing to see there
      changed: changed.filter((icon) => {
        const { svg, previousSvg } = getSvg(icon);
        return !isSameDrawing(previousSvg, svg);
      }),
    },
    {
      headUrl: `https://raw.githubusercontent.com/${PR_REPO}/${head}/icons`,
      baseUrl: `https://raw.githubusercontent.com/${GITHUB_REPOSITORY}/${base}/icons`,
      getMeta: ({ path }) => parseMatter(join(ICONS_SRC_DIR, path)).data,
      getSvg,
    },
  );

  if (comment) console.log(comment);
};

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main();
}
