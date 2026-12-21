import type { IconAnimation } from './bridge.js';

export function motionAttributes(name: string, motion?: IconAnimation) {
  if (!motion) return {};
  const {
    trigger = 'hover',
    preset,
    speed,
    delay,
  } = typeof motion === 'object'
    ? motion
    : { trigger: typeof motion === 'string' ? motion : undefined };
  return {
    'data-tabler-icon': name,
    'data-animate': trigger,
    'data-motion-preset': preset,
    'data-motion-speed': speed,
    'data-motion-delay': delay,
  };
}
