<script lang="ts">
  import type { IconAnimation, MotionBinding } from './icons/motion/bridge.js';
  import defaultAttributes from './defaultAttributes';
  import type { IconNode } from './types';

  export let motionBinding: MotionBinding | undefined = undefined;
  export let motion: IconAnimation = false;
  export let type: 'outline' | 'filled';
  export let name: string;
  export let color: string = 'currentColor';
  export let size: number | string = 24;
  export let stroke: number | string = 2;
  export let iconNode: IconNode;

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
  {...$$restProps}
  width={size}
  height={size}
  color={color === 'currentColor' ? undefined : color}
  class={`tabler-icon tabler-icon-${name}${$$props.class ? ` ${$$props.class}` : ''}`}
  {...type === 'filled'
    ? {
        fill: color,
      }
    : {
        'stroke-width': stroke,
        stroke: color,
      }}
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
  <slot />
</svg>
