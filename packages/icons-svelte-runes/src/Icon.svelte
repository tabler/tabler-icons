<script lang="ts">
  import type { IconAnimation, MotionBinding } from './icons/motion/bridge.js';
  import defaultAttributes from './defaultAttributes';
  import type { IconNode } from './types';
  import type { Snippet } from 'svelte';

  interface Props {
    motionBinding?: MotionBinding;
    motion?: IconAnimation;
    type: 'outline' | 'filled';
    name: string;
    color?: string;
    size?: number | string;
    stroke?: number | string;
    iconNode: IconNode;
    class?: string;
    children?: Snippet;
    [key: string]: unknown; // For rest props
  }

  let {
    motion = false,
    motionBinding,
    type,
    name,
    color = 'currentColor',
    size = 24,
    stroke = 2,
    iconNode,
    class: className = '',
    children,
    ...restProps
  }: Props = $props();

  // Derive the fill/stroke attributes based on type
  const typeAttributes = $derived(
    type === 'filled' ? { fill: color } : { 'stroke-width': stroke, stroke: color },
  );

  // Derive the full class name
  const fullClassName = $derived(`tabler-icon tabler-icon-${name}${className ? ` ${className}` : ''}`);

  function play(node: SVGGElement, value: IconAnimation) {
    const binding = motionBinding!;
    binding.mount(node, value);
    return {
      update(next: IconAnimation) {
        binding.mount(node, next);
      },
      destroy() {
        binding.release(node);
      },
    };
  }
</script>

<svg
  {...defaultAttributes[type]}
  {...restProps}
  width={size}
  height={size}
  color={color === 'currentColor' ? undefined : color}
  class={fullClassName}
  {...typeAttributes}
>
  {#if motion && motionBinding}
    <g use:play={motion}>
      {#each iconNode as [tag, attrs]}
        <svelte:element this={tag} {...attrs} />
      {/each}
    </g>
  {:else}
    {#each iconNode as [tag, attrs]}
      <svelte:element this={tag} {...attrs} />
    {/each}
  {/if}
  {#if children}
    {@render children()}
  {/if}
</svg>
