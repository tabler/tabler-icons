import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { buildSync } from 'esbuild';
import { chromium } from 'playwright-core';
import { readMotion } from './preview.mjs';

// The player is copied into every web package. Exercise it directly, without a framework.
test('player handles hover, click, focus, stop, reduced motion and teardown', async () => {
  const { paths, tracks } = readMotion(new Set(['check'])).check;
  const bundle = buildSync({
    stdin: {
      resolveDir: fileURLToPath(new URL('runtime', import.meta.url)),
      contents: `
 import {createIcon,bindMotion,stopMotion} from './index.ts'
 const check=${JSON.stringify({ paths, tracks })}
 const button=document.querySelector('button')
 const svg=createIcon(check,{interactive:false})
 button.append(svg)
 window.detachIcon=bindMotion(svg,check,{speed:.1},button)
 window.stopIcon=()=>stopMotion(svg)
 `,
    },
    bundle: true,
    write: false,
    format: 'iife',
  });
  const browser = await chromium.launch({ channel: 'chrome' });
  try {
    const page = await browser.newPage({ reducedMotion: 'no-preference' });
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.setContent('<button>Check</button>');
    await page.addScriptTag({ content: bundle.outputFiles[0].text });
    const button = page.locator('button');
    const running = () => button.evaluate((node) => node.getAnimations({ subtree: true }).length);

    await button.hover();
    assert.equal(await running(), 1);
    // A click restarts playback: the earlier animation and its trace are replaced.
    await button.evaluate((node) => node.dispatchEvent(new MouseEvent('click', { bubbles: true })));
    assert.deepEqual(
      await button.evaluate((node) => [
        node.querySelectorAll('.trace').length,
        ...node.getAnimations({ subtree: true }).map((a) => a.playbackRate),
      ]),
      [1, 0.1],
    );
    await page.evaluate(() => /** @type {any} */ (window).stopIcon());
    assert.equal(await page.locator('.trace').count(), 0);
    assert.equal(await running(), 0);

    await button.focus();
    assert.equal(await running(), 1);
    await page.evaluate(() => /** @type {any} */ (window).stopIcon());

    await page.emulateMedia({ reducedMotion: 'reduce' });
    await button.hover();
    await button.focus();
    assert.equal(await running(), 0);
    await button.click();
    assert.equal(
      await button.evaluate(
        (node) =>
          /** @type {KeyframeEffect} */ (
            node.getAnimations({ subtree: true })[0]?.effect
          ).getKeyframes()[1].opacity,
      ),
      '0.65',
    );

    await page.evaluate(() => /** @type {any} */ (window).detachIcon());
    await button.click();
    assert.equal(await running(), 0);
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
});
