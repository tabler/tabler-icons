/**
 * Package descriptor of `@tabler/icons-svelte-runes` (Svelte 5): what the package recipe
 * (.build/package-recipe.mjs) needs to know about this framework package.
 */

import { generateMotion } from '../../.build/motion/generate.mjs';
let motion;
const componentTemplate = ({ type, name, children }) => {
  motion ??= generateMotion('icons-svelte-runes');
  const { imports, binding } = motion(name);
  return `\
<script lang="ts">
${imports}import Icon from '../Icon.svelte';
import type { IconNode, IconProps } from '../types.js';
import type { Snippet } from 'svelte';

interface Props extends IconProps {
  children?: Snippet;
}

let { children, ...props }: Props = $props();

${binding ? 'const motionBinding = ' + binding + ';' : ''}
const iconNode: IconNode = ${JSON.stringify(children)};
</script>
<Icon type="${type}" name="${name}" {...props} iconNode={iconNode}${binding ? ' {motionBinding}' : ''} {children} />
`;
};

/** @type {import('../../.build/package-recipe.mjs').PackageDescriptor} */
export default {
  name: 'icons-svelte-runes',
  layout: 'svelte',
  componentTemplate,
};
