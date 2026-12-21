import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { chromium } from 'playwright-core';
import sharp from 'sharp';
import { readMotion, renderPreview } from './preview.mjs';
import { changedIcons, measure, sampleTimes } from './metrics.mjs';

const output = 'motion-report';
const steps = 20;
const sizes = [16, 24, 64];
const cellWidth = 184,
  cellHeight = 116;
const labelHeight = 24;
const positions = [18, 54, 104];
const review = process.argv.includes('--report');
const args = process.argv.slice(2).filter((arg) => arg !== '--report');
const selected = args.length ? new Set(args) : null;
const failures = [],
  warnings = [];
const issues = new Set();
const measurements = [];

function record(list, name, reason) {
  const key = name + ': ' + reason;
  if (!issues.has(key)) {
    list.push(key);
    issues.add(key);
  }
}

function fromDiff() {
  const base = process.env.BASE_SHA;
  if (!base) return null;
  if (!/^[a-f0-9]{40}$/.test(base)) throw new Error('Invalid BASE_SHA');
  return changedIcons(
    execFileSync('git', ['diff', '--name-only', base + '...HEAD'], { encoding: 'utf8' }).split(
      '\n',
    ),
  );
}

const icons = readMotion(selected ?? fromDiff());
const names = Object.keys(icons);
if (selected)
  for (const name of selected)
    if (!Object.hasOwn(icons, name)) throw new Error('Unknown motion icon ' + name);
if (!names.length) {
  console.log('No animations affected');
  process.exit(0);
}

if (review) mkdirSync(output, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome' });
try {
  for (let i = 0; i < names.length; i += 30) await renderBatch(names.slice(i, i + 30), i / 30 + 1);
} finally {
  await browser.close();
}

const summary =
  [
    '### Tabler Motion',
    '',
    names.length +
      ' animated icons · 16, 24 and 64 px · ' +
      failures.length +
      ' errors · ' +
      warnings.length +
      ' warnings',
    ...failures.map((s) => '- ❌ ' + s),
    ...warnings.map((s) => '- ⚠️ ' + s),
  ].join('\n') + '\n';
console.log(summary);
if (review) {
  const report = [
    summary,
    'GIFs synchronize motion to 800 ms. Duration is the original playback time.',
    'Minimum ink is relative to the resting icon. Overflow is measured in SVG units at 64 px.',
    '',
    '| Icon | GIF sheet | Duration | Minimum ink | Overflow |',
    '| --- | --- | ---: | ---: | ---: |',
    ...measurements,
    '',
  ];
  writeFileSync(join(output, 'report.md'), report.join('\n'));
}
if (failures.length) process.exitCode = 1;

async function renderBatch(batch, number) {
  const cols = Math.min(5, batch.length);
  const width = cols * cellWidth,
    height = Math.ceil(batch.length / cols) * cellHeight;
  const page = await browser.newPage({
    viewport: { width, height },
    reducedMotion: 'no-preference',
  });
  page.on('pageerror', (err) => record(failures, 'browser', err.message));
  page.on('console', (msg) => {
    if (msg.type() === 'error') record(failures, 'browser', msg.text());
  });
  await page.route('**/*', (route) => route.abort());
  const subset = Object.fromEntries(batch.map((name) => [name, icons[name]]));
  await page.setContent(renderPreview(subset));
  await page.addStyleTag({
    content: `
    :root.dark {--paper:white;--ink:black;--bg:white}
    body {display:grid;grid-template-columns:repeat(${cols},${cellWidth}px)}
    section {position:relative;height:${cellHeight}px;overflow:hidden}
    button {position:absolute;top:0;height:${cellHeight - labelHeight}px;pointer-events:none}
    button>svg {overflow:visible}
    small {display:block;text-align:center;position:absolute;bottom:8px;width:100%;font:12px monospace;color:#475569}
  `,
  });
  // The preview script defines play() in the same page. Only the test layout differs.
  await page.addScriptTag({
    content: "document.addEventListener('click', event=>play(event.target))",
  });
  await page.evaluate(
    ({ batch, sizes, positions }) => {
      const sections = batch.map((name) => {
        const section = document.createElement('section');
        const nodes = [...document.querySelectorAll('button[data-name="' + name + '"]')];
        // The gallery may be filtered. Use the preview's own binding for all sizes.
        sizes.forEach((size, i) => {
          const tile = document.createElement('button');
          tile.dataset.name = name;
          const svg = /** @type {SVGSVGElement} */ (nodes[0].querySelector('svg').cloneNode(true));
          svg.setAttribute('width', String(size));
          svg.setAttribute('height', String(size));
          tile.style.left = positions[i] + 'px';
          tile.append(svg);
          section.append(tile);
        });
        const label = document.createElement('small');
        label.textContent = name;
        section.append(label);
        return section;
      });
      document.body.replaceChildren(...sections);
    },
    { batch, sizes, positions },
  );
  const shot = async () =>
    sharp(await page.screenshot())
      .greyscale()
      .raw()
      .toBuffer();
  const rest = await shot();
  const originals = batch.map((name) => icons[name].source);
  await page.evaluate((originals) => {
    document.querySelectorAll('section').forEach((section, i) => {
      for (const root of section.querySelectorAll('button>svg>g')) {
        const staticGroup = document.createElementNS(root.namespaceURI, 'g');
        for (const d of originals[i]) {
          const path = document.createElementNS(root.namespaceURI, 'path');
          path.setAttribute('d', d);
          staticGroup.append(path);
        }
        root.before(staticGroup);
        root.setAttribute('visibility', 'hidden');
      }
    });
  }, originals);
  const baseline = await shot();
  const animations = await page.evaluateHandle(() => {
    return Array.from(document.querySelectorAll('section'), (section) => {
      const group = [];
      for (const button of section.querySelectorAll('button')) {
        const root = button.querySelector('svg>g:last-child');
        root.previousElementSibling.remove();
        root.removeAttribute('visibility');
        button.click();
        const running = root.getAnimations({ subtree: true });
        if (!running.length) throw new Error('Missing animation for ' + button.dataset.name);
        for (const animation of running) {
          animation.pause();
          animation.currentTime = 0;
          group.push(animation);
        }
      }
      return group;
    });
  });
  const times = batch.map((name) => sampleTimes(icons[name].tracks, steps));
  const results = batch.map(() => ({ delta: 0, ink: Infinity, overflow: 0, time: 0 }));
  function inspect(pixels, reference, phase, clocks) {
    batch.forEach((name, i) => {
      const result = results[i];
      sizes.forEach((size, j) => {
        const x = (i % cols) * cellWidth + positions[j];
        const y = Math.floor(i / cols) * cellHeight + (cellHeight - labelHeight - size) / 2;
        const metrics = measure(pixels, reference, width, x, y, size, j === 2 ? 12 : 5);
        if (phase === 'motion') {
          result.delta = Math.max(result.delta, metrics.delta);
          result.ink = Math.min(result.ink, metrics.ink);
          if (size === 64 && metrics.overflow > result.overflow) {
            result.overflow = metrics.overflow;
            result.time = clocks[i];
          }
        } else if (phase === 'last') {
          if (size === 64 && metrics.delta > 0.16)
            record(warnings, name, 'visible jump at the end (' + metrics.delta.toFixed(2) + ')');
        } else if (metrics.ink < 0.05 || metrics.delta > (phase === 'source' ? 0.08 : 0.01)) {
          record(
            failures,
            name,
            phase + ' mismatch at ' + size + ' px ' + metrics.delta.toFixed(3),
          );
        }
      });
    });
  }
  inspect(rest, baseline, 'source', []);
  const frames = [];
  async function sample(clocks, phase) {
    await animations.evaluate((groups, times) => {
      groups.forEach((group, i) =>
        group.forEach((animation) => {
          animation.currentTime = times[i];
        }),
      );
    }, clocks);
    const pixels = await shot();
    inspect(pixels, rest, phase, clocks);
    return pixels;
  }
  for (let f = 0; f < steps; f++) {
    const pixels = await sample(
      times.map((t) => t.frames[f]),
      'motion',
    );
    if (review) frames.push(pixels);
  }
  for (let f = 0; f < Math.max(...times.map((t) => t.probes.length)); f++) {
    await sample(
      times.map((t) => t.probes[f] ?? 0),
      'motion',
    );
  }
  await sample(
    times.map((t) => t.end * 0.9999),
    'last',
  );
  await animations.evaluate((groups) => {
    for (const group of groups) for (const animation of group) animation.finish();
  });
  await page.waitForFunction(() => !document.querySelector('.trace,.playing'));
  // Drop cached compositor layers before comparing to the original vector raster.
  await page.evaluate(() => {
    document.body.style.display = 'none';
    void document.body.offsetWidth;
    document.body.style.display = '';
  });
  inspect(await shot(), rest, 'end', []);
  await page.close();
  batch.forEach((name, i) => {
    const { delta, ink, overflow, time } = results[i];
    if (review) {
      const link = `[${number}](motion-${number}.gif)`;
      measurements.push(
        `| ${name} | ${link} | ${times[i].end} ms | ${(ink * 100).toFixed(1)}% | ${overflow.toFixed(2)} |`,
      );
    }
    if (delta < 0.01) record(failures, name, 'no visible motion');
    if (ink < 0.05) record(warnings, name, 'nearly invisible during playback');
    if (overflow > 0)
      record(
        warnings,
        name,
        'viewBox overflow ' + overflow.toFixed(2) + ' units at ' + Math.round(time) + ' ms',
      );
  });
  if (review) {
    frames.push(rest);
    const raw = {
      width,
      height: height * frames.length,
      pageHeight: height,
      channels: /** @type {1} */ (1),
    };
    await sharp(Buffer.concat(frames), { raw })
      .gif({ loop: 0, delay: [...frames.slice(1).map(() => 40), 850], effort: 3 })
      .toFile(join(output, 'motion-' + number + '.gif'));
  }
}
