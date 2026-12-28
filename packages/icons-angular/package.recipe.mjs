/**
 * Package descriptor of `@tabler/icons-angular`: what the package recipe
 * (.build/package-recipe.mjs) needs to know about this framework package.
 */

const componentTemplate = ({ type, name, namePascal, children }) => {
  const nodes = JSON.stringify(Array.isArray(children) ? children : [children]);

  return `import { TablerIcon } from '../types';

const ${namePascal}: TablerIcon = {
  name: '${name}',
  type: '${type}',
  nodes: ${nodes}
};

export default ${namePascal};`;
};

/** @type {import('../../.build/package-recipe.mjs').PackageDescriptor} */
export default {
  name: 'icons-angular',
  layout: 'angular',
  componentTemplate,
  // the nodes are rendered attribute by attribute, a `key` would end up in the DOM
  key: false,
  compactIcons: true,
  iconDts: `\
import type { TablerIcon } from '../types/tabler-icons-angular.js';

declare const Icon: TablerIcon;
export default Icon;
`,
};
