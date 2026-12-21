import { test } from 'node:test';
import assert from 'node:assert/strict';
import { findFamily, releasedBy, svgElements } from './release-video-data.mjs';

const A = '<path d="M14 21v-4a2 2 0 1 1 4 0v4" />';
const I = '<path d="M21 15v6" />';
const base = {
  robot: ['<path d="M1 1h2" />'],
  user: ['<path d="M2 2h3" />'],
  world: ['<path d="M3 3h4" />'],
};
const lookup = (name) => base[name] ?? null;

test('elements are read in order, frontmatter comment skipped', () => {
  const svg = `<!--\ntags: [<path d="x" />]\n-->\n<svg>\n  <path d="M1 1h2" />\n  <circle cx="12" cy="12" r="3" />\n</svg>`;
  assert.deepEqual(svgElements(svg), ['<path d="M1 1h2" />', '<circle cx="12" cy="12" r="3" />']);
});

test('icons sharing a suffix, a base icon and trailing elements form a family', () => {
  const family = findFamily(
    [
      { name: 'robot-ai', elements: ['<path d="M1 1h1" />', A, I] },
      { name: 'user-ai', elements: ['<path d="M2 2h2" />', A, I] },
      { name: 'world-ai', elements: ['<path d="M3 3h3" />', A, I] },
      { name: 'muscle-bicep', elements: ['<path d="M5 5" />'] },
    ],
    lookup,
  );
  assert.equal(family.suffix, 'ai');
  assert.equal(family.badgeSize, 2);
  assert.deepEqual(
    family.members.map((m) => m.name),
    ['robot-ai', 'user-ai', 'world-ai'],
  );
  assert.deepEqual(family.members[0].base, base.robot);
});

test('no family below the minimum size, without a base icon, or without a shared badge', () => {
  const two = [
    { name: 'robot-ai', elements: ['<path d="M1" />', A] },
    { name: 'user-ai', elements: ['<path d="M2" />', A] },
  ];
  assert.equal(findFamily(two, lookup), null);
  assert.equal(
    findFamily(
      ['a', 'b', 'c'].map((n) => ({ name: `${n}-ai`, elements: ['<path d="M1" />', A] })),
      lookup,
    ),
    null,
  );
  assert.equal(
    findFamily(
      ['robot', 'user', 'world'].map((n, i) => ({
        name: `${n}-off`,
        elements: [`<path d="M${i}" />`],
      })),
      lookup,
    ),
    null,
  );
});

test('only icons released by the version count towards the total', () => {
  assert.equal(releasedBy('3.60', '3.60.0'), true);
  assert.equal(releasedBy('3.9', '3.60.0'), true);
  assert.equal(releasedBy('2.47', '3.60.0'), true);
  assert.equal(releasedBy('3.61', '3.60.0'), false);
  assert.equal(releasedBy('', '3.60.0'), false);
});
