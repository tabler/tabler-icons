// Renders the release video for X: a 1080×1080 page (.build/release-video/index.html)
// stepped frame by frame in headless Chrome and encoded with ffmpeg.
//
//   pnpm run release-video                          → video of the version in package.json
//   pnpm run release-video --version 3.60.0         → another release
//   pnpm run release-video --spotlight robot-ai     → family member shown big
//   pnpm run release-video --stills 2.5,5,18        → PNG frames at these seconds
//
// Output goes to .build/release-video/out/. Needs Google Chrome (or CHROME_PATH)
// and ffmpeg on the PATH.
import { spawn, execSync } from 'child_process';
import { mkdirSync, writeFileSync } from 'fs';
import path from 'path';
import minimist from 'minimist';
import { chromium } from 'playwright-core';
import { HOME_DIR, getAllIcons, getIconsReleasedIn, getPackageJson } from './helpers.mjs';
import { releaseVideoData } from './release-video-data.mjs';

const argv = minimist(process.argv.slice(2), { string: ['version', 'spotlight', 'stills'] });
const version = argv.version || getPackageJson().version;
const DIR = path.join(HOME_DIR, '.build', 'release-video');
const OUT = path.join(DIR, 'out');
const FPS = 60;
const SIZE = 1080;
const SCALE = 2; // 2160×2160

const released = getIconsReleasedIn(version);
if (!released.length) {
  console.error(`No icons were released in ${version}.`);
  process.exit(1);
}

const data = releaseVideoData({
  version,
  allIcons: getAllIcons(),
  released,
  spotlight: argv.spotlight,
});
writeFileSync(path.join(DIR, 'data.js'), `window.RELEASE = ${JSON.stringify(data)};\n`);
console.log(
  `${version}: ${released.length} new icons` +
    (data.family
      ? `, family "-${data.family.suffix}" (${data.family.members.length}), spotlight ${data.family.spotlight}`
      : ''),
);

mkdirSync(OUT, { recursive: true });

const browser = await chromium.launch({
  channel: process.env.CHROME_PATH ? undefined : 'chrome',
  executablePath: process.env.CHROME_PATH || undefined,
  args: ['--force-color-profile=srgb', '--allow-file-access-from-files'],
});
const page = await browser.newPage({
  viewport: { width: SIZE, height: SIZE },
  deviceScaleFactor: SCALE,
});
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
await page.goto('file://' + path.join(DIR, 'index.html'));
await page.evaluate(() => document.fonts.ready);
await page.waitForTimeout(300);
if (errors.length) throw new Error(errors.join('\n'));

// The page exposes render(t) and DURATION on window (see index.html).
/** @type {() => number} */
const getDuration = () => /** @type {any} */ (window).DURATION;
/** @type {(t: number) => void} */
const renderAt = (t) => /** @type {any} */ (window).render(t);

const duration = await page.evaluate(getDuration);

if (argv.stills) {
  for (const t of argv.stills.split(',').map(Number)) {
    await page.evaluate(renderAt, t);
    const file = path.join(OUT, `still-${t}.png`);
    await page.screenshot({ path: file });
    console.log(file);
  }
} else {
  execSync('command -v ffmpeg', { stdio: 'ignore' });
  const file = path.join(OUT, `tabler-icons-${data.short}-${Math.round(duration)}s.mp4`);
  // H.264 high@5.2, yuv420p, faststart: plays on X and in QuickTime.
  const ff = spawn(
    'ffmpeg',
    [
      '-v',
      'error',
      '-y',
      '-f',
      'image2pipe',
      '-framerate',
      String(FPS),
      '-c:v',
      'png',
      '-i',
      '-',
      '-c:v',
      'libx264',
      '-preset',
      'slow',
      '-crf',
      '14',
      '-pix_fmt',
      'yuv420p',
      '-profile:v',
      'high',
      '-level',
      '5.2',
      '-colorspace',
      'bt709',
      '-color_primaries',
      'bt709',
      '-color_trc',
      'bt709',
      '-movflags',
      '+faststart',
      file,
    ],
    { stdio: ['pipe', 'ignore', 'inherit'] },
  );
  /** @type {Promise<void>} */
  const done = new Promise((resolve, reject) =>
    ff.on('close', (code) => (code ? reject(new Error(`ffmpeg exited with ${code}`)) : resolve())),
  );
  const frames = Math.round(duration * FPS);
  for (let i = 0; i < frames; i++) {
    await page.evaluate(renderAt, i / FPS);
    const buf = await page.screenshot({ type: 'png' });
    if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once('drain', r));
    if (i % 120 === 0) console.log(`frame ${i}/${frames}`);
  }
  ff.stdin.end();
  await done;
  console.log(file);
}

await browser.close();
