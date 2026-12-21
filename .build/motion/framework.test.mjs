import { test } from 'node:test';
import assert from 'node:assert/strict';
import { resolve, basename } from 'node:path';
import { build } from 'esbuild';
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { chromium } from 'playwright-core';

// Exercise the package root after Rollup, with code splitting enabled. IconAlarm
// and IconAccessible are present in both full builds and the CI subset.
const clients = {
  preact: `
 import {h,render as mount} from 'preact'
 import {IconAlarm, IconAccessible} from '@tabler/icons-preact'
 const main=document.querySelector('main')
 const root={unmount:()=>mount(null,main)}
 function render(motion){
 mount([h(IconAlarm,{title:'Alarm',size:36,animate:"legacy",motion},h('desc',{},'Extra')),h(IconAccessible,{motion:true})],main)
 }
 `,
  solidjs: `
 import {render as mount} from 'solid-js/web'
 import {createSignal,createComponent} from 'solid-js'
 import {IconAlarm,IconAccessible} from '@tabler/icons-solidjs'
 const [motion,render]=createSignal(false)
 const root={unmount:mount(()=>[createComponent(IconAlarm,{title:'Alarm',size:36,animate:"legacy",get motion(){return motion()},children:Object.assign(document.createElementNS('http://www.w3.org/2000/svg','desc'),{textContent:'Extra'})}),createComponent(IconAccessible,{motion:true})],document.querySelector('main'))}
 `,
  svelte: `
 import IconAlarm from '@tabler/icons-svelte/icons/alarm'
 const icon=new IconAlarm({target:document.querySelector('main'),props:{size:36,animate:"legacy"}})
 function render(motion){icon.$set({motion})}
 const root={unmount:()=>icon.$destroy()}
 `,
  'svelte-runes': `
 import IconAlarm from '@tabler/icons-svelte-runes/icons/alarm'
 import {mount,unmount} from 'svelte'
 let icon
 const root={unmount:()=>unmount(icon)}
 function render(motion){
 if(icon)unmount(icon)
 icon=mount(IconAlarm,{target:document.querySelector('main'),props:{size:36,animate:"legacy",motion}})
 }
 `,
  react: `
 import {createElement as h} from 'react'
 import {createRoot} from 'react-dom/client'
 import {IconAlarm, IconAccessible} from '@tabler/icons-react'
 const root=createRoot(document.querySelector('main'))
 function render(motion){
   root.render([h(IconAlarm,{key:'alarm',title:'Alarm',size:36,animate:"legacy",motion},h('desc',null,'Extra')),h(IconAccessible,{key:'other',motion:true})])
 }
 `,
  vue: `
 import {createApp,h,shallowRef} from 'vue'
 import {IconAlarm,IconAccessible} from '@tabler/icons-vue'
 const state=shallowRef(false)
 const root=createApp({render:()=>[h(IconAlarm,{title:'Alarm',size:36,animate:"legacy",motion:state.value},()=>h('desc','Extra')),h(IconAccessible,{motion:true})]})
 root.mount('main')
 function render(value){state.value=value}
 `,
};
for (const [framework, client] of Object.entries(clients)) {
  test(framework + ' loads motion only for animated icons', async () => {
    const svelte = framework.startsWith('svelte');
    const dir = resolve('packages/icons-' + framework);
    const bundle = await build({
      plugins: svelte
        ? [
            {
              name: 'svelte',
              setup(builder) {
                const { compile } = createRequire(resolve(dir, 'package.json'))('svelte/compiler');
                builder.onLoad({ filter: /\.svelte$/ }, ({ path }) => ({
                  contents: compile(readFileSync(path, 'utf8'), {
                    filename: path,
                    generate: framework === 'svelte' ? 'dom' : 'client',
                  }).js.code,
                }));
              },
            },
          ]
        : [],
      stdin: {
        resolveDir: resolve('packages/icons-' + framework),
        contents:
          client +
          `
 render(false)
 document.addEventListener('change',e=>render(e.detail))
 document.addEventListener('reset',()=>root.unmount())
 `,
      },
      bundle: true,
      format: 'esm',
      splitting: true,
      metafile: true,
      write: false,
      outdir: 'out',
      minify: true,
      define: {
        'process.env.NODE_ENV': '"production"',
        __VUE_OPTIONS_API__: 'true',
        __VUE_PROD_DEVTOOLS__: 'false',
        __VUE_PROD_HYDRATION_MISMATCH_DETAILS__: 'false',
      },
    });
    const files = new Map(bundle.outputFiles.map((file) => [basename(file.path), file.text]));
    const loaded = [];
    const errors = [];
    const browser = await chromium.launch({ channel: 'chrome' });
    try {
      const page = await browser.newPage({ reducedMotion: 'no-preference' });
      page.setDefaultTimeout(5000);
      page.on('pageerror', (err) => {
        errors.push(err.message);
        console.error(err.message);
      });
      await page.route('**/*', async (route) => {
        const name = new URL(route.request().url()).pathname.slice(1);
        if (!name)
          return route.fulfill({
            contentType: 'text/html',
            body: '<main></main><script type="module" src="/stdin.js"></script>',
          });
        if (!files.has(name)) return route.abort();
        loaded.push(name);
        return route.fulfill({ contentType: 'text/javascript', body: files.get(name) });
      });
      await page.goto('http://motion.test/');
      const alarm = page.locator('.tabler-icon-alarm');
      await alarm.waitFor();
      const motionFiles = () =>
        loaded
          .flatMap((file) => Object.keys(bundle.metafile.outputs['out/' + file].inputs))
          .filter((id) => id.includes('/motion/') && !id.match(/\/bridge\.m?js$/));
      assert.deepEqual(motionFiles(), []);
      assert.equal(await alarm.getAttribute('animate'), 'legacy');
      assert.equal(await page.locator('svg[motion],svg g').count(), 0);
      const change = (value) =>
        page.evaluate(
          (detail) => document.dispatchEvent(new CustomEvent('change', { detail })),
          value,
        );
      await change(true);
      await alarm.locator('g > path[data-index="0"]').waitFor();
      if (framework === 'solidjs') {
        assert.ok(loaded.some((name) => name.startsWith('alarm-')));
      } else {
        assert.ok(motionFiles().some((id) => /\/player\.m?js$/.test(id)));
        assert.deepEqual(
          motionFiles()
            .filter((id) => id.includes('/data/'))
            .map((id) => basename(id).split('.')[0]),
          ['alarm'],
        );
      }
      if (!svelte) {
        assert.equal(await alarm.locator('title').textContent(), 'Alarm');
        assert.equal(await alarm.locator('desc').textContent(), 'Extra');
      }
      assert.equal(await page.locator('.tabler-icon-accessible g,svg[motion]').count(), 0);
      await alarm.hover();
      await page.waitForFunction(() => document.getAnimations().length === 3);
      await change({ trigger: 'click', preset: 'spin', speed: 0.2 });
      await page.waitForFunction(() => document.getAnimations().length === 0);
      await alarm.locator('g > path[data-index="0"]').waitFor();
      await alarm.click();
      await page.waitForFunction(() => document.getAnimations()[0]?.playbackRate === 0.2);
      assert.equal(
        await page.evaluate(
          () =>
            /** @type {KeyframeEffect} */ (document.getAnimations()[0].effect).getKeyframes().at(-1)
              .transform,
        ),
        'rotate(360deg)',
      );
      await change('loop');
      await page.waitForFunction(() => document.getAnimations().length === 3);
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.waitForFunction(() => !document.getAnimations().length);
      await change(false);
      await alarm.locator('g').first().waitFor({ state: 'detached' });
      assert.equal(await alarm.locator(':scope > path').count(), 4);
      assert.equal(await alarm.getAttribute('width'), '36');
      await page.evaluate(() => document.dispatchEvent(new Event('reset')));
      assert.deepEqual(errors, []);
    } finally {
      await browser.close();
    }
  });
}

for (const pkg of ['icons', 'icons-astro', 'icons-hono']) {
  test(pkg + ' client enhances HTML and disposes dynamically removed icons', async () => {
    const browser = await chromium.launch({ channel: 'chrome' });
    try {
      const page = await browser.newPage({ reducedMotion: 'no-preference' });
      page.setDefaultTimeout(5000);
      const errors = [];
      page.on('pageerror', (e) => errors.push(e.message));
      const files = [];
      await page.route('**/*', (route) => {
        const name = new URL(route.request().url()).pathname.slice(1);
        if (!name)
          return route.fulfill({
            contentType: 'text/html',
            body: `<svg width="30" height="30" class="icon-tabler-alarm" viewBox="0 0 24 24"><path d="M1 1L4 5"/></svg>
        <script type="module">import {initMotion} from './index.mjs'
        document.addEventListener('reset',initMotion())</script>`,
          });
        if (!/^[a-zA-Z0-9_-]+\.mjs$/.test(name)) return route.abort();
        files.push(name);
        return route.fulfill({
          contentType: 'text/javascript',
          path: resolve('packages', pkg, 'dist/motion', name),
        });
      });
      await page.goto('http://motion.test/');
      assert.ok(!files.some((name) => name.startsWith('alarm-')));
      const svg = page.locator('svg').first();
      await svg.evaluate((node) => node.setAttribute('data-animate', 'hover'));
      await page.locator('path[data-index="0"]').waitFor();
      await svg.hover();
      await page.waitForFunction(() => document.getAnimations().length === 3);
      await svg.evaluate((node) => node.removeAttribute('data-animate'));
      await page.waitForFunction(() => document.getAnimations().length === 0);
      assert.equal(await svg.locator('path').count(), 1);
      await page.evaluate(() => {
        document.body.insertAdjacentHTML(
          'beforeend',
          '<svg data-tabler-icon="alarm" data-animate="loop" data-motion-preset="spin" data-motion-speed="0.5"><path d="M0 0h1"/></svg>',
        );
      });
      await page.waitForFunction(() => document.getAnimations()[0]?.playbackRate === 0.5);
      const animation = await page.evaluateHandle(() => document.getAnimations()[0]);
      await page.locator('[data-tabler-icon]').evaluate((el) => el.remove());
      await page.waitForFunction((anim) => anim.playState === 'idle', animation);
      await page.evaluate(() => document.dispatchEvent(new Event('reset')));
      assert.deepEqual(errors, []);
    } finally {
      await browser.close();
    }
  });
}

for (const fw of ['react', 'vue']) {
  test(fw + ' hydrates static and animated icons without replacing the server SVG', async () => {
    const dir = resolve('packages/icons-' + fw);
    const require = createRequire(resolve(dir, 'package.json'));
    const { IconAlarm } = require('@tabler/icons-' + fw);
    const h = fw === 'react' ? require('react').createElement : require('vue').h;
    const render =
      fw === 'react'
        ? require('react-dom/server').renderToString
        : require('vue/server-renderer').renderToString;
    const props = [
      { animate: 'legacy', size: 32 },
      { motion: 'click', size: 32 },
    ];
    const html = await Promise.all(props.map((p) => render(h(IconAlarm, p))));
    const bundle = await build({
      stdin: {
        resolveDir: dir,
        contents: `
 import IconAlarm from '@tabler/icons-${fw}/icons/IconAlarm'
 ${
   fw === 'react'
     ? `import {createElement as h} from 'react'
 import {hydrateRoot} from 'react-dom/client'
 const hydrate=(node,props)=>hydrateRoot(node,h(IconAlarm,props))`
     : `import {createSSRApp,h} from 'vue'
 const hydrate=(node,props)=>createSSRApp({render:()=>h(IconAlarm,props)}).mount(node)`
 }
 document.querySelectorAll('main').forEach((node,i)=>hydrate(node,${JSON.stringify(props)}[i]))
 `,
      },
      bundle: true,
      write: false,
      define: {
        'process.env.NODE_ENV': '"production"',
        __VUE_OPTIONS_API__: 'true',
        __VUE_PROD_DEVTOOLS__: 'false',
        __VUE_PROD_HYDRATION_MISMATCH_DETAILS__: 'true',
      },
    });
    const browser = await chromium.launch({ channel: 'chrome' });
    try {
      const page = await browser.newPage({ reducedMotion: 'no-preference' });
      const errors = [];
      page.on('pageerror', (err) => errors.push(err.message));
      page.on('console', (msg) => {
        if (msg.type() === 'error' || /hydration/i.test(msg.text())) errors.push(msg.text());
      });
      await page.setContent(html.map((svg) => '<main>' + svg + '</main>').join(''));
      const original = await page.evaluateHandle(() =>
        Array.from(document.querySelectorAll('svg')),
      );
      await page.addScriptTag({ content: bundle.outputFiles[0].text });
      await page.locator('path[data-index="0"]').waitFor({ timeout: 5000 });
      assert.ok(
        await original.evaluate((nodes) => nodes.length === 2 && nodes.every((n) => n.isConnected)),
      );
      assert.equal(await page.locator('svg').first().getAttribute('animate'), 'legacy');
      await page.locator('svg').last().click();
      await page.waitForFunction(() => document.getAnimations().length > 0, undefined, {
        timeout: 3000,
      });
      assert.deepEqual(errors, []);
    } finally {
      await browser.close();
    }
  });
}
