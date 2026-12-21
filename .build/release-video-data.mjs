// Data for the release video (.build/release-video/index.html): which icons a
// release added, and whether they form a family worth its own scene.
import { readFileSync } from 'fs';

const ELEMENT = /<(path|circle|rect|line|polyline|polygon|ellipse)\b([^>]*?)\s*\/>/g;

/**
 * The drawable elements of an icon file, as markup strings, in source order.
 *
 * @param {string} svg
 * @returns {string[]}
 */
export const svgElements = (svg) =>
  [...svg.replace(/<!--[\s\S]*?-->/, '').matchAll(ELEMENT)].map((m) => `<${m[1]}${m[2]} />`);

/** Longest list of elements every list ends with. */
const commonTail = (lists) => {
  const tail = [];
  for (let i = 1; lists.every((l) => l.length >= i); i++) {
    const el = lists[0][lists[0].length - i];
    if (!lists.every((l) => l[l.length - i] === el)) break;
    tail.unshift(el);
  }
  return tail;
};

/**
 * The largest family among new outline icons: at least `minSize` icons named
 * `<base>-<suffix>` whose `<base>` icon exists and which all end with the same
 * elements (the badge, e.g. the "AI" letters of `robot-ai`). Returns null when
 * there is none.
 *
 * @param {{ name: string, elements: string[] }[]} newIcons new outline icons
 * @param {(name: string) => string[] | null} baseElements elements of an existing outline icon, or null
 * @param {number} [minSize]
 */
export const findFamily = (newIcons, baseElements, minSize = 3) => {
  const bySuffix = new Map();
  for (const icon of newIcons) {
    const dash = icon.name.lastIndexOf('-');
    if (dash < 1) continue;
    const base = icon.name.slice(0, dash);
    const suffix = icon.name.slice(dash + 1);
    const baseEls = baseElements(base);
    if (!baseEls) continue;
    if (!bySuffix.has(suffix)) bySuffix.set(suffix, []);
    bySuffix.get(suffix).push({ ...icon, base: baseEls });
  }

  let best = null;
  for (const [suffix, members] of bySuffix) {
    if (members.length < minSize) continue;
    const badge = commonTail(members.map((m) => m.elements));
    // A badge has to leave a body behind, or the members are just the same icon.
    if (!badge.length || members.some((m) => m.elements.length === badge.length)) continue;
    if (!best || members.length > best.members.length) {
      best = { suffix, badgeSize: badge.length, members, spotlight: members[0].name };
    }
  }
  return best;
};

/**
 * Everything the video page needs for one release.
 *
 * @param {object} options
 * @param {string} options.version e.g. `3.60.0`
 * @param {{ outline: object[], filled: object[] }} options.allIcons from getAllIcons()
 * @param {object[]} options.released from getIconsReleasedIn(version)
 * @param {string} [options.spotlight] family member shown big, defaults to the first
 */
/**
 * Whether an icon's `version` frontmatter (`3.49`) was released by `version`
 * (`3.60.0`). Icons without one are not released yet.
 *
 * @param {string} iconVersion
 * @param {string} version
 */
export const releasedBy = (iconVersion, version) => {
  if (!iconVersion) return false;
  const [a, b] = iconVersion.split('.').map(Number);
  const [x, y] = version.split('.').map(Number);
  return a < x || (a === x && b <= y);
};

export const releaseVideoData = ({ version, allIcons, released, spotlight }) => {
  const read = (icon) => svgElements(readFileSync(icon.path, 'utf-8'));
  const outlineByName = new Map(allIcons.outline.map((i) => [i.name, i]));
  const releasedNames = new Set(released.map((i) => `${i.type}/${i.name}`));

  const icons = released
    .map((icon) => ({ name: icon.name, type: icon.type, elements: read(icon) }))
    .sort((a, b) =>
      a.type === b.type ? a.name.localeCompare(b.name) : a.type === 'outline' ? -1 : 1,
    );

  const family = findFamily(
    icons.filter((i) => i.type === 'outline'),
    (name) => {
      const icon = outlineByName.get(name);
      return icon && !releasedNames.has(`outline/${name}`) ? read(icon) : null;
    },
  );

  if (family) {
    const pick = family.members.findIndex((m) => m.name === spotlight);
    if (spotlight && pick < 0) {
      throw new Error(`--spotlight ${spotlight} is not in the ${family.suffix} family`);
    }
    family.spotlight = family.members[Math.max(pick, 0)].name;
  }

  const inFamily = new Set(family ? family.members.map((m) => m.name) : []);
  const ordered = [
    ...icons.filter((i) => inFamily.has(i.name) && i.type === 'outline'),
    ...icons.filter((i) => !(inFamily.has(i.name) && i.type === 'outline')),
  ];

  return {
    version,
    short: version.replace(/\.0$/, ''),
    total: [...allIcons.outline, ...allIcons.filled].filter((i) => releasedBy(i.version, version))
      .length,
    counts: {
      outline: icons.filter((i) => i.type === 'outline').length,
      filled: icons.filter((i) => i.type === 'filled').length,
    },
    icons: ordered,
    family,
    rest: ordered.filter((i) => !(inFamily.has(i.name) && i.type === 'outline')),
  };
};
