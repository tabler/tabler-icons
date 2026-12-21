import { defineComponent, h } from 'vue';
import type { MotionIcon } from './player.js';
import { IconMotion, options } from './vue-component.js';

export { IconMotion };

export function createComponent(name: string, icon: MotionIcon) {
  return defineComponent({
    name,
    inheritAttrs: false,
    props: options,
    setup(props, { attrs }) {
      return () => h(IconMotion, { ...attrs, ...props, icon });
    },
  });
}
