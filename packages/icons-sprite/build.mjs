import fs from 'fs';
import { getAliases, getAllIcons } from '../../.build/helpers.mjs';

const icons = getAllIcons(true);
const aliases = getAliases(true);

fs.mkdirSync('dist', { recursive: true });

const buildSprite = () => {
  Object.entries(icons).forEach(([type, iconsInCategory]) => {
    let svgContent = '';
    console.log(`Building ${type} sprite...`);

    const symbol = (name, content) =>
      `<symbol id="tabler-${type == 'outline' ? '' : `${type}-`}${name}" viewBox="0 0 24 24" fill="${type == 'outline' ? 'none' : 'currentColor'}" stroke="${type == 'outline' ? 'currentColor' : 'none'}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${content}</symbol>`;
    const contents = new Map();

    iconsInCategory.forEach((icon) => {
      const svgFileContent = icon.content
        .replace(/<svg[^>]+>/g, '')
        .replace(/<\/svg>/g, '')
        .replace(/\n+/g, '')
        .replace(/>\s+</g, '><')
        .replace(/<path stroke="none" d="M0 0h24v24H0z" fill="none"\s*\/>/, '')
        .trim();

      contents.set(icon.name, svgFileContent);
      svgContent += symbol(icon.name, svgFileContent);
    });

    // Old icon names keep their symbol, with the content of the renamed icon
    Object.entries(aliases[type]).forEach(([from, to]) => {
      svgContent += symbol(from, contents.get(to));
    });

    let svg = `<svg xmlns="http://www.w3.org/2000/svg"><defs>${svgContent}</defs></svg>`;

    fs.writeFileSync(`dist/tabler-sprite${type == 'outline' ? '' : `-${type}`}.svg`, svg);

    if (type == 'outline') {
      fs.writeFileSync(`dist/tabler-sprite-nostroke.svg`, svg.replace(/stroke-width="2"\s/g, ''));
    }
  });
};

buildSprite();
