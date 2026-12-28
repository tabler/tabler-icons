/**
 * Package descriptor of `@tabler/icons-react`: what the package recipe
 * (.build/package-recipe.mjs) needs to know about this framework package.
 */

/**
 * The icon as a data URI for the editor preview: the same picture, without
 * the parts that do not show (whitespace, classes, the empty bounding box).
 * Every byte counts here, the previews are most of the declaration file.
 */
const previewUri = (svg) => {
  const compact = svg
    .replace(/\s+/g, ' ')
    .replace(/ class="[^"]*"/, '')
    .replace(/<path stroke="none" d="M0 0h24v24H0z" fill="none" ?\/>/, '')
    .replace(/ *(\/?>) */g, '$1')
    .trim();
  return `data:image/svg+xml;base64,${Buffer.from(compact).toString('base64')}`;
};

const componentTemplate = ({ type, name, namePascal, children, svg }) => {
  return `\
import createReactComponent from '../createReactComponent';
import { IconNode } from '../types';

export const __iconNode: IconNode = ${JSON.stringify(children)}

/**
 * @preview ![img](${previewUri(svg)}) - https://tabler.io/icons/icon/${name}
 */
const Icon${namePascal} = /* @__PURE__ */ createReactComponent('${type}', '${name}', '${namePascal}', __iconNode);

export default Icon${namePascal};`;
};

/** @type {import('../../.build/package-recipe.mjs').PackageDescriptor} */
export default {
  name: 'icons-react',
  layout: 'default',
  componentTemplate,
  pascalCase: true,
  external: ['react'],
  compactIcons: true,
  iconDts: `\
import type { IconNode, TablerIcon } from './tabler-icons-react.js';

export declare const __iconNode: IconNode;
declare const Icon: TablerIcon;
export default Icon;
`,
};
