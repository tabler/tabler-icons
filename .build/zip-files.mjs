import Zip from 'adm-zip';
import { getAliases, getPackageJson, HOME_DIR } from './helpers.mjs';
import { resolve } from 'path';

const p = getPackageJson();
const zip = new Zip();

zip.addLocalFile(resolve(HOME_DIR, `.github/og.png`), '.', 'tabler-icons.png');

// The archive holds every icon once: the copies the packages keep under old
// icon names (aliases) are left out.
const aliasFiles = new Set(
  Object.entries(getAliases(true)).flatMap(([type, aliases]) =>
    Object.keys(aliases).map((name) => `${type}/${name}`),
  ),
);
// The filter gets the path inside the archive, e.g. `svg/outline/home.svg`
const withoutAliases = (file) =>
  !aliasFiles.has(
    file
      .replace(/\\/g, '/')
      .replace(/^[^/]+\//, '')
      .replace(/\.[^./]+$/, ''),
  );

for (const [dir, zipPath] of [
  ['icons', 'svg'],
  ['icons-png', 'png'],
  ['icons-pdf', 'pdf'],
  ['icons-eps', 'eps'],
]) {
  zip.addLocalFolder(resolve(HOME_DIR, `packages/${dir}/icons/`), zipPath, withoutAliases);
}
zip.addLocalFolder(resolve(HOME_DIR, `packages/icons-webfont/dist`), 'webfont');

zip.writeZip(resolve(HOME_DIR, `packages-zip/tabler-icons-${p.version}.zip`));
