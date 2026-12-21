import {
  defineComponent,
  h,
  mergeProps,
  shallowRef,
  watchPostEffect,
  type PropType,
  type VNode,
} from 'vue';
import { handlers, render } from './render.js';
import { mountMotion, withPreset, type ComponentOptions } from './component.js';
import type { MotionIcon } from './player.js';

export const options = {
  size: { type: [Number, String], default: undefined },
  stroke: { type: [Number, String], default: undefined },
  color: { type: String, default: undefined },
  speed: { type: Number, default: undefined },
  delay: { type: Number, default: undefined },
  interactive: { type: Boolean, default: true },
  animate: { type: String as PropType<ComponentOptions['animate']>, default: undefined },
  preset: { type: String as PropType<ComponentOptions['preset']>, default: undefined },
};
export const IconMotion = defineComponent({
  name: 'IconMotion',
  inheritAttrs: false,
  props: { ...options, icon: { type: Object as PropType<MotionIcon>, required: true } },
  setup(props, { attrs }) {
    const svg = shallowRef<SVGSVGElement>();
    watchPostEffect((cleanup) => {
      if (svg.value) {
        const { icon, preset, animate, speed, delay, interactive } = props;
        cleanup(
          mountMotion(svg.value, withPreset(icon, preset), { animate, speed, delay, interactive }),
        );
      }
    });
    return () => {
      const icon = withPreset(props.icon, props.preset);
      const { onPointerEnter, ...events } = handlers(icon, props);
      return render<VNode>(
        (tag, values, children) =>
          h(
            tag,
            values.xmlns
              ? mergeProps(values, attrs, { ref: svg, ...events, onPointerenter: onPointerEnter })
              : values,
            children,
          ),
        icon,
        props,
      );
    };
  },
});
