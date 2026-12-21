import { addons } from '../add-variants-addons.mjs';
import svgpath from 'svgpath';
import { parseSync } from 'svgson';
import { presets, beats } from './presets.mjs';

const curves = {
  linear: 'linear',
  'ease-in-out': 'ease-in-out',
  spin: 'cubic-bezier(.42,0,.19,1)',
  gesture: 'linear',
};
const transforms = {
  x: ['translateX', 'px'],
  y: ['translateY', 'px'],
  rotate: ['rotate', 'deg'],
  scale: ['scale', ''],
  scaleX: ['scaleX', ''],
  scaleY: ['scaleY', ''],
  skewX: ['skewX', 'deg'],
  skewY: ['skewY', 'deg'],
};
const styles = ['opacity', 'fill', 'fillOpacity', 'strokeDashoffset', 'strokeDasharray'];
const timing = ['duration', 'delay', 'easing'];
const common = ['target', 'origin', 'stagger', 'times', ...timing];

function check(condition, message) {
  if (!condition) throw new Error(message);
}

function keys(obj, allowed) {
  check(obj && Object.getPrototypeOf(obj) === Object.prototype, 'expected a mapping');
  for (const key of Object.keys(obj)) check(allowed.includes(key), 'unknown field ' + key);
}

function vector(values, size) {
  return Array.isArray(values) && values.length === size && values.every(Number.isFinite);
}

function pathData(d) {
  check(
    typeof d === 'string' && /^M/i.test(d) && !svgpath(d).err && svgpath(d).segments.length > 1,
    'invalid SVG path',
  );
  return d;
}

export function sourcePaths(content) {
  const svg = parseSync(content);
  check(svg.name === 'svg' && svg.children.length > 0, 'expected SVG paths');
  return svg.children.map((el) => {
    check(el.name === 'path', 'only path elements are supported');
    return pathData(el.attributes.d);
  });
}

// Parts only affect the animated variant. Numeric references preserve source paths.
function geometry(source, parts, elements) {
  check(Array.isArray(parts) && parts.length > 0, 'invalid parts');
  const paths = parts.map((part) => {
    if (Number.isInteger(part)) {
      check(source[part] !== undefined, 'unknown source path ' + part);
      return { d: source[part] };
    }
    if (typeof part === 'string') return { d: pathData(part) };
    keys(part, ['d', 'clip']);
    check(vector(part.clip, 4) && part.clip[2] > 0 && part.clip[3] > 0, 'invalid clip');
    return { d: pathData(part.d), clip: part.clip };
  });
  const targets = new Map(paths.map((_, i) => [i, i]));
  targets.set('root', 'root');
  check(
    elements && Object.getPrototypeOf(elements) === Object.prototype,
    'expected named elements',
  );
  for (const [name, value] of Object.entries(elements)) {
    check(
      /^[a-z][a-z0-9-]*$/.test(name) && !['badge', 'root'].includes(name),
      'invalid element name ' + name,
    );
    const el = typeof value === 'string' ? { d: value } : value;
    keys(el, ['d', 'fill', 'width', 'dash']);
    pathData(el.d);
    check([undefined, 'paper', 'solid'].includes(el.fill), 'invalid fill');
    for (const key of ['width', 'dash'])
      if (key in el) check(Number.isFinite(el[key]) && el[key] > 0, 'invalid ' + key);
    targets.set(name, paths.length);
    paths.push({ ...el, hidden: true });
  }
  return { paths, targets };
}

// Badge paths can precede the last body stroke (for example user-plus).
function badgeIndices(paths, name) {
  const suffix = name.split('-').at(-1);
  check(Object.hasOwn(addons, suffix), 'unknown badge for ' + name);
  const normalize = (d) => svgpath(d).abs().toString();
  const indices = addons[suffix].path.split(/(?=M)/).map((d) => {
    const candidates = paths.flatMap((p, i) =>
      !p.hidden && normalize(p.d) === normalize(d) ? [i] : [],
    );
    check(candidates.length === 1, 'missing or ambiguous badge for ' + name);
    return candidates[0];
  });
  return indices;
}

function expandPreset(track) {
  check(
    typeof track.preset === 'string' && Object.hasOwn(presets, track.preset),
    'unknown preset ' + track.preset,
  );
  const preset = presets[track.preset];
  keys(track, [...common, 'preset', ...Object.keys(preset.options)]);
  const params = {};
  for (const [key, fallback] of Object.entries(preset.options)) {
    const choices = Array.isArray(fallback);
    const param = Object.hasOwn(track, key) ? track[key] : choices ? fallback[0] : fallback;
    check(choices ? fallback.includes(param) : Number.isFinite(param), 'invalid ' + key);
    params[key] = param;
  }
  if (track.preset === 'nudge' && Object.hasOwn(track, 'x') && !Object.hasOwn(track, 'y'))
    params.y = 0;
  return preset.frames(params);
}

function compileFrames(def, times, easing) {
  const frames = {};
  let size = 0;
  for (const prop of [...Object.keys(transforms), ...styles]) {
    if (!Object.hasOwn(def, prop)) continue;
    const values = def[prop];
    check(
      Array.isArray(values) && values.length >= 2 && (!size || size === values.length),
      'inconsistent frames for ' + prop,
    );
    size = values.length;
    for (const value of values) {
      if (prop === 'fill') check(['transparent', 'currentColor'].includes(value), 'invalid fill');
      else if (prop === 'strokeDasharray')
        check(typeof value === 'string' && /^\d+( \d+)*$/.test(value), 'invalid strokeDasharray');
      else {
        check(Number.isFinite(value), 'invalid ' + prop);
        if (['opacity', 'fillOpacity'].includes(prop))
          check(value >= 0 && value <= 1, 'out of range ' + prop);
      }
    }
    if (styles.includes(prop)) frames[prop] = values;
  }
  const axes = Object.keys(def).filter((key) => Object.hasOwn(transforms, key));
  if (axes.length)
    frames.transform = Array.from({ length: size }, (_, i) =>
      axes
        .map((key) => {
          const [fn, unit] = transforms[key];
          return fn + '(' + def[key][i] + unit + ')';
        })
        .join(' '),
    );
  if (def.draw) size = 5;
  check(size > 0, 'empty track');
  if (times === undefined && easing === 'gesture' && size === 5) times = beats;
  if (times !== undefined) {
    check(
      vector(times, size) &&
        times[0] === 0 &&
        times.at(-1) === 1 &&
        times.every((n, i) => !i || n > times[i - 1]),
      'invalid times',
    );
    frames.offset = times;
  }
  if (easing === 'gesture') frames.easing = 'cubic-bezier(.27,.05,.32,1)';
  return frames;
}

export function compileMotion(animation, source, name = '') {
  const config = typeof animation === 'string' ? { preset: animation } : animation;
  check(config && typeof config === 'object', 'expected a preset or mapping');
  for (const key of ['parts', 'elements', 'duration', 'delay', 'easing', 'tracks'])
    if (key in config) check(config[key] != null, 'invalid ' + key);
  if ('duration' in config)
    check(Number.isFinite(config.duration) && config.duration > 0, 'invalid duration');
  if ('easing' in config)
    check(
      typeof config.easing === 'string' && Object.hasOwn(curves, config.easing),
      'invalid easing',
    );
  const multiple = Object.hasOwn(config, 'tracks');
  if (multiple) keys(config, ['parts', 'elements', 'tracks', ...timing]);
  const { paths, targets } = geometry(
    source,
    config.parts ?? source.map((_, i) => i),
    config.elements ?? {},
  );
  const input = multiple ? config.tracks : [config];
  check(Array.isArray(input) && input.length > 0, 'expected nonempty tracks');
  const tracks = [];
  for (const [index, track] of input.entries()) {
    try {
      for (const key of Object.keys(track)) check(track[key] != null, 'invalid ' + key);
      const preset = Object.hasOwn(track, 'preset');
      if (!preset) keys(track, [...common, ...styles, ...Object.keys(transforms)]);
      const def = preset ? expandPreset(track) : track;
      const duration = track.duration ?? config.duration ?? def.duration ?? 640;
      const delay = (multiple ? (config.delay ?? 0) : 0) + (track.delay ?? 0);
      if (multiple) check((config.delay ?? 0) >= 0 && (track.delay ?? 0) >= 0, 'invalid delay');
      const stagger = track.stagger ?? 0;
      const origin = track.origin ?? [12, 12];
      const easing =
        track.easing ?? config.easing ?? def.easing ?? (preset ? 'ease-in-out' : 'gesture');
      check(Number.isFinite(duration) && duration > 0, 'invalid duration');
      check(
        [delay, stagger].every((n) => Number.isFinite(n) && n >= 0),
        'invalid delay or stagger',
      );
      check(vector(origin, 2), 'invalid origin');
      check(typeof easing === 'string' && Object.hasOwn(curves, easing), 'invalid easing');
      const times = track.times ?? def.times;
      const frames = compileFrames(def, times, easing);
      const targetIds =
        track.target ?? (def.draw ? paths.flatMap((p, i) => (p.hidden ? [] : [i])) : 'root');
      const group =
        targetIds === 'badge'
          ? badgeIndices(paths, name)
          : Array.isArray(targetIds)
            ? targetIds
            : [targetIds];
      check(group.length > 0, 'empty targets');
      for (const [order, id] of group.entries()) {
        const target = targets.get(id);
        check(target !== undefined, 'unknown target ' + id);
        check(!def.draw || target !== 'root', 'draw requires a path');
        const start = delay + stagger * order;
        check(Number.isFinite(start + duration), 'invalid total duration');
        const properties = def.draw
          ? ['strokeDasharray', 'strokeDashoffset']
          : Object.keys(frames).filter((p) => !['easing', 'offset'].includes(p));
        for (const prev of tracks) {
          if (
            prev.target !== target ||
            start >= prev.delay + prev.duration ||
            prev.delay >= start + duration
          )
            continue;
          check(
            !properties.some((p) => prev.properties.includes(p)),
            'conflicting animation for target ' + id,
          );
        }
        tracks.push({
          target,
          origin,
          delay: start,
          duration,
          easing: curves[easing],
          frames,
          draw: def.draw,
          properties,
        });
      }
    } catch (error) {
      throw new Error('animation.tracks[' + index + ']: ' + error.message, { cause: error });
    }
  }
  paths.forEach((path, i) => {
    if (path.hidden)
      check(
        tracks.some((t) => t.target === i && t.frames.opacity?.some((n) => n > 0)),
        'unused or invisible element ' + i,
      );
  });
  return { paths, tracks: tracks.map(({ properties, ...track }) => track) };
}

// Called for PRs only when the YAML definition itself has not changed.
export function checkPathOrder(before, after, animation) {
  const indices = new Set(
    animation.parts ?? (animation.tracks ?? [animation]).flatMap((track) => track.target),
  );
  for (const [i, d] of before.entries()) {
    if (indices.has(i) && d !== after[i] && after.includes(d))
      throw new Error('SVG path order changed. Review animation targets (path ' + i + ').');
  }
}
