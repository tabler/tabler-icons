import type { Preset } from './icons.js';

type Trigger = 'hover' | 'click' | 'loop';
export type IconAnimation =
  | boolean
  | Trigger
  | {
      trigger?: Trigger;
      preset?: Preset;
      speed?: number;
      delay?: number;
    };

export type Settings = { animate: Trigger; preset?: Preset; speed?: number; delay?: number };
type LoadMotion = () => Promise<{
  attach: (group: SVGGElement, settings: Settings, clicked: boolean) => () => void;
}>;

const mounted = new WeakMap<SVGGElement, { key: string; dispose: () => void; released: boolean }>();

// A new callback ref can replace the old one in the same commit.
// Defer teardown so a rerender doesn't restart an unchanged animation.
function releaseMotion(group: SVGGElement) {
  const entry = mounted.get(group);
  if (!entry) return;
  entry.released = true;
  Promise.resolve().then(() => {
    if (entry.released && mounted.get(group) === entry) {
      mounted.delete(group);
      entry.dispose();
    }
  });
}

function mountGroup(group: SVGGElement, load: LoadMotion, value: IconAnimation) {
  const {
    trigger = 'hover',
    preset,
    speed,
    delay,
  } = typeof value === 'object'
    ? value
    : { trigger: typeof value === 'string' ? value : undefined };
  const settings = { animate: trigger, preset, speed, delay };
  const key = JSON.stringify(settings);
  const existing = mounted.get(group);
  if (existing?.key === key) {
    existing.released = false;
    return;
  }
  existing?.dispose();
  const svg = group.ownerSVGElement!;
  let clicked = false;
  const remember = () => {
    clicked = true;
  };
  if (trigger === 'click') svg.addEventListener('click', remember);
  const clear = () => svg.removeEventListener('click', remember);
  const entry = { key, dispose: clear, released: false };
  mounted.set(group, entry);
  load()
    .then(({ attach }) => {
      clear();
      if (mounted.get(group) === entry && !entry.released)
        entry.dispose = attach(group, settings, clicked);
    })
    .catch((error) => {
      clear();
      console.warn('Unable to load Tabler motion', error);
    });
}

// Pass this small binding only to icons with animation metadata.
export function motionFor(load: LoadMotion) {
  return {
    mount: (group: SVGGElement, value: IconAnimation) => mountGroup(group, load, value),
    release: releaseMotion,
  };
}
export type MotionBinding = ReturnType<typeof motionFor>;
