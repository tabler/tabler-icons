import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { ICONS_SRC_DIR, parseMatter } from '../helpers.mjs';
import { optimizeSvgContent } from '../optimize.mjs';
import { compileMotion, sourcePaths, checkPathOrder } from './compiler.mjs';
import { changedIcons, measure, sampleTimes } from './metrics.mjs';
import { presets } from './presets.mjs';

const paths = ['M2 12h20', 'M12 2v20'];
const compile = (definition) => compileMotion(definition, paths);

test('every preset compiles from a YAML scalar', () => {
  for (const name of Object.keys(presets)) {
    const { tracks } = compile(name);
    assert.ok(tracks.length);
    for (const track of tracks) assert.ok(track.duration > 0);
  }
  assert.equal(compile('shake').tracks[0].frames.transform.length, 7);
  assert.deepEqual(
    compile('draw').tracks.map((t) => t.target),
    [0, 1],
  );
  assert.deepEqual(
    compile({ preset: 'spin', direction: 'counterclockwise' }).tracks[0].frames.transform,
    ['rotate(0deg)', 'rotate(-360deg)'],
  );
});

test('target order, delay, duration and multiple properties survive compilation', () => {
  const { tracks } = compile({
    delay: 12,
    duration: 450,
    tracks: [
      { target: [1, 0], stagger: 30, preset: 'flash', delay: 4 },
      {
        target: 'root',
        origin: [10, 4],
        x: [0, 1, 0],
        rotate: [0, 15, 0],
        times: [0, 0.4, 1],
        duration: 300,
      },
    ],
  });
  assert.deepEqual(
    tracks.map((t) => [t.target, t.delay, t.duration]),
    [
      [1, 16, 450],
      [0, 46, 450],
      ['root', 12, 300],
    ],
  );
  assert.equal(tracks[2].frames.transform[1], 'translateX(1px) rotate(15deg)');
  assert.deepEqual(tracks[2].origin, [10, 4]);
  assert.deepEqual(tracks[2].frames.offset, [0, 0.4, 1]);
});

test('badges are located by geometry even when body strokes come last', () => {
  const plus = { preset: 'turn', target: 'badge', origin: [19, 19] };
  const source = ['M19 16v6', 'M16 19h6', ...paths];
  assert.deepEqual(
    compileMotion(plus, source, 'user-plus').tracks.map((t) => t.target),
    [1, 0],
  );
  assert.throws(() => compileMotion(plus, paths, 'user-plus'), /missing or ambiguous/);
  assert.throws(() => compileMotion(plus, [...source, source[0]], 'user-plus'), /ambiguous/);
});

test('animation-only geometry is isolated from the source', () => {
  const source = sourcePaths('<svg><path d="M1 1h5v5" /></svg>');
  const { paths, tracks } = compileMotion(
    {
      parts: ['M1 1h5', 'M6 1v5'],
      elements: { dot: 'M4 4v.01' },
      tracks: [
        { target: 'dot', opacity: [0, 1, 0] },
        { target: 1, preset: 'nudge', x: 2 },
      ],
    },
    source,
  );
  assert.equal(paths[2].hidden, true);
  assert.equal(tracks[0].target, 2);
  assert.deepEqual(source, ['M1 1h5v5']);
});

test('invalid inputs fail before rendering', () => {
  /** @type {Array<[unknown, RegExp]>} */
  const invalid = [
    ['typo', /unknown preset/],
    ['constructor', /unknown preset/],
    [{ preset: 'pulse', duration: 0 }, /duration/],
    [{ preset: 'draw', target: 'root' }, /path/],
    [{ preset: 'flip', axis: 'z' }, /axis/],
    [{ preset: 'spin', direction: 'forward' }, /direction/],
    [{ tracks: [] }, /nonempty/],
    [{ tracks: [{ target: 2, preset: 'spin' }] }, /tracks\[0\].*target 2/],
    [{ opacity: [0, 1.1] }, /opacity/],
    [{ rotate: [0, NaN] }, /rotate/],
    [{ rotate: [0, 1], origin: [1] }, /origin/],
    [{ x: [1, 2], y: [1, 2, 3] }, /frames/],
    [{ x: [0, 1], times: [1, 0] }, /times/],
    [{ y: [0, 1], delay: -1 }, /delay/],
    [{ x: [0, 1], easing: 'bogus' }, /easing/],
    [{ roatte: [0, 1] }, /unknown field/],
    [{ tracks: [{ preset: 'spin' }, { scale: [1, 2] }] }, /conflicting/],
    [{ elements: { bad: '<script>' }, tracks: [{ preset: 'spin' }] }, /path/],
    [{ elements: { wave: 'M4 4h3' }, tracks: [{ preset: 'spin' }] }, /invisible/],
    [{ d: ['M1 1', 'M2 2'] }, /unknown field/],
  ];
  for (const [input, reason] of invalid) assert.throws(() => compile(input), reason);
});

test('unchanged numerical targets cannot silently follow reordered strokes', () => {
  const animation = { target: 0, preset: 'spin' };
  assert.throws(() => checkPathOrder(paths, [...paths].reverse(), animation), /order/);
  checkPathOrder(paths, [...paths].reverse(), { preset: 'pulse' });
  checkPathOrder(paths, [...paths].reverse(), { preset: 'turn', target: 'badge' });
});

test('SVG optimization preserves motion YAML including arrays and duplicate frames', () => {
  const yaml = 'animation:\n  tracks:\n    - target: 0\n      rotate: [0, 15, 15, 0]\n';
  const svg = '<!--\ntags: [ok, ok]\n' + yaml + '-->\n<svg><path d="M2 2h3" /></svg>';
  assert.ok(optimizeSvgContent(svg, 'outline').startsWith('<!--\ntags: [ok]\n' + yaml + '-->'));
});

test('all animated icons compile and retain their geometry and metadata after optimization', () => {
  const dir = join(ICONS_SRC_DIR, 'outline');
  let count = 0;
  for (const file of readdirSync(dir).filter((name) => name.endsWith('.svg'))) {
    const path = join(dir, file);
    const raw = readFileSync(path, 'utf8');
    if (!/^animation:/m.test(raw)) continue;
    const { data, content } = parseMatter(path);
    const compiled = compileMotion(data.animation, sourcePaths(content), file.slice(0, -4));
    assert.ok(compiled.tracks.length, file);
    const optimized = optimizeSvgContent(raw, 'outline');
    assert.equal(
      optimized.split('-->')[0].split('animation:')[1],
      raw.split('-->')[0].split('animation:')[1],
      file,
    );
    assert.deepEqual(sourcePaths(optimized.split('-->')[1]), sourcePaths(content), file);
    count++;
  }
  assert.ok(count >= 185);
});

test('review targets changed outlines or all icons for a shared renderer change', () => {
  assert.deepEqual(
    changedIcons(['icons/outline/arrow-right.svg', 'icons/filled/star.svg']),
    new Set(['arrow-right']),
  );
  assert.deepEqual(changedIcons(['README.md']), new Set());
  assert.equal(changedIcons(['.build/motion/presets.mjs']), null);
});

test('sample times include delayed and nonuniform keyframes before cleanup', () => {
  const { end, frames, probes } = sampleTimes(
    [
      { delay: 20, duration: 100, frames: { opacity: [0, 1, 0], offset: [0, 0.3, 1] } },
      { delay: 0, duration: 80, frames: { transform: ['a', 'b', 'c'] } },
    ],
    4,
  );
  assert.equal(end, 120);
  assert.deepEqual(frames, [0, 30, 60, 90]);
  assert.deepEqual(probes.slice(0, 4), [0, 20, 40, 50]);
  assert.ok(probes.at(-1) > 119 && probes.at(-1) < 120);
});

test('ink measurements detect disappearance and motion beyond the viewBox', () => {
  const rest = new Uint8Array(50 * 50).fill(255);
  rest[51] = 0;
  const pixels = rest.slice();
  const read = () => measure(pixels, rest, 50, 1, 1, 48, 1);
  assert.deepEqual(read(), { ink: 1, delta: 0, overflow: 0 });
  pixels[51] = 255;
  assert.equal(read().ink, 0);
  pixels[50] = 0;
  assert.deepEqual(read(), { ink: 1, delta: 2, overflow: 0.5 });
});
