// Grey pixels on white. Normalize differences by the ink in the static drawing.
export function measure(pixels, reference, stride, x, y, size, pad) {
  let ink = 0,
    delta = 0,
    base = 0,
    overflow = 0;
  for (let dy = -pad; dy < size + pad; dy++) {
    for (let dx = -pad; dx < size + pad; dx++) {
      const index = (y + dy) * stride + x + dx;
      const value = 255 - pixels[index];
      const original = 255 - reference[index];
      ink += value;
      base += original;
      delta += Math.abs(value - original);
      if (value > 32) overflow = Math.max(overflow, -dx, -dy, dx - size + 1, dy - size + 1);
    }
  }
  return {
    ink: ink / Math.max(1, base),
    delta: delta / Math.max(1, base),
    overflow: (overflow * 24) / size,
  };
}

// Use a uniform clock for GIFs and additionally probe each track's actual keyframes.
export function sampleTimes(tracks, steps) {
  const end = Math.max(...tracks.map((t) => t.delay + t.duration));
  const probes = new Set();
  for (const track of tracks) {
    const { frames, delay, duration } = track;
    const count = Math.max(
      ...Object.values(frames)
        .filter(Array.isArray)
        .map((values) => values.length),
    );
    const offsets = frames.offset ?? Array.from({ length: count }, (_, i) => i / (count - 1));
    for (const offset of offsets)
      probes.add(delay + Math.min(duration * 0.9999, offset * duration));
  }
  return {
    end,
    frames: Array.from({ length: steps }, (_, i) => (end * i) / steps),
    probes: [...probes].sort((a, b) => a - b),
  };
}

export function changedIcons(files) {
  if (
    files.some(
      (file) =>
        file.startsWith('.build/motion/') ||
        file.startsWith('packages/icons-motion/') ||
        ['.build/add-variants-addons.mjs', '.build/helpers.mjs'].includes(file),
    )
  )
    return null;
  return new Set(
    files.flatMap((file) => {
      const match = file.match(/^icons\/outline\/([a-z0-9-]+)\.svg$/);
      return match ? [match[1]] : [];
    }),
  );
}
