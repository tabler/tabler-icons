import { test } from 'node:test';
import assert from 'node:assert/strict';
import { GET, getPaths, getPreviewUrl } from '../api/icon-preview.mjs';
import { isSameDrawing, parseDiff, renderComment } from './generate-icons-comment.mjs';

const svg = (body) => `<svg viewBox="0 0 24 24">${body}</svg>`;
const before = svg('<path d="M5 12h14" />');
const after = svg('<path d="M4 12h16" /><path d="M12 6h.01" fill="currentColor" />');

const options = {
  headUrl: 'https://head/icons',
  baseUrl: 'https://base/icons',
  getMeta: () => ({ category: 'Shapes', tags: ['a', 'b'] }),
  getSvg: ({ previous }) => ({ svg: after, previousSvg: previous && before }),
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

const getPreview = async (comment) => {
  const [, url] = /<img src="([^"]+)"/.exec(comment);
  const response = GET(new Request(url.replaceAll('&amp;', '&')));
  return { status: response.status, body: await response.text() };
};

test('the preview of a changed icon compares both versions', async () => {
  const comment = renderComment(parseDiff('M\ticons/outline/heart.svg'), options);
  assert.match(comment, /\*\*1\*\* changed icon\./);

  const { status, body } = await getPreview(comment);
  assert.equal(status, 200);
  assert.match(body, /aria-label="heart \(changed\)"/);
  assert.match(body, /d="M5 12h14"/);
  assert.match(body, /d="M4 12h16"/);
  assert.match(body, /d="M12 6h\.01" fill=/);
  assert.match(body, />Diff</);
});

test('the preview of an added icon has no diff', async () => {
  const comment = renderComment(parseDiff('A\ticons/outline/new.svg'), options);

  const { body } = await getPreview(comment);
  assert.match(body, /aria-label="new \(added\)"/);
  assert.doesNotMatch(body, />Diff</);
});

test('the endpoint only takes valid names, types and path data', () => {
  const status = (params) =>
    GET(new Request(`https://x/api/icon-preview?${new URLSearchParams(params)}`)).status;
  const encode = (value) => Buffer.from(value).toString('base64url');
  const valid = { name: 'heart', type: 'outline', icon: encode('M5 12h14') };

  assert.equal(status(valid), 200);
  assert.equal(status({ ...valid, icon: encode('"/><script>alert(1)</script>') }), 400);
  assert.equal(status({ ...valid, previous: encode('<a>') }), 400);
  assert.equal(status({ ...valid, name: '<b>' }), 400);
  assert.equal(status({ ...valid, type: 'duotone' }), 400);
  assert.equal(status({}), 400);
});

test('icons that cannot be put in a URL fall back to the plain files', () => {
  assert.equal(getPaths(svg('<circle cx="12" cy="12" r="9" />')), null);
  assert.equal(
    getPreviewUrl({ name: 'a', type: 'filled', svg: svg(`<path d="${'M1 1'.repeat(3000)}" />`) }),
    null,
  );

  const comment = renderComment(parseDiff('M\ticons/outline/heart.svg'), {
    ...options,
    getSvg: () => ({ svg: svg('<circle r="9" />'), previousSvg: before }),
  });
  assert.match(comment, /src="https:\/\/base\/icons\/outline\/heart\.svg"/);
  assert.match(comment, /src="https:\/\/head\/icons\/outline\/heart\.svg"/);
});

test('an added outline icon without metadata is flagged', () => {
  const comment = renderComment(parseDiff('A\ticons/outline/new.svg'), {
    ...options,
    getMeta: () => ({}),
  });

  assert.match(comment, /❌ No category · ❌ No tags/);
});

test('no icons give an empty comment', () => {
  assert.equal(renderComment({ added: [], changed: [] }, options), '');
});

test('a big PR stays under the GitHub comment limit', () => {
  const diff = Array.from({ length: 300 }, (_, i) => `M\ticons/outline/icon-${i}.svg`).join('\n');

  for (const points of [1, 500]) {
    const big = svg(`<path d="M0 0${'l1 1'.repeat(points)}" />`);
    const comment = renderComment(parseDiff(diff), {
      ...options,
      getSvg: () => ({ svg: big, previousSvg: before }),
    });

    assert.ok(comment.length < 65536, `${comment.length} characters`);
    assert.match(comment, /Showing the first \d+ of 300 icons/);
  }
});
