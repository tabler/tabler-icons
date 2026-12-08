// Server rendering through Hono, from an ES module: the package root and the
// `icons/*` subpath both resolve to ES modules, so the icons use the same copy
// of `hono/jsx` as this file
// (adr/0003-hono-root-resolves-to-es-modules-under-import.md).
import assert from 'node:assert/strict';
import { Hono } from 'hono';
import { css, Style } from 'hono/css';
import { jsx } from 'hono/jsx';
import { IconAd, IconHeartFilled } from '@tabler/icons-hono';
import IconAdOff from '@tabler/icons-hono/icons/IconAdOff';

const app = new Hono();
app.get('/', (c) =>
  c.html(
    jsx(
      'main',
      {},
      jsx(IconAd, { size: 48, stroke: 1 }),
      jsx(IconAdOff, { title: 'Ads <off>' }),
      jsx(IconHeartFilled, { color: '#e64980', class: 'heart' }),
      jsx(Style, {}),
      jsx(IconAd, {
        class: css`
          color: red;
        `,
      }),
    ),
  ),
);

const html = await (await app.request('/')).text();

assert.equal(html.match(/<svg /g).length, 4);
assert.match(html, /width="48" height="48"[^>]*stroke-width="1"/);
assert.match(html, /class="tabler-icon tabler-icon-ad-off"><title>Ads &lt;off&gt;<\/title>/);
assert.match(
  html,
  /fill="#e64980" stroke="none" class="tabler-icon tabler-icon-heart-filled heart"/,
);
// a class from `hono/css`: the generated name is on the icon, its rule in the page
const [, cssClass] = html.match(/class="tabler-icon tabler-icon-ad (css-\d+)"/) ?? [];
assert.ok(cssClass, 'no hono/css class on the icon');
assert.ok(html.includes(`.${cssClass}{color:red}`));

console.log('ESM: rendered 4 icons in a Hono route');
