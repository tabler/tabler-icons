// Server rendering through Hono, from an ES module: in Node the package root
// resolves to its CommonJS bundle (adr/0001-package-root-resolves-to-cjs-in-node.md),
// the `icons/*` subpath to an ES module.
import assert from 'node:assert/strict';
import { Hono } from 'hono';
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
    ),
  ),
);

const html = await (await app.request('/')).text();

assert.equal(html.match(/<svg /g).length, 3);
assert.match(html, /width="48" height="48"[^>]*stroke-width="1"/);
assert.match(html, /class="tabler-icon tabler-icon-ad-off"><title>Ads &lt;off&gt;<\/title>/);
assert.match(
  html,
  /fill="#e64980" stroke="none" class="tabler-icon tabler-icon-heart-filled heart"/,
);

console.log('ESM: rendered 3 icons in a Hono route');
