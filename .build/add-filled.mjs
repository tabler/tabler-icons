/**
 * Generate filled versions of outline icons whose silhouette is made of
 * closed shapes (`pentagon-number-1` → `icons/filled/pentagon-number-1.svg`).
 *
 * The rules follow the hand-drawn filled icons:
 * - a closed shape becomes a solid shape grown by half the stroke width, so
 *   it covers exactly what the stroked outline covers (`circle` r=9 → r=10),
 * - an open stroke inside a shape is knocked out at full stroke width
 *   (the check in `circle-check`), a dot becomes a round hole (`dice-3`),
 * - a closed shape inside a shape is knocked out whole, stroke included
 *   (the lens in `camera`) — except glyphs (`number-0`, `letter-o`), which
 *   stay rings like in `circle-number-0`,
 * - anything inside a hole is solid again.
 *
 * Offsetting is done per curve, so lines stay lines and circular arcs stay
 * circular arcs — the output is plain path data, like the hand-drawn icons.
 * Paper.js booleans are only used when shapes overlap each other.
 *
 * Usage:
 *   node .build/add-filled.mjs pentagon-number-1 mood-wink
 *
 * Options:
 *   --force     overwrite icons that already exist in `icons/filled`
 *   --dry-run   print the SVGs instead of writing them
 *
 * Icons the rules cannot handle (strokes outside any closed shape, paths with
 * their own fill, self-crossing outlines) are reported and skipped. The
 * result is a starting point for review, not a replacement for it: where a
 * stroke splits a shape into fields, someone has to decide which is solid.
 *
 * `unicode` and `version` are added by `pnpm update` at release time.
 */
import { existsSync, readFileSync, writeFileSync } from 'fs';
import { join } from 'path';
import { pathToFileURL } from 'url';
import paper from 'paper';
import svgpath from 'svgpath';
import { ICONS_SRC_DIR, getArgvs } from './helpers.mjs';
import { optimizeSvgContent } from './optimize.mjs';

/** @typedef {{ x: number, y: number }} Pt */
/** @typedef {[Pt, Pt, Pt, Pt]} Cubic */
/**
 * One piece of an output contour: a line, a cubic or a circular arc
 * (`c` centre, `r` radius, `cw` clockwise on screen, `sweep` in radians).
 * @typedef {{ t: 'L' | 'C' | 'A', a: Pt, b: Pt, c1?: Pt, c2?: Pt, c?: Pt, r?: number, cw?: boolean, sweep?: number }} Seg
 */

paper.setup(new paper.Size(24, 24));

/** Half of the outline stroke width. */
const HALF = 1;

/** Subpaths whose ends are closer than this are treated as closed (`heart` ends 0.006 short). */
const CLOSE_GAP = 0.25;

/** Straight segments shorter than this at the end of a closed shape only patch up the closing. */
const TAIL_MAX_LENGTH = 0.05;

/** Open subpaths shorter than this are dots (`M9 9l.01 0`). */
const DOT_MAX_LENGTH = 0.05;

/**
 * Offset curves that miss each other by less than this at a joint are
 * snapped together. Source coordinates are rounded to 3 decimals, so
 * "tangent" joints are off by a fraction of a degree.
 */
const SNAP_GAP = 0.07;

/** At a concave corner the offset can swallow neighbouring pieces, but only short ones. */
const MAX_DROPPED_LENGTH = 3;

/** How far a cubic may stray from a circle and still be written as an arc. */
const ARC_TOLERANCE = 1e-3;

/** Glyphs keep their stroke when knocked out — a solid `0` would be a blob. */
const GLYPH_NAME = /(^|-)(number|letter)-/;

const add = (a, b) => ({ x: a.x + b.x, y: a.y + b.y });
const sub = (a, b) => ({ x: a.x - b.x, y: a.y - b.y });
const mul = (a, k) => ({ x: a.x * k, y: a.y * k });
const dot = (a, b) => a.x * b.x + a.y * b.y;
const cross = (a, b) => a.x * b.y - a.y * b.x;
const len = (a) => Math.hypot(a.x, a.y);
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const unit = (a) => mul(a, 1 / len(a));
const lerp = (a, b, t) => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });

/** @param {Cubic} p @param {number} t @returns {[Cubic, Cubic]} */
const splitCubic = (p, t) => {
  const a = lerp(p[0], p[1], t),
    b = lerp(p[1], p[2], t),
    c = lerp(p[2], p[3], t),
    d = lerp(a, b, t),
    e = lerp(b, c, t),
    f = lerp(d, e, t);
  return [
    [p[0], a, d, f],
    [f, e, c, p[3]],
  ];
};

/** @param {Cubic} p @param {number} t */
const pointAt = (p, t) => splitCubic(p, t)[0][3];

/** @param {Cubic} p */
const startTangent = (p) => {
  for (const q of [p[1], p[2], p[3]]) {
    const v = sub(q, p[0]);
    if (len(v) > 1e-9) return unit(v);
  }
  return { x: 1, y: 0 };
};

/** @param {Cubic} p */
const endTangent = (p) => {
  for (const q of [p[2], p[1], p[0]]) {
    const v = sub(p[3], q);
    if (len(v) > 1e-9) return unit(v);
  }
  return { x: 1, y: 0 };
};

/** @param {Cubic} p */
const isStraight = (p) => {
  const v = sub(p[3], p[0]),
    l = len(v);
  if (l < 1e-9) return true;
  return (
    Math.abs(cross(sub(p[1], p[0]), v)) / l < 1e-6 && Math.abs(cross(sub(p[2], p[0]), v)) / l < 1e-6
  );
};

/** @param {Cubic} p @returns {Cubic} */
const reverseCubic = (p) => [p[3], p[2], p[1], p[0]];

/**
 * Split a cubic until every piece turns by at most 46°, so that offsetting
 * it by moving its control polygon stays accurate. Circular arcs are left
 * whole: for them that offset is exact.
 * @param {Cubic} p
 * @returns {Cubic[]}
 */
const flattenTurn = (p, depth = 0) => {
  if (
    depth > 5 ||
    isStraight(p) ||
    circleOf(p) ||
    dot(startTangent(p), endTangent(p)) > Math.cos((46 * Math.PI) / 180)
  ) {
    return [p];
  }
  const [l, r] = splitCubic(p, 0.5);
  return [...flattenTurn(l, depth + 1), ...flattenTurn(r, depth + 1)];
};

/** Paper.js ignores the SVG rule that arc flags may be glued together (`0 00-7`). */
const toPaperPathData = (d) => svgpath(d).abs().toString();

const fmt = (n) => +n.toFixed(4);
const pt = (p) => `${fmt(p.x)} ${fmt(p.y)}`;

/** @param {Cubic[]} cubics */
const cubicsToPathData = (cubics, closed) =>
  `M${pt(cubics[0][0])}` +
  cubics.map((c) => `C${pt(c[1])} ${pt(c[2])} ${pt(c[3])}`).join('') +
  (closed ? 'z' : '');

/**
 * @typedef {{ kind: 'closed' | 'open' | 'dot', cubics: Cubic[], at?: Pt, path?: paper.Path, depth?: number, parent?: Subpath }} Subpath
 */

/**
 * Split path data into subpaths made of cubics and classify each as a closed
 * shape, an open stroke or a dot.
 * @param {string} d
 * @returns {Subpath[]}
 */
const parseSubpaths = (d) => {
  const compound = new paper.CompoundPath({ pathData: toPaperPathData(d), insert: false });
  /** @type {Subpath[]} */
  const result = [];

  for (const child of /** @type {paper.Path[]} */ (compound.children)) {
    /** @type {Cubic[]} */
    let cubics = child.curves
      .map((curve) => {
        const v = curve.values;
        return /** @type {Cubic} */ ([0, 2, 4, 6].map((i) => ({ x: v[i], y: v[i + 1] })));
      })
      .filter((p) => dist(p[0], p[3]) > 1e-9 || !isStraight(p));

    if (!cubics.length) {
      if (child.segments.length) {
        const p = child.firstSegment.point;
        result.push({ kind: 'dot', cubics: [], at: { x: p.x, y: p.y } });
      }
      continue;
    }

    const first = cubics[0][0];

    if (!child.closed && child.length < DOT_MAX_LENGTH) {
      result.push({ kind: 'dot', cubics: [], at: first });
      continue;
    }

    const closed = child.closed || dist(first, cubics[cubics.length - 1][3]) < CLOSE_GAP;

    if (closed) {
      // Outline icons have no closepath: a shape ends near its start, often
      // with a tiny extra segment that overshoots it (`hexagon` ends with
      // `h-.033`). Drop those and move the end onto the start.
      while (
        cubics.length > 1 &&
        isStraight(cubics[cubics.length - 1]) &&
        dist(cubics[cubics.length - 1][0], cubics[cubics.length - 1][3]) < TAIL_MAX_LENGTH
      ) {
        cubics.pop();
      }
      const last = cubics[cubics.length - 1];
      const shift = sub(first, last[3]);
      if (len(shift) > CLOSE_GAP) {
        cubics.push([last[3], last[3], first, first]);
      } else if (len(shift) > 1e-9) {
        if (isStraight(last)) {
          last[1] = last[0];
          last[2] = first;
        } else {
          last[2] = add(last[2], shift);
        }
        last[3] = first;
      }
    }

    cubics = cubics.flatMap((p) => flattenTurn(p));
    const path = new paper.Path({ pathData: cubicsToPathData(cubics, closed), insert: false });
    result.push({ kind: closed ? 'closed' : 'open', cubics, path });
  }

  return result;
};

/**
 * Move one cubic sideways by `HALF`. Circular arcs come out as exact arcs of
 * a bigger or smaller circle (the control polygon is scaled about the
 * centre); `null` when the arc is tighter than the offset and collapses.
 * @param {Cubic} p
 * @param {number} side +1 offsets to the left of the travel direction (up for a stroke going right)
 * @returns {Cubic | null}
 */
const offsetCubic = (p, side) => {
  const t0 = startTangent(p),
    t1 = endTangent(p);
  const a = add(p[0], mul({ x: side * t0.y, y: -side * t0.x }, HALF)),
    b = add(p[3], mul({ x: side * t1.y, y: -side * t1.x }, HALF));

  if (isStraight(p)) return [a, a, b, b];

  const chord = sub(p[3], p[0]),
    l = len(chord);
  const scale = l < 1e-9 ? 0 : dot(chord, sub(b, a)) / (l * l);
  // an arc as tight as the offset shrinks to its centre (the r=1 corners)
  if (Math.abs(scale) < 1e-3) {
    const centre = lerp(a, b, 0.5);
    return [centre, centre, centre, centre];
  }
  if (scale < 0) return null;

  return [a, add(a, mul(sub(p[1], p[0]), scale)), add(b, mul(sub(p[2], p[3]), scale)), b];
};

const arcSweep = (/** @type {Seg} */ s) => {
  const a0 = Math.atan2(s.a.y - s.c.y, s.a.x - s.c.x),
    a1 = Math.atan2(s.b.y - s.c.y, s.b.x - s.c.x);
  const d = s.cw ? a1 - a0 : a0 - a1;
  return ((d % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
};

/** @param {Cubic} p */
const toPaperCurvePath = (p) => {
  const path = new paper.Path({ insert: false });
  path.moveTo(new paper.Point(p[0]));
  path.cubicCurveTo(new paper.Point(p[1]), new paper.Point(p[2]), new paper.Point(p[3]));
  return path;
};

/**
 * Offset a closed loop of cubics to one side with round joins: smooth
 * joints are kept, corners that open up get an arc around the corner, corners
 * that close in are trimmed where the two offset curves cross.
 * @param {Cubic[]} loop
 * @param {number} side
 * @returns {Seg[]}
 */
const offsetLoop = (loop, side) => {
  const items = loop
    .map((orig) => ({
      orig,
      off: offsetCubic(orig, side),
      straight: isStraight(orig),
      /** @type {Seg | null} */ join: null,
      removed: false,
    }))
    .filter((item) => item.off);

  if (!items.length) throw new Error('shape collapses when offset');

  const alive = () => items.filter((item) => !item.removed);

  for (let i = 0; i < items.length && alive().length > 1; i++) {
    const A = items[i];
    if (A.removed) continue;

    const ring = alive();
    const at = ring.indexOf(A);
    const B = ring[(at + 1) % ring.length];
    const qa = A.off[3],
      qb = B.off[0];

    if (dist(qa, qb) < SNAP_GAP) {
      // lines give way, so that arcs stay exact arcs
      if (B.straight) B.off[0] = qa;
      else if (A.straight) A.off[3] = qb;
      else {
        B.off[1] = add(B.off[1], sub(qa, qb));
        B.off[0] = qa;
      }
      continue;
    }

    const corner = A.orig[3];
    const sameCorner = dist(corner, B.orig[0]) < 1e-6;
    const ta = endTangent(A.orig),
      tb = startTangent(B.orig);

    // the stroke end of an open path (a 180° turn) is a corner that opens up
    if (sameCorner && (dot(ta, tb) < -0.999 || side * cross(ta, tb) > 0)) {
      A.join = { t: 'A', a: qa, b: qb, c: corner, r: HALF, cw: side > 0 };
      continue;
    }

    // A corner that closes in: the offset curves cross and are trimmed
    // there. Short pieces next to the corner can lie entirely past the
    // crossing, so the search widens to their neighbours and drops them.
    let trimmed = false;
    search: for (let reach = 0; reach <= Math.min(8, ring.length - 2); reach++) {
      // nearly tangent curves can miss each other by a rounding error
      if (reach === 1 && sameCorner && dist(qa, qb) < 4 * SNAP_GAP) {
        if (B.straight) B.off[0] = qa;
        else if (A.straight) A.off[3] = qb;
        else {
          B.off[1] = add(B.off[1], sub(qa, qb));
          B.off[0] = qa;
        }
        trimmed = true;
        break;
      }

      for (let back = 0; back <= reach; back++) {
        const forward = reach - back;
        const P = ring[(at - back + ring.length) % ring.length],
          Q = ring[(at + 1 + forward) % ring.length];
        if (P === Q) continue;

        const dropped = [
          ...Array.from({ length: back }, (_, k) => ring[(at - k + ring.length) % ring.length]),
          ...Array.from({ length: forward }, (_, k) => ring[(at + 1 + k) % ring.length]),
        ];
        if (
          dropped.reduce((sum, item) => sum + dist(item.orig[0], item.orig[3]), 0) >
          MAX_DROPPED_LENGTH
        )
          continue;

        const hits = toPaperCurvePath(P.off).getIntersections(toPaperCurvePath(Q.off));
        if (!hits.length) continue;

        const hit = hits.reduce((best, h) =>
          1 - h.time + h.intersection.time < 1 - best.time + best.intersection.time ? h : best,
        );
        for (const item of dropped) item.removed = true;
        P.off = splitCubic(P.off, hit.time)[0];
        Q.off = splitCubic(Q.off, hit.intersection.time)[1];
        Q.off[0] = P.off[3];
        P.join = null;
        trimmed = true;
        break search;
      }
    }

    if (!trimmed) throw new Error(`offset curves do not meet at the concave corner ${pt(corner)}`);
  }

  /** @type {Seg[]} */
  const segs = [];
  for (const { off, join, straight } of alive()) {
    segs.push(
      straight
        ? { t: 'L', a: off[0], b: off[3] }
        : { t: 'C', a: off[0], c1: off[1], c2: off[2], b: off[3] },
    );
    if (join) segs.push(join);
  }
  return segs;
};

/**
 * The circle a cubic follows, if it is a circular arc. The centre comes from
 * the end tangents, which stay exact when Paper.js approximates an arc and
 * when that approximation is cut into pieces.
 * @param {Cubic} p
 * @returns {{ c: Pt, r: number, cw: boolean } | null}
 */
const circleOf = (p) => {
  const t0 = startTangent(p),
    t1 = endTangent(p);
  const n0 = { x: -t0.y, y: t0.x },
    n1 = { x: -t1.y, y: t1.x };
  const dn = sub(n0, n1),
    l2 = dot(dn, dn);
  if (l2 < 1e-8) return null;

  // p0 + k·n0 = p3 + k·n1
  const k = dot(sub(p[3], p[0]), dn) / l2;
  const r = Math.abs(k);
  if (r > 30 || r < 1e-3) return null;

  // an end moved by snapping shifts its estimate of the centre: take the
  // estimate the rest of the curve agrees with
  const c0 = add(p[0], mul(n0, k)),
    c1 = add(p[3], mul(n1, k));
  const tolerance = ARC_TOLERANCE + 3e-4 * r;
  const deviation = (c, ts) => Math.max(...ts.map((t) => Math.abs(dist(c, pointAt(p, t)) - r)));
  const c = [lerp(c0, c1, 0.5), c0, c1].find((c) => deviation(c, [0.25, 0.5, 0.75]) <= tolerance);
  if (!c || deviation(c, [0, 1]) > tolerance + SNAP_GAP) return null;

  // a single cubic never spans more than half a turn
  if (arcSweep({ t: 'A', a: p[0], b: p[3], c, r, cw: k > 0 }) > Math.PI + 0.1) return null;

  return { c, r, cw: k > 0 };
};

/** @param {Seg} s @returns {Seg} */
const cubicToArc = (s) => {
  const circle = circleOf([s.a, s.c1, s.c2, s.b]);
  return circle ? { t: 'A', a: s.a, b: s.b, ...circle } : s;
};

/** @param {Seg} p @param {Seg} q */
const canMerge = (p, q) => {
  if (p.t === 'L' && q.t === 'L') {
    const u = sub(p.b, p.a),
      v = sub(q.b, q.a);
    return Math.abs(cross(u, v)) / (len(u) * len(v)) < 1e-4 && dot(u, v) > 0;
  }
  if (p.t === 'A' && q.t === 'A') {
    return p.cw === q.cw && dist(p.c, q.c) < 5e-3 && Math.abs(p.r - q.r) < 5e-3;
  }
  return false;
};

/**
 * Turn arc-like cubics into arcs and merge runs of collinear lines and of
 * arcs of one circle (Paper.js cuts every arc into quarter turns).
 * @param {Seg[]} segs
 * @returns {Seg[]}
 */
const simplify = (segs) => {
  /** @type {Seg[]} */
  const out = [];
  const push = (/** @type {Seg} */ s) => {
    const prev = out[out.length - 1];
    if (prev && canMerge(prev, s)) {
      prev.b = s.b;
      if (prev.t === 'A') prev.sweep += s.sweep;
    } else {
      out.push(s);
    }
  };

  for (let s of segs) {
    if (s.t !== 'A' && dist(s.a, s.b) < 1e-5 && (s.t === 'L' || isStraight([s.a, s.c1, s.c2, s.b])))
      continue;
    if (s.t === 'C') s = cubicToArc(s);
    if (s.t === 'A') {
      s = { ...s, sweep: s.sweep ?? arcSweep(s) };
      if (s.sweep < 1e-5 || s.r * s.sweep < 1e-5) continue;
    }
    push({ ...s });
  }

  // the contour is a loop: its last piece may continue into its first one
  while (out.length > 1 && canMerge(out[out.length - 1], out[0])) {
    const last = out.pop();
    out[0].a = last.a;
    if (out[0].t === 'A') out[0].sweep += last.sweep;
  }

  return out;
};

/** @param {Seg[]} segs @returns {Seg[]} */
const reverseSegs = (segs) =>
  segs
    .slice()
    .reverse()
    .map((s) => ({ ...s, a: s.b, b: s.a, c1: s.c2, c2: s.c1, cw: s.t === 'A' ? !s.cw : s.cw }));

/** @param {Seg[]} segs */
const segsToPathData = (segs) => {
  let d = `M${pt(segs[0].a)}`;
  for (const s of segs) {
    if (s.t === 'L') {
      if (Math.abs(s.a.y - s.b.y) < 5e-4) d += `H${fmt(s.b.x)}`;
      else if (Math.abs(s.a.x - s.b.x) < 5e-4) d += `V${fmt(s.b.y)}`;
      else d += `L${pt(s.b)}`;
    } else if (s.t === 'C') d += `C${pt(s.c1)} ${pt(s.c2)} ${pt(s.b)}`;
    else if (s.sweep > 2 * Math.PI - 1e-3 || dist(s.a, s.b) < 1e-4) {
      // a whole circle: two half turns
      const opposite = sub(mul(s.c, 2), s.a);
      d += `A${fmt(s.r)} ${fmt(s.r)} 0 1 ${s.cw ? 1 : 0} ${pt(opposite)}A${fmt(s.r)} ${fmt(s.r)} 0 1 ${s.cw ? 1 : 0} ${pt(s.a)}`;
    } else {
      d += `A${fmt(s.r)} ${fmt(s.r)} 0 ${s.sweep > Math.PI + 1e-6 ? 1 : 0} ${s.cw ? 1 : 0} ${pt(s.b)}`;
    }
  }
  // a lone circle is already closed by its second half turn, and the
  // validator rejects a closepath after it
  return segs.length === 1 && segs[0].t === 'A' ? d : d + 'z';
};

/** @param {Seg[]} segs */
const segsToPaper = (segs) => new paper.Path({ pathData: segsToPathData(segs), insert: false });

/** @param {paper.PathItem} item @returns {Seg[][]} */
const paperToContours = (item) => {
  const paths = /** @type {paper.Path[]} */ (
    item instanceof paper.CompoundPath ? item.children : [item]
  );
  return paths
    .filter((path) => Math.abs(path.area) > 1e-4)
    .map((path) =>
      simplify(
        path.curves.map((curve) => {
          const v = curve.values;
          const [a, c1, c2, b] = [0, 2, 4, 6].map((i) => ({ x: v[i], y: v[i + 1] }));
          return /** @type {Seg} */ (
            isStraight([a, c1, c2, b]) ? { t: 'L', a, b } : { t: 'C', a, c1, c2, b }
          );
        }),
      ),
    );
};

/**
 * The contour around a closed shape grown (`grow` = 1) or shrunk (-1) by
 * half the stroke width.
 * @param {Subpath} shape
 * @param {number} grow
 */
const offsetShape = (shape, grow) => {
  const area = Math.abs(shape.path.area);
  for (const side of [1, -1]) {
    let segs;
    try {
      segs = simplify(offsetLoop(shape.cubics, side));
    } catch (error) {
      if (side === -1) throw error;
      continue;
    }
    if (!segs.length) continue;
    const offsetArea = Math.abs(segsToPaper(segs).area);
    if (grow > 0 ? offsetArea > area : offsetArea < area) return segs;
  }
  throw new Error('could not offset a closed shape');
};

/** The outline of an open stroke at full stroke width, round caps included. */
const strokeOutline = (/** @type {Subpath} */ stroke) =>
  simplify(offsetLoop([...stroke.cubics, ...stroke.cubics.slice().reverse().map(reverseCubic)], 1));

/** @param {Pt} c @returns {Seg[]} */
const disc = (c) => [
  {
    t: 'A',
    a: { x: c.x - HALF, y: c.y },
    b: { x: c.x - HALF, y: c.y },
    c,
    r: HALF,
    cw: true,
    sweep: 2 * Math.PI,
  },
];

/**
 * @typedef {{ segs: Seg[], solid: boolean, path?: paper.PathItem }} Contour
 */

/**
 * Build the filled version of an outline icon.
 * @param {string} name
 * @param {string} outlineSvg content of the outline icon file
 * @returns {{ svg: string, d: string, reference: string, boolean: boolean }}
 */
export const generateFilled = (name, outlineSvg) => {
  const pathTags = [...outlineSvg.matchAll(/<path\s+([^>]*?)\/>/g)].map((m) => m[1].trim());
  if (!pathTags.length) throw new Error('no paths');
  if (pathTags.some((attrs) => !/^d="[^"]+"$/.test(attrs)))
    throw new Error('paths with their own fill or stroke');

  const subpaths = pathTags.flatMap((attrs) => parseSubpaths(attrs.slice(3, -1)));
  const shapes = subpaths
    .filter((s) => s.kind === 'closed')
    .sort((a, b) => Math.abs(b.path.area) - Math.abs(a.path.area));
  if (!shapes.length) throw new Error('no closed shape to fill');

  // nesting: every subpath hangs under the smallest shape it lies in
  const probe = (/** @type {Subpath} */ s) =>
    s.at ?? pointAt(s.cubics[Math.floor(s.cubics.length / 2)], 0.5);
  for (const s of [...shapes, ...subpaths.filter((x) => x.kind !== 'closed')]) {
    const point = new paper.Point(probe(s));
    s.parent = shapes
      .filter(
        (shape) =>
          shape !== s &&
          Math.abs(shape.path.area) > Math.abs(s.path?.area ?? 0) &&
          shape.path.contains(point),
      )
      .pop();
    s.depth = s.parent ? s.parent.depth + 1 : 0;
  }

  if (subpaths.some((s) => s.kind !== 'closed' && s.depth === 0))
    throw new Error('strokes outside any closed shape');
  for (const shape of shapes) {
    if (shape.path.getIntersections(shape.path).some((hit) => hit.isCrossing()))
      throw new Error('self-crossing outline');
  }

  const glyph = GLYPH_NAME.test(name);
  /** @type {Contour[]} */
  const contours = [];
  const reference = [];
  const referencePath = (s, fill, stroke) =>
    `<path d="${s.at ? `M${pt(s.at)}l.01 0` : cubicsToPathData(s.cubics, s.kind === 'closed')}" fill="${fill}" stroke="${stroke}" />`;

  for (const s of [...subpaths].sort((a, b) => a.depth - b.depth)) {
    const solid = s.depth % 2 === 0;
    const ink = solid ? '#000' : '#fff';

    if (s.kind === 'dot') {
      contours.push({ segs: disc(s.at), solid });
      reference.push(referencePath(s, 'none', ink));
    } else if (s.kind === 'open') {
      contours.push({ segs: strokeOutline(s), solid });
      reference.push(referencePath(s, 'none', ink));
    } else if (!solid && glyph) {
      contours.push(
        { segs: offsetShape(s, 1), solid: false },
        { segs: offsetShape(s, -1), solid: true },
      );
      reference.push(referencePath(s, 'none', ink));
    } else {
      contours.push({ segs: offsetShape(s, 1), solid });
      reference.push(referencePath(s, ink, ink));
    }
  }

  // a stroke that crosses or retraces itself (the `8`) gives a contour that
  // crosses itself too — Paper.js untangles it
  let tangled = false;
  for (const contour of contours) {
    contour.path = segsToPaper(contour.segs);
    if (
      contour.path
        .getIntersections(contour.path)
        .some((hit) => hit.isCrossing() || hit.hasOverlap())
    ) {
      contour.path = contour.path.unite(contour.path, { insert: false });
      tangled = true;
    }
  }

  // overlapping contours cannot simply be listed one after another
  const overlapping =
    tangled ||
    contours.some((a, i) =>
      contours
        .slice(i + 1)
        .some(
          (b) =>
            a.path.bounds.intersects(b.path.bounds) && a.path.getIntersections(b.path).length > 0,
        ),
    );

  /** @type {Seg[][]} */
  let result;
  if (overlapping) {
    /** @type {paper.PathItem | null} */
    let item = null;
    for (const { path, solid } of contours) {
      if (!item) item = path;
      else
        item = solid ? item.unite(path, { insert: false }) : item.subtract(path, { insert: false });
    }
    result = paperToContours(item);
  } else {
    result = contours.map(({ segs, solid, path }) =>
      path.clockwise === solid ? segs : reverseSegs(segs),
    );
  }

  const d = result.map(segsToPathData).join('');
  const svg = optimizeSvgContent(
    `<svg xmlns="http://www.w3.org/2000/svg">\n  <path d="${d}" />\n</svg>\n`,
    'filled',
  );

  return {
    svg,
    d,
    boolean: overlapping,
    reference: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${reference.join('')}</svg>`,
  };
};

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const argv = getArgvs();
  let failed = 0;

  for (const name of argv._.map(String)) {
    const source = join(ICONS_SRC_DIR, 'outline', `${name}.svg`),
      target = join(ICONS_SRC_DIR, 'filled', `${name}.svg`);

    if (!existsSync(source)) {
      console.log(`⛔️ ${name}: no such outline icon`);
      failed++;
    } else if (existsSync(target) && !argv.force && !argv['dry-run']) {
      console.log(`⏭️  ${name}: filled version exists (use --force to overwrite)`);
    } else {
      try {
        const { svg, boolean } = generateFilled(name, readFileSync(source, 'utf8'));
        if (argv['dry-run']) console.log(svg);
        else writeFileSync(target, svg);
        console.log(`✅ ${name}${boolean ? ' (shapes overlap — check the result)' : ''}`);
      } catch (error) {
        console.log(`⛔️ ${name}: ${error.message}`);
        failed++;
      }
    }
  }

  process.exitCode = failed ? 1 : 0;
}
