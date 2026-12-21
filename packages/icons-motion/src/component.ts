import { presetTracks } from './icons.js';
import { stopMotion, runMotion, type MotionIcon } from './player.js';
import type { TriggerOptions } from './render.js';

export interface ComponentOptions extends TriggerOptions {
  preset?: keyof typeof presetTracks;
}

export function withPreset(icon: MotionIcon, preset: ComponentOptions['preset']): MotionIcon {
  if (!preset) return icon;
  const track = presetTracks[preset];
  if (!Object.prototype.hasOwnProperty.call(presetTracks, preset))
    throw new Error('Unknown motion preset: ' + preset);
  const tracks = track.draw
    ? icon.paths.flatMap((part, target) => (part.hidden ? [] : [{ ...track, target }]))
    : [track];
  return { paths: icon.paths, tracks };
}

// Start the next pass only after every track (including delayed tracks) finishes.
export function mountMotion(svg: SVGSVGElement, icon: MotionIcon, options: TriggerOptions) {
  const stop = () => stopMotion(svg);
  if (options.animate !== 'loop' || options.interactive === false) return stop;
  const media = svg.ownerDocument.defaultView?.matchMedia?.('(prefers-reduced-motion: reduce)');
  const update = () => {
    stop();
    if (!media?.matches) void runMotion(svg, icon, options, true);
  };
  update();
  media?.addEventListener('change', update);
  return () => {
    media?.removeEventListener('change', update);
    stop();
  };
}
