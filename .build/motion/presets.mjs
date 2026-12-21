// Coordinates are in the 24 × 24 viewBox. A gesture eases each segment separately.
export const beats = [0, 0.28, 0.54, 0.73, 1];
const accent = [0, 1, 0.65, -0.1, 0];
const gesture = (frames, duration = 640) => ({
  ...frames,
  duration,
  easing: 'gesture',
  times: beats,
});
const axisOptions = { axis: ['x', 'y'] };

export const presets = {
  spin: {
    options: { angle: 360, direction: ['clockwise', 'counterclockwise'] },
    frames: ({ angle, direction }) => ({
      rotate: [0, direction === 'clockwise' ? angle : -angle],
      duration: 710,
      easing: 'spin',
    }),
  },
  turn: {
    options: { angle: 90 },
    frames: ({ angle }) =>
      gesture({ rotate: [0, -0.1, 94 / 90, 88 / 90, 1].map((t) => t * angle) }),
  },
  swing: {
    options: { angle: 15 },
    frames: ({ angle }) => gesture({ rotate: accent.map((t) => t * angle) }, 570),
  },
  shake: {
    options: { angle: 6 },
    frames: ({ angle }) => ({
      rotate: [0, -1, 0.83, -0.67, 0.5, -0.17, 0].map((t) => t * angle),
      duration: 580,
    }),
  },
  pulse: {
    options: { scale: 1.14 },
    frames: ({ scale }) => gesture({ scale: [1, scale, 0.96, 1.08, 1] }),
  },
  bounce: {
    options: { distance: 2 },
    frames: ({ distance }) => gesture({ y: [0, -distance, 0, -distance * 0.18, 0] }),
  },
  nudge: {
    options: { x: 0, y: -2 },
    frames: ({ x, y }) =>
      gesture({ x: accent.map((t) => x * t), y: accent.map((t) => y * t) }, 570),
  },
  draw: {
    options: {},
    frames: () => ({ draw: true, duration: 540, times: [0, 0.2, 0.25, 0.9, 1] }),
  },
  flash: {
    options: {},
    frames: () => ({ opacity: [1, 0.18, 1, 1], times: [0, 0.32, 0.82, 1], duration: 360 }),
  },
  pop: {
    options: {},
    frames: () => gesture({ scale: [1, 0.68, 1.12, 0.97, 1] }),
  },
  flip: {
    options: axisOptions,
    frames: ({ axis }) => gesture({ [axis === 'x' ? 'scaleX' : 'scaleY']: [1, 0.4, -1, 0.15, 1] }),
  },
  stretch: {
    options: { ...axisOptions, scale: 0.45 },
    frames: ({ axis, scale }) =>
      gesture({ [axis === 'x' ? 'scaleX' : 'scaleY']: [1, scale, 1.09, 0.97, 1] }),
  },
  float: {
    options: { distance: 2 },
    frames: ({ distance }) => ({ y: [0, -distance, 0], duration: 750 }),
  },
  twinkle: {
    options: {},
    frames: () => gesture({ scale: [1, 0.45, 1.2, 0.92, 1], rotate: [0, -23, 4, 0, 0] }, 520),
  },
};
