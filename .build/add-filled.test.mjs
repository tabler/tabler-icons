import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'fs';
import { join } from 'path';
import { generateFilled } from './add-filled.mjs';
import { ICONS_SRC_DIR } from './helpers.mjs';

const outline = (name) => readFileSync(join(ICONS_SRC_DIR, 'outline', `${name}.svg`), 'utf8');
const d = (name) => generateFilled(name, outline(name)).d;
const pathOf = (name) => generateFilled(name, outline(name)).svg.match(/<path d="([^"]+)" \/>/)[1];

test('a closed shape grows by half the stroke width and keeps its lines and arcs', () => {
  assert.equal(
    pathOf('square'),
    'M2 5a3 3 0 0 1 3 -3h14a3 3 0 0 1 3 3v14a3 3 0 0 1 -3 3h-14a3 3 0 0 1 -3 -3v-14z',
  );
});

test('a circle stays two half turns without a closepath', () => {
  assert.equal(pathOf('circle'), 'M2 12a10 10 0 1 1 20 0a10 10 0 1 1 -20 0');
});

test('a stroke inside a shape is knocked out at full stroke width', () => {
  // the check of `circle-check`: round caps of radius 1, like in the hand-drawn icon
  const [, check] = pathOf('circle-check').split('m');
  assert.equal((check.match(/a1 1 0 0 0/g) ?? []).length, 3);
  assert.match(check, /l-1\.293 -1\.293/);
});

test('a dot becomes a round hole', () => {
  assert.match(pathOf('alert-circle'), /m-2 8a1 1 0 1 0 2 0a1 1 0 1 0 -2 0$/);
});

test('a closed shape inside a shape is knocked out whole, a glyph stays a ring', () => {
  // the r=1 dot of `circle-dot` → an r=2 hole, stroke included
  assert.match(pathOf('circle-dot'), /a2 2 0 1 0 4 0a2 2 0 1 0 -4 0$/);
  // the `0` of `circle-number-0` keeps its counter
  assert.equal(d('circle-number-0').split('M').length - 1, 3);
});

test('the generated file has the filled template and empty metadata', () => {
  const { svg } = generateFilled('square', outline('square'));
  assert.ok(svg.startsWith('<!--\n-->\n<svg\n'));
  assert.match(svg, /fill="currentColor"\n>/);
  assert.doesNotMatch(svg, /stroke/);
});

test('icons the rules cannot fill are rejected', () => {
  assert.throws(() => d('arrow-right'), /no closed shape/);
  assert.throws(() => d('bell'), /strokes outside any closed shape/);
  assert.throws(() => d('percentage-30'), /own fill or stroke/);
  assert.throws(() => d('infinity'), /self-crossing/);
});
