import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { buildSync } from 'esbuild';
import { chromium } from 'playwright-core';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { h } from 'vue';
import { renderToString } from 'vue/server-renderer';
import { IconMotion as ReactIcon } from '@tabler/icons-motion/react';
import { IconMotion as VueIcon } from '@tabler/icons-motion/vue';
import refresh from '@tabler/icons-motion/icons/refresh';

test('all generated subpaths resolve independently', async () => {
  const files = readdirSync('dist/icons');
  assert.ok(files.length);
  for (const file of files) {
    const { default: icon } = await import('@tabler/icons-motion/icons/' + file.slice(0, -3));
    assert.ok(icon.paths.length && icon.tracks.length, file);
    assert.deepEqual(Object.keys(icon), ['paths', 'tracks']);
  }
});

test('React and Vue render static SVG on the server', async () => {
  const props = { icon: refresh, size: 32, stroke: 1.5, color: 'tomato', id: 'example' };
  for (const html of [
    renderToStaticMarkup(createElement(ReactIcon, props)),
    await renderToString(h(VueIcon, props)),
  ]) {
    for (const text of [
      '<svg',
      'width="32"',
      'stroke-width="1.5"',
      'stroke="tomato"',
      'id="example"',
      refresh.paths[0].d,
    ])
      assert.ok(html.includes(text), text);
    assert.ok(!html.includes('interactive='));
  }
});

test('browser playback, restart, teardown and reduced motion across adapters', async () => {
  const bundle = buildSync({
    stdin: {
      resolveDir: process.cwd(),
      contents: `
 import {createIcon,bindMotion,stopMotion} from '@tabler/icons-motion'
 import check from '@tabler/icons-motion/icons/check'
 import {IconMotion as ReactIcon} from '@tabler/icons-motion/react'
 import {IconMotion as VueIcon} from '@tabler/icons-motion/vue'
 import {createElement} from 'react'
 import {createRoot} from 'react-dom/client'
 import {h,createApp} from 'vue'
 const props={icon:check,speed:.1,tabindex:0}
 const {tabindex,...rest}=props
 createRoot(document.querySelector('#react')).render(createElement(ReactIcon,{...rest,tabIndex:0}))
 createApp({render:()=>h(VueIcon,props)}).mount('#vue')
 const button=document.querySelector('button')
 const svg=createIcon(check,{interactive:false})
 button.append(svg)
 window.detach=bindMotion(svg,check,props,button)
 window.stopAll=()=>document.querySelectorAll('svg').forEach(stopMotion)
 `,
    },
    bundle: true,
    write: false,
    define: {
      'process.env.NODE_ENV': '"production"',
      __VUE_OPTIONS_API__: 'true',
      __VUE_PROD_DEVTOOLS__: 'false',
      __VUE_PROD_HYDRATION_MISMATCH_DETAILS__: 'false',
    },
  });
  const browser = await chromium.launch({ channel: 'chrome' });
  try {
    const page = await browser.newPage({ reducedMotion: 'no-preference' });
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.setContent('<button>Check</button><div id="react"></div><div id="vue"></div>');
    await page.addScriptTag({ content: bundle.outputFiles[0].text });
    await page.waitForFunction(() => document.querySelectorAll('svg').length === 3);
    for (const selector of ['button', '#react svg', '#vue svg']) {
      const el = page.locator(selector);
      await el.hover();
      assert.equal(
        await el.evaluate((node) => node.getAnimations({ subtree: true }).length),
        1,
        selector,
      );
      await el.evaluate((node) => node.dispatchEvent(new MouseEvent('click', { bubbles: true })));
      assert.deepEqual(
        await el.evaluate((node) => [
          node.querySelectorAll('.trace').length,
          ...node.getAnimations({ subtree: true }).map((a) => a.playbackRate),
        ]),
        [1, 0.1],
        selector,
      );
    }
    await page.evaluate(() => window.stopAll());
    assert.equal(await page.locator('.trace').count(), 0);
    for (const selector of ['button', '#react svg', '#vue svg']) {
      const el = page.locator(selector);
      await el.focus();
      assert.equal(
        await el.evaluate((node) => node.getAnimations({ subtree: true }).length),
        1,
        selector,
      );
    }
    await page.evaluate(() => window.stopAll());
    await page.emulateMedia({ reducedMotion: 'reduce' });
    for (const selector of ['button', '#react svg', '#vue svg']) {
      const el = page.locator(selector);
      await el.hover();
      await el.focus();
      assert.equal(await el.evaluate((node) => node.getAnimations({ subtree: true }).length), 0);
      await el.click();
      assert.equal(
        await el.evaluate(
          (node) => node.getAnimations({ subtree: true })[0]?.effect.getKeyframes()[1].opacity,
        ),
        '0.65',
      );
    }
    await page.evaluate(() => window.detach());
    await page.locator('button').click();
    assert.equal(
      await page.locator('button').evaluate((node) => node.getAnimations({ subtree: true }).length),
      0,
    );
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
});

test('named imports include only the selected definition', () => {
  for (const framework of ['react', 'vue']) {
    const bundle = buildSync({
      stdin: {
        resolveDir: process.cwd(),
        contents: `import {IconBell} from '@tabler/icons-motion/${framework}'; console.log(IconBell)`,
      },
      bundle: true,
      external: [framework],
      metafile: true,
      write: false,
      minify: true,
    });
    const inputs = Object.keys(Object.values(bundle.metafile.outputs)[0].inputs);
    assert.deepEqual(
      inputs.filter((name) => name.includes('/icons/')),
      ['dist/icons/bell.js'],
    );
  }
});

test('named components support triggers, presets, reduced motion and loop cleanup', async () => {
  const bundle = buildSync({
    stdin: {
      resolveDir: process.cwd(),
      contents: `
 import {IconBell as ReactBell} from '@tabler/icons-motion/react'
 import {IconBell as VueBell} from '@tabler/icons-motion/vue'
 import {createElement} from 'react'
 import {createRoot} from 'react-dom/client'
 import {h,createApp} from 'vue'
 const react=createRoot(document.querySelector('#react'))
 const options=['click','hover','loop'].map(animate=>({animate,preset:'spin',speed:.1,class:animate}))
 react.render(options.map(({class:name,...props})=>createElement(ReactBell,{...props,key:name,className:name})))
 const vue=createApp({render:()=>options.map(props=>h(VueBell,props))})
 vue.mount('#vue')
 window.dispose=()=>{react.unmount();vue.unmount()}
 `,
    },
    bundle: true,
    write: false,
    define: {
      'process.env.NODE_ENV': '"production"',
      __VUE_OPTIONS_API__: 'true',
      __VUE_PROD_DEVTOOLS__: 'false',
      __VUE_PROD_HYDRATION_MISMATCH_DETAILS__: 'false',
    },
  });
  const browser = await chromium.launch({ channel: 'chrome' });
  try {
    const page = await browser.newPage({ reducedMotion: 'no-preference' });
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.setContent('<div id="react"></div><div id="vue"></div>');
    await page.addScriptTag({ content: bundle.outputFiles[0].text });
    const loops = await page.waitForFunction(() => {
      const nodes = [...document.querySelectorAll('.loop')];
      const animations = nodes.map((n) => n.getAnimations({ subtree: true })[0]);
      return nodes.length === 2 && animations.every(Boolean) && animations;
    });
    await loops.evaluate((items) => items.forEach((a) => a.finish()));
    await page.waitForFunction(
      (items) =>
        [...document.querySelectorAll('.loop')].every((n, i) => {
          const next = n.getAnimations({ subtree: true })[0];
          return next && next !== items[i];
        }),
      loops,
    );
    for (const framework of ['react', 'vue']) {
      const click = page.locator('#' + framework + ' .click');
      const hover = page.locator('#' + framework + ' .hover');
      const count = (node) => node.getAnimations({ subtree: true }).length;
      await click.hover();
      assert.equal(await click.evaluate(count), 0);
      await click.click();
      assert.equal(await click.evaluate(count), 1);
      await hover.evaluate((node) =>
        node.dispatchEvent(new MouseEvent('click', { bubbles: true })),
      );
      assert.equal(await hover.evaluate(count), 0);
      await hover.hover();
      assert.equal(
        await hover.evaluate(
          (node) => node.getAnimations({ subtree: true })[0].effect.getKeyframes().at(-1).transform,
        ),
        'rotate(360deg)',
      );
    }
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.waitForFunction(() =>
      [...document.querySelectorAll('.loop')].every(
        (node) => !node.getAnimations({ subtree: true }).length,
      ),
    );
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.waitForFunction(() =>
      [...document.querySelectorAll('.loop')].every(
        (node) => node.getAnimations({ subtree: true }).length,
      ),
    );
    const active = await page.evaluateHandle(() => document.getAnimations());
    await page.evaluate(() => window.dispose());
    await page.waitForFunction((list) => list.every((a) => a.playState === 'idle'), active);
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
});
