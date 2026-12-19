import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MAX_ICONS, isSameDrawing, parseDiff, renderComment } from './generate-icons-comment.mjs';

const options = {
  headUrl: 'https://head/icons',
  baseUrl: 'https://base/icons',
  getMeta: () => ({ category: 'Shapes', tags: ['a', 'b'] }),
};

test('parseDiff splits added, modified and renamed icons and ignores the rest', () => {
  const { added, changed } = parseDiff(
    [
      'A\ticons/outline/new.svg',
      'M\ticons/filled/heart.svg',
      'R090\ticons/outline/old-name.svg\ticons/outline/new-name.svg',
      'D\ticons/outline/gone.svg',
      'M\ticons/readme.md',
      '',
    ].join('\n'),
  );

  assert.deepEqual(
    added.map(({ path }) => path),
    ['outline/new.svg'],
  );
  assert.deepEqual(
    changed.map(({ path, previous }) => [previous.path, path]),
    [
      ['filled/heart.svg', 'filled/heart.svg'],
      ['outline/old-name.svg', 'outline/new-name.svg'],
    ],
  );
});

test('isSameDrawing ignores metadata and whitespace, but not paths', () => {
  const icon = '<!--\ncategory: System\n-->\n<svg>\n  <path d="M1 1" />\n</svg>\n';

  assert.ok(isSameDrawing(icon, icon.replace('System', 'Shapes').replace('\n  <path', '<path')));
  assert.ok(!isSameDrawing(icon, icon.replace('M1 1', 'M1 2')));
});

test('a changed icon is shown before, after and in small sizes', () => {
  const comment = renderComment(parseDiff('M\ticons/outline/heart.svg'), options);

  assert.match(comment, /\*\*1\*\* changed icon\./);
  assert.match(comment, /src="https:\/\/base\/icons\/outline\/heart\.svg" width="160"/);
  assert.match(comment, /src="https:\/\/head\/icons\/outline\/heart\.svg" width="160"/);
  for (const size of [16, 24, 32, 48]) {
    assert.match(
      comment,
      new RegExp(`src="https://head/icons/outline/heart\\.svg" width="${size}"`),
    );
  }
});

test('an added outline icon without metadata is flagged', () => {
  const comment = renderComment(parseDiff('A\ticons/outline/new.svg'), {
    ...options,
    getMeta: () => ({}),
  });

  assert.match(comment, /❌ No category \| ❌ No tags/);
});

test('no icons give an empty comment', () => {
  assert.equal(renderComment({ added: [], changed: [] }, options), '');
});

test('a big PR stays under the GitHub comment limit', () => {
  const name = 'a-rather-long-icon-name-for-an-icon';
  const diff = Array.from({ length: 300 }, (_, i) => `M\ticons/outline/${name}-${i}.svg`);
  const url = `https://raw.githubusercontent.com/some-long-user-name/tabler-icons/${'a'.repeat(40)}/icons`;
  const comment = renderComment(parseDiff(diff.join('\n')), {
    ...options,
    headUrl: url,
    baseUrl: url,
  });

  assert.ok(comment.length < 65536, `${comment.length} characters`);
  assert.match(comment, new RegExp(`Showing the first ${MAX_ICONS} of 300 icons`));
});
