// The same 24 lights travel from the navigation cluster into the spiral.
const CLASS_SIZE = 24;
export const clusterRadius = (gather: number) => 43 + 17 * gather;
export const TAU = 2 * Math.PI;
export const clamp = (v: number) => Math.max(0, Math.min(1, v));
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export function ease(from: number, to: number, value: number) {
  const f = clamp((value - from) / (to - from));
  return f * f * (3 - 2 * f);
}

export type LightState = {
  seed: number;
  amber: boolean;
  time: number;
  gather: number;
};

// Expose only the last painted pose so a tap during a hover is continuous.
export const poses = new WeakMap<HTMLCanvasElement, LightState>();

type Pen = CanvasRenderingContext2D;
function tile(size: number) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  return canvas.getContext("2d")!;
}

function gradient(colors: [number, string][], size = 128) {
  const ctx = tile(size);
  const r = size / 2;
  const grad = ctx.createRadialGradient(r, r, 0, r, r, r);
  for (const [offset, color] of colors) grad.addColorStop(offset, color);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  return ctx.canvas;
}

export function stamp(
  ctx: Pen,
  sprite: HTMLCanvasElement,
  x: number,
  y: number,
  r: number,
  opacity: number,
) {
  ctx.globalAlpha = opacity;
  ctx.drawImage(sprite, x - r, y - r, r * 2, r * 2);
}

// A winding arm has the same pitch in the painted gas and in the particle paths.
function twist(r: number) {
  return 4.9 * (1 - r) ** 1.38;
}
function makePalette(amber: boolean) {
  const edge = amber ? "#db6118" : "#3134ef";
  const color = amber ? "#ffc251" : "#348aff";
  const ice = amber ? "#ffe4a4" : "#8dedff";
  const paper = amber ? "#fff8ec" : "#eefaff";
  const haze = gradient([
    [0, ice],
    [0.11, color + "df"],
    [0.31, edge + "7c"],
    [0.64, edge + "23"],
    [1, edge + "00"],
  ]);
  const light = gradient(
    [
      [0, "#fff"],
      [0.09, "#fff"],
      [0.16, paper],
      [0.21, ice + "eb"],
      [0.29, color + "99"],
      [0.54, color + "41"],
      [1, edge + "00"],
    ],
    64,
  );
  const nucleus = gradient([
    [0, "white"],
    [0.09, paper],
    [0.22, ice + "e6"],
    [0.4, color + "77"],
    [1, edge + "00"],
  ]);
  // Bake the wispy arms once per colour. No filters, shaders or frame atlas.
  const spiral = tile(640);
  spiral.translate(320, 320);
  spiral.scale(1.25, 1.25);
  spiral.globalCompositeOperation = "lighter";
  for (let arm = 0; arm < 3; arm++) {
    for (let i = 0; i < 170; i++) {
      const r = 0.035 + i / 190;
      const a = twist(r) + (TAU * arm) / 3;
      const x = 245 * r * Math.cos(a),
        y = 245 * r * Math.sin(a);
      const weight =
        (1 - ease(0.48, 0.93, r)) *
        (0.71 +
          0.21 * Math.sin(arm * 7 + i * 0.13) +
          0.08 * Math.sin(arm + i * 0.37));
      stamp(spiral, haze, x, y, 33 + 52 * r, 0.06 * weight);
      stamp(spiral, nucleus, x, y, 6 + 14 * r, 0.062 * weight);
      stamp(spiral, haze, x * 0.85, y * 0.85, 9, 0.037 * weight);
    }
    // Fine dust is part of the texture, not thousands of live objects.
    // Vary the density along each arm to leave pockets of dark space.
    for (let i = 0; i < 1350; i++) {
      const r = 0.056 + Math.random() * 0.87;
      const spread = Math.random() + Math.random() - 1;
      const a = twist(r) + (TAU * arm) / 3 + spread * 0.41;
      const d = 235 * r + 12 * spread;
      const x = d * Math.cos(a),
        y = d * Math.sin(a);
      const density =
        (1 - ease(0.64, 0.93, r)) * (0.68 + 0.26 * Math.sin(arm * 2 + r * 42));
      if (i % 10 === 0)
        stamp(spiral, haze, x, y, 7 + Math.random() * 23, 0.21 * density);
      else {
        spiral.fillStyle = i % 4 ? ice : paper;
        spiral.globalAlpha = density * (0.12 + Math.random() * 0.74);
        const size = 0.45 + Math.random() ** 3 * 1.42;
        spiral.fillRect(x, y, size, size);
      }
    }
  }
  const mini = tile(160);
  mini.drawImage(spiral.canvas, 0, 0, 160, 160);
  return {
    light,
    haze,
    nucleus,
    spiral: spiral.canvas,
    mini: mini.canvas,
    color,
    ice,
    paper,
  };
}
const palettes = new Map<boolean, ReturnType<typeof makePalette>>();
export function palette(amber: boolean) {
  let result = palettes.get(amber);
  if (!result) {
    result = makePalette(amber);
    palettes.set(amber, result);
  }
  return result;
}

// Coordinates are relative to the optical centre. The plane of the galaxy
// turns towards the camera during flight, revealing the space between arms.
export function drawCluster(
  ctx: Pen,
  pose: LightState,
  radius: number,
  turn = 0,
  opacity = 1,
  particleScale = 1,
) {
  const { seed, amber, time, gather } = pose;
  const ink = palette(amber);
  const t = time * (0.69 + 0.05 * (seed % 5)) + seed * 2.36;
  const angle = t * 0.76 + turn * 1.44;
  const tilt = mix(-0.23 + 0.15 * Math.sin(t * 0.73), 0, turn);
  const axis = mix(0.417 + 0.042 * Math.sin(t), 1, turn);
  const pulse = 0.5 + 0.5 * Math.sin(t * 2.2);
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  ctx.rotate(tilt);
  ctx.save();
  ctx.scale(1, axis);
  stamp(ctx, ink.haze, 0, 0, radius * 1.26, opacity * (0.52 - gather * 0.14));
  if (gather > 0) {
    ctx.rotate(angle);
    stamp(
      ctx,
      radius < 80 ? ink.mini : ink.spiral,
      0,
      0,
      radius,
      opacity * gather,
    );
  }
  ctx.restore();

  for (let i = 0; i < CLASS_SIZE; i++) {
    const phase = i * 2.39996 + seed;
    const depth = 0.5 + 0.5 * Math.sin(i * 7.33 + t * 0.85);
    const drift = phase + t * (0.47 + 0.093 * (i % 6));
    const distance = 0.24 + 0.56 * depth;
    const sx = Math.cos(drift) * distance;
    const sy =
      0.27 * Math.sin(drift * 2 + phase * 0.35) * distance +
      0.103 * Math.sin(phase + t * 1.34);
    const r = 0.17 + 0.095 * Math.floor(i / 3) + 0.022 * Math.sin(i * 3.7 + t);
    const a = angle + twist(r) + (i * TAU) / 3;
    const x = radius * mix(sx, r * Math.cos(a), gather);
    const y = radius * mix(sy, r * Math.sin(a) * axis, gather);
    const shine = 0.5 + 0.5 * Math.cos(phase * 5 + t * (1.97 + (i % 3) * 0.35));
    const size =
      (3.45 + depth * 3.15 + shine ** 4 * 4.55) *
      particleScale *
      (1 - gather * 0.13 + turn * 0.72);
    stamp(ctx, ink.light, x, y, size, opacity * (0.62 + 0.38 * shine));
    if (shine > 0.86 && depth > 0.54) {
      ctx.globalAlpha = opacity * (shine - 0.86) * 3.5;
      ctx.drawImage(ink.nucleus, x - size * 1.55, y - 1.2, size * 3.1, 2.4);
    }
  }
  if (gather > 0) {
    const core = 9 + 2 * pulse + radius * 0.13;
    stamp(ctx, ink.nucleus, 0, 0, core, gather * opacity);
    ctx.scale(1, 0.19 + turn * 0.15);
    stamp(ctx, ink.nucleus, 0, 0, core * 1.63, gather * 0.85 * opacity);
  }
  ctx.restore();
}
