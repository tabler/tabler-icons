// Waits until the current version of every public workspace package can be
// read from the npm registry.
//
// npm accepts a published version before it serves it: for several minutes the
// registry answers 404 for the version, yet rejects another publish of it
// ("Cannot publish over previously staged version"). `changeset publish` asks
// the registry which packages are missing, so a release run that starts in
// that window tries to publish them again and fails. The release workflow runs
// this script after publishing, the next run starts only when it is done.
//
// The delay is usually a few minutes, but it has taken almost an hour for a
// large package (@tabler/icons-angular 3.58.0). Running out of time is not a
// failure of the release: the packages were already published, so the script
// leaves a warning on the run instead of failing it.
//
//   --timeout <minutes>   how long to wait (default: 90)
//   --interval <seconds>  pause between the checks (default: 15)
import { readFileSync } from 'fs';
import { globSync } from 'glob';
import { resolve } from 'path';
import { PACKAGES_DIR, getArgvs } from './helpers.mjs';

const REGISTRY = 'https://registry.npmjs.org';

const { timeout = 90, interval = 15 } = getArgvs();

const packages = globSync('*/package.json', { cwd: PACKAGES_DIR })
  .map((file) => JSON.parse(readFileSync(resolve(PACKAGES_DIR, file), 'utf-8')))
  .filter((pkg) => !pkg.private)
  .map(({ name, version }) => ({ name, version }))
  .sort((a, b) => a.name.localeCompare(b.name));

// A network error or an answer other than 200 counts as "not there yet", the
// check is simply repeated
const isAvailable = async ({ name, version }) => {
  try {
    const response = await fetch(`${REGISTRY}/${name.replace('/', '%2f')}/${version}`, {
      headers: { accept: 'application/json' },
      signal: AbortSignal.timeout(30_000),
    });
    return response.status === 200;
  } catch {
    return false;
  }
};

const sleep = (seconds) => new Promise((done) => setTimeout(done, seconds * 1000));

const deadline = Date.now() + timeout * 60 * 1000;
let pending = packages;

while (true) {
  const results = await Promise.all(pending.map(isAvailable));
  const available = pending.filter((_, index) => results[index]);
  pending = pending.filter((_, index) => !results[index]);

  available.forEach(({ name, version }) => console.log(`${name}@${version} is available`));

  if (!pending.length) {
    break;
  }

  if (Date.now() >= deadline) {
    const list = pending.map(({ name, version }) => `${name}@${version}`).join(', ');
    // GitHub Actions shows the `::warning::` line as an annotation of the run
    console.log(
      `\n::warning title=Packages not on npm yet::Not available on npm after ${timeout} minutes: ${list}. A release run started before they appear may fail to publish them again.`,
    );
    process.exit(0);
  }

  console.log(`Waiting for ${pending.length} of ${packages.length} packages...`);
  await sleep(interval);
}

console.log(`\nAll ${packages.length} packages are available on npm`);
