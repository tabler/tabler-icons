export interface MotionIcon {
  paths: {
    d: string;
    hidden?: boolean;
    width?: number;
    dash?: number | string;
    fill?: 'paper' | 'solid';
    clip?: number[];
  }[];
  tracks: {
    target: number | 'root';
    frames: PropertyIndexedKeyframes;
    duration: number;
    delay: number;
    easing: string;
    origin: number[];
    draw?: boolean;
  }[];
}

export interface PlaybackOptions {
  speed?: number;
  delay?: number;
}

const active = new WeakMap<SVGSVGElement, { animations: Animation[]; traces: Element[] }>();

export function stopMotion(svg: SVGSVGElement) {
  const state = active.get(svg);
  if (!state) return;
  active.delete(svg);
  for (const animation of state.animations) animation.cancel();
  for (const trace of state.traces) trace.remove();
}

export function reduced(svg: SVGSVGElement) {
  return (
    svg.ownerDocument.defaultView?.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false
  );
}

export function playMotion(svg: SVGSVGElement, icon: MotionIcon, options: PlaybackOptions = {}) {
  return runMotion(svg, icon, options, false);
}

export async function runMotion(
  svg: SVGSVGElement,
  icon: MotionIcon,
  { speed = 1, delay = 0 }: PlaybackOptions,
  repeat: boolean,
) {
  const root = svg.querySelector<SVGGElement>(':scope > g');
  if (!root || !root.animate) return;
  if (!(speed > 0 && Number.isFinite(speed) && Number.isFinite(delay)))
    throw new RangeError('Expected positive speed and finite delay');
  stopMotion(svg);
  const paths = root.querySelectorAll<SVGPathElement>('path[data-index]');
  const tracks: MotionIcon['tracks'] = reduced(svg)
    ? [
        {
          target: 'root',
          frames: { opacity: [1, 0.65, 1] },
          duration: 380,
          delay: 0,
          easing: 'ease-in-out',
          origin: [],
        },
      ]
    : icon.tracks;
  const animations: Animation[] = [],
    traces: Element[] = [];
  const state = { animations, traces };
  active.set(svg, state);
  try {
    do {
      animations.length = 0;
      traces.length = 0;
      for (const track of tracks) {
        const node = track.target === 'root' ? root : paths[track.target];
        const frames = { ...track.frames };
        if (track.draw && track.target !== 'root') {
          const length = paths[track.target].getTotalLength() + 1;
          frames['strokeDasharray'] = [length, length];
          frames['strokeDashoffset'] = [0, length, length, 0, 0];
          const trace = node.cloneNode(false) as Element;
          trace.removeAttribute('data-index');
          trace.classList.add('trace');
          trace.setAttribute('opacity', '.32');
          node.before(trace);
          traces.push(trace);
        }
        if (frames['transform']) {
          const origin = track.origin.map((n) => n + 'px').join(' ');
          frames['transformOrigin'] = [origin, origin];
        }
        const animation = node.animate(frames, {
          duration: track.duration,
          delay: delay + track.delay,
          easing: track.easing,
        });
        animations.push(animation);
        animation.playbackRate = speed;
        if (track.draw) {
          const trace = traces[traces.length - 1];
          animation.onfinish = animation.oncancel = () => trace?.remove();
        }
      }
      const settled = await Promise.allSettled(animations.map((a) => a.finished));
      for (const trace of traces) trace.remove();
      if (!animations.length || settled.some((result) => result.status === 'rejected')) break;
    } while (repeat && active.get(svg) === state && svg.isConnected && !reduced(svg));
  } finally {
    if (active.get(svg) === state) stopMotion(svg);
  }
}
