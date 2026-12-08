/* eslint-disable @typescript-eslint/no-require-imports */
// The same from CommonJS: `require` of the package root.
const assert = require('node:assert/strict');
const { jsx } = require('hono/jsx');
const { IconAd } = require('@tabler/icons-hono');

const html = String(jsx(IconAd, { size: 32 }));

assert.match(html, /^<svg xmlns="http:\/\/www.w3.org\/2000\/svg" width="32" height="32"/);
assert.match(html, /class="tabler-icon tabler-icon-ad"/);

console.log('CJS: rendered an icon to a string');
