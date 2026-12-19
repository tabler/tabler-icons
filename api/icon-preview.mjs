/**
 * Vercel function that draws the preview image shown in pull request comments
 * (see `.build/generate-icons-comment.mjs`).
 *
 * The image is drawn only from its URL, which carries the path data of the
 * icon. Nothing is fetched or stored, so it also works for icons that exist
 * only in a fork. Path data is the only thing taken from an icon and it is
 * validated, so the endpoint can't be used to serve someone else's markup.
 */

const PREVIEW_URL = 'https://tabler-icons.vercel.app/api/icon-preview';

// Long URLs are rejected on the way through GitHub's image proxy
const MAX_URL_LENGTH = 8000;

const NAME = /^[a-z0-9-]{1,80}$/;
const PATH_DATA = /^[MmZzLlHhVvCcSsQqTtAaEe0-9 ,.+-]+$/;
const TYPES = ['outline', 'filled'];

// Marks a path of an outline icon that is filled, like a dot
const FILLED = '*';

/** Path data of an icon file, or null when it has anything else than paths */
export const getPaths = (svg) => {
  const body = svg.replace(/<!--[\s\S]*?-->/g, '');
  const tags = [...body.matchAll(/<([a-zA-Z]+)([^>]*)>/g)].filter(([, tag]) => tag !== 'svg');
  const paths = tags.map(([, tag, attributes]) => {
    const d = tag === 'path' && /\sd="([^"]+)"/.exec(attributes)?.[1].replace(/\s+/g, ' ');
    if (!d || !PATH_DATA.test(d)) return null;
    return { d, filled: /\sfill="currentColor"/.test(attributes) };
  });

  return paths.length > 0 && paths.every(Boolean) ? paths : null;
};

const encode = (paths) =>
  Buffer.from(paths.map(({ d, filled }) => (filled ? FILLED : '') + d).join('|')).toString(
    'base64url',
  );

const decode = (value) => {
  const paths = Buffer.from(value, 'base64url')
    .toString('utf-8')
    .split('|')
    .map((path) => {
      const filled = path.startsWith(FILLED);
      return { d: filled ? path.slice(1) : path, filled };
    });

  return paths.every(({ d }) => PATH_DATA.test(d)) ? paths : null;
};

/**
 * URL of the preview, or null when the icon can't be put in a URL
 *
 * @param {{ name: string, type: string, svg: string, previousSvg?: string }} icon
 */
export const getPreviewUrl = ({ name, type, svg, previousSvg }) => {
  const paths = getPaths(svg);
  const previousPaths = previousSvg ? getPaths(previousSvg) : [];
  if (!paths || !previousPaths) return null;

  const params = new URLSearchParams({ name, type, icon: encode(paths) });
  if (previousSvg) params.set('previous', encode(previousPaths));

  const url = `${PREVIEW_URL}?${params}`;
  return url.length <= MAX_URL_LENGTH ? url : null;
};

// Fits a GitHub comment without scaling, so the small sizes stay true to size
const WIDTH = 776;
const TILE = 170;
const GAP = 16;
const PADDING = 24;
const TILE_TOP = 64;
const SIZES = [16, 20, 24, 32, 48, 64];
const STROKES = [1, 1.5, 2];

const STYLE = `
  svg { --bg: #fff; --tile: #f6f8fa; --line: #d1d9e0; --grid: #e4e8ec; --text: #1f2328; --muted: #59636e; --added: #1a7f37; --removed: #d1242f; --accent: #0969da }
  @media (prefers-color-scheme: dark) {
    svg { --bg: #151b23; --tile: #0d1117; --line: #3d444d; --grid: #21262d; --text: #f0f6fc; --muted: #9198a1; --added: #3fb950; --removed: #f85149; --accent: #4493f8 }
  }
  text { font: 12px ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Helvetica, Arial, sans-serif; fill: var(--muted) }
  .name { font: 600 20px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; fill: var(--text) }
  .status { font-size: 14px; font-weight: 600 }`;

const drawIcon = (paths, type, color, strokeWidth = 2) => {
  const body = paths
    .map(({ d, filled }) => `<path d="${d}"${filled ? ` fill="${color}"` : ''}/>`)
    .join('');

  return type === 'filled'
    ? `<g fill="${color}">${body}</g>`
    : `<g fill="none" stroke="${color}" stroke-width="${strokeWidth}" stroke-linecap="round" stroke-linejoin="round">${body}</g>`;
};

const drawGrid = () => {
  const lines = Array.from({ length: 23 }, (_, i) => `M${i + 1} 0v24M0 ${i + 1}h24`).join('');

  return [
    `<path d="${lines}" stroke="var(--grid)" stroke-width=".06"/>`,
    `<path d="M12 0v24M0 12h24" stroke="var(--line)" stroke-width=".1"/>`,
    // Icons keep 2px of padding, up to the outer edge of the stroke
    `<rect x="2" y="2" width="20" height="20" fill="none" stroke="var(--accent)" stroke-width=".08" stroke-dasharray=".4 .3"/>`,
  ].join('');
};

/** The line of every path with a dot on each of its points */
const drawXray = (paths, type) =>
  [
    `<g opacity=".25">${drawIcon(paths, type, 'var(--text)')}</g>`,
    `<g fill="none" stroke="var(--accent)" stroke-width=".16" marker-start="url(#point)" marker-mid="url(#point)" marker-end="url(#point)">`,
    ...paths.map(({ d }) => `<path d="${d}"/>`),
    `</g>`,
  ].join('');

/** What both versions share in gray, with the added and removed parts on top */
const drawDiff = (paths, previousPaths, type) => {
  const mask = (id, hidden) =>
    `<mask id="${id}" maskUnits="userSpaceOnUse" x="0" y="0" width="24" height="24"><rect width="24" height="24" fill="#fff"/>${drawIcon(hidden, type, '#000')}</mask>`;

  return [
    mask('added', previousPaths),
    mask('removed', paths),
    `<g opacity=".25">${drawIcon(paths, type, 'var(--text)')}</g>`,
    `<g mask="url(#removed)">${drawIcon(previousPaths, type, 'var(--removed)')}</g>`,
    `<g mask="url(#added)">${drawIcon(paths, type, 'var(--added)')}</g>`,
  ].join('');
};

/** Icons in a row, standing on the same line, each with a label under it */
const drawRow = (items, x, y, height) => {
  let left = x;

  return items
    .map(({ size, label, icon }) => {
      const width = Math.max(size, 28);
      const center = left + width / 2;
      left += width + 14;

      return [
        `<g transform="translate(${center - size / 2} ${y + height - size}) scale(${size / 24})">${icon}</g>`,
        `<text x="${center}" y="${y + height + 18}" text-anchor="middle">${label}</text>`,
      ].join('');
    })
    .join('');
};

/** Preview card of an icon. With `previousPaths` it compares the two versions. */
export const renderPreview = ({ name, type, paths, previousPaths }) => {
  const icon = drawIcon(paths, type, 'var(--text)');
  const tiles = previousPaths
    ? [
        ['Before', drawGrid() + drawIcon(previousPaths, type, 'var(--text)')],
        ['After', drawGrid() + icon],
        ['Diff', drawGrid() + drawDiff(paths, previousPaths, type)],
        ['X-ray', drawGrid() + drawXray(paths, type)],
      ]
    : [
        ['Icon', drawGrid() + icon],
        ['X-ray', drawGrid() + drawXray(paths, type)],
      ];

  // Four tiles take the whole width, so the rows go under them
  const isWide = tiles.length > 2;
  const rowsLeft = isWide ? PADDING : 454;
  const rowsTop = isWide ? TILE_TOP + TILE + 40 : TILE_TOP;
  const height = (isWide ? rowsTop + 64 : TILE_TOP + TILE) + 18 + PADDING;

  const sizes = SIZES.map((size) => ({ size, label: size, icon }));
  const strokes = STROKES.map((stroke) => ({
    size: 48,
    label: `stroke ${stroke}`,
    icon: drawIcon(paths, type, 'var(--text)', stroke),
  }));
  const [status, statusColor] = previousPaths
    ? ['Changed', 'var(--accent)']
    : ['Added', 'var(--added)'];

  return [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH}" height="${height}" viewBox="0 0 ${WIDTH} ${height}" role="img" aria-label="${name} (${status.toLowerCase()})">`,
    `<style>${STYLE}</style>`,
    `<defs><marker id="point" markerUnits="userSpaceOnUse" markerWidth="1" markerHeight="1" refX=".5" refY=".5"><circle cx=".5" cy=".5" r=".3" fill="var(--bg)" stroke="var(--accent)" stroke-width=".16"/></marker></defs>`,
    `<rect x=".5" y=".5" width="${WIDTH - 1}" height="${height - 1}" rx="12" fill="var(--bg)" stroke="var(--line)"/>`,
    `<text class="name" x="${PADDING}" y="42">${name}</text>`,
    `<text class="status" x="${WIDTH - PADDING}" y="41" text-anchor="end" style="fill: ${statusColor}">${status} · ${type}</text>`,
    ...tiles.map(([label, content], i) => {
      const x = PADDING + i * (TILE + GAP);
      return [
        `<rect x="${x}" y="${TILE_TOP}" width="${TILE}" height="${TILE}" rx="8" fill="var(--tile)"/>`,
        `<svg x="${x}" y="${TILE_TOP}" width="${TILE}" height="${TILE}" viewBox="0 0 24 24">${content}</svg>`,
        `<text x="${x + TILE / 2}" y="${TILE_TOP + TILE + 18}" text-anchor="middle">${label}</text>`,
      ].join('');
    }),
    drawRow(sizes, rowsLeft, rowsTop, 64),
    // Filled icons have no stroke to change
    type === 'outline'
      ? isWide
        ? drawRow(strokes, rowsLeft + 420, rowsTop, 64)
        : drawRow(strokes, rowsLeft, rowsTop + 104, 48)
      : '',
    `</svg>`,
  ].join('');
};

export const GET = (request) => {
  const params = new URL(request.url, PREVIEW_URL).searchParams;
  const name = params.get('name') ?? '';
  const type = params.get('type') ?? '';
  const paths = decode(params.get('icon') ?? '');
  const previous = params.get('previous');
  const previousPaths = previous === null ? undefined : decode(previous);

  if (!NAME.test(name) || !TYPES.includes(type) || !paths || previousPaths === null) {
    return new Response('Invalid icon', { status: 400 });
  }

  return new Response(renderPreview({ name, type, paths, previousPaths }), {
    headers: {
      'Content-Type': 'image/svg+xml; charset=utf-8',
      'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'",
      'X-Content-Type-Options': 'nosniff',
      // The same URL always gives the same icon. Kept to a day, so that changes
      // to the card itself show up too.
      'Cache-Control': 'public, max-age=86400',
    },
  });
};
