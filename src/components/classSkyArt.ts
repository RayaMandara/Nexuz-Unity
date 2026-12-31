import { clamp, ease, mix, palette, stamp, TAU } from "./galaxy";
import { weaveSky, shine } from "./classWord";

type Pen = CanvasRenderingContext2D;
export const width = 900,
  height = 156;
const margin = 56,
  span = width - margin * 2;
const wave = (u: number) =>
  77 +
  Math.sin(u * 11.9 + 0.63) * 20 -
  Math.sin(u * 5.6 - 1.4) * 11 +
  Math.sin(u * 22.5) * 6;
const axis = (u: number) => margin + span * u;
const fraction = (x: number) => (x - margin) / span;

// Build both exposures of the dust and nebula once. The
// moving light reveals the warmer exposure a little at a time.
function exposure(warm: boolean) {
  const c = document.createElement("canvas").getContext("2d")!;
  c.canvas.width = width * 2;
  c.canvas.height = height * 2;
  c.scale(2, 2);
  const p = palette(warm);
  c.globalCompositeOperation = "lighter";
  let seed = 1524;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const tint = warm ? "#ffbc58" : "#82bfff";
  for (let i = 0; i < 320; i++) {
    const u = random(),
      y = wave(u) + (random() - 0.5) * 26;
    stamp(c, p.haze, axis(u), y, 17 + random() * 49, 0.03 + random() * 0.046);
  }
  for (let i = 0; i < 3500; i++) {
    const u = random(),
      band = random() + random() - 1;
    const y = wave(u) + band * (8 + Math.sin(u * 20) ** 2 * 24);
    c.globalAlpha = (1 - Math.abs(band)) * (0.05 + random() * 0.67);
    c.fillStyle = i % 3 ? tint : p.paper;
    const size = 0.42 + random() ** 3 * 1.29;
    c.fillRect(axis(u), y, size, size);
  }
  for (let i = 0; i < 900; i++) {
    const u = random(),
      y = wave(u) + Math.sin(u * TAU * 2) * Math.sin(u * 15) * 10;
    c.fillStyle = i % 5 ? tint : p.paper;
    c.globalAlpha = 0.15 + random() * 0.52;
    const r = 0.55 + random();
    c.fillRect(axis(u), y + random() * 2.2 - 1.1, r, r);
  }
  // Cross-fade only a narrow band around the moving light. A sharp crop
  // through the halo would make the colour change look like a slider.
  const edge = document.createElement("canvas").getContext("2d")!;
  const feather = 48;
  edge.canvas.width = feather * 4;
  edge.canvas.height = c.canvas.height;
  const mask = edge.createLinearGradient(0, 0, edge.canvas.width, 0);
  mask.addColorStop(0, warm ? "#000" : "#0000");
  mask.addColorStop(1, warm ? "#0000" : "#000");
  return (out: Pen, head: number) => {
    const left = Math.round(head) - feather,
      right = left + feather * 2;
    const x = warm ? 0 : right,
      w = warm ? left : width - right;
    if (w > 0)
      out.drawImage(c.canvas, x * 2, 0, w * 2, height * 2, x, 0, w, height);
    edge.globalCompositeOperation = "copy";
    edge.drawImage(c.canvas, -left * 2, 0);
    edge.globalCompositeOperation = "destination-in";
    edge.fillStyle = mask;
    edge.fillRect(0, 0, edge.canvas.width, edge.canvas.height);
    out.drawImage(edge.canvas, left, 0, feather * 2, height);
  };
}

function arrival(
  c: Pen,
  x: number,
  y: number,
  phase: number,
  power: number,
  intensity: number,
) {
  const amber = palette(true);
  stamp(c, amber.haze, x, y, 60, power * 0.58);
  shine(c, x, y, 13 + power * 7, intensity, true);
  if (phase <= 0 || phase >= 1) return;
  c.fillStyle = amber.paper;
  c.globalAlpha = (1 - phase) ** 2;
  for (let i = 0; i < 22; i++) {
    const a = i * 2.4,
      r = (4 + phase * 36) * (1 + (i % 4) * 0.22);
    c.fillRect(x + Math.cos(a) * r, y + Math.sin(a) * r * 0.67, 1.75, 1.75);
  }
}

function makeLights(count: number) {
  return Array.from({ length: count }, (_, i) => {
    const u =
      count === 1
        ? 0.5
        : (i +
            0.16 * Math.sin(i * 2.7) * Math.sin((i * Math.PI) / (count - 1))) /
          (count - 1);
    return { x: axis(u), y: wave(u) };
  });
}

export function createSky(count: number) {
  const blue = exposure(false),
    gold = exposure(true);
  const lights = makeLights(count);
  const drawStars = weaveSky(
    lights.map((p) => ({ x: p.x - width / 2, y: p.y - height / 2 })),
  );
  const field = Array.from({ length: 260 }, (_, i) => ({
    x: (i * 137.35) % width,
    y: (i * i * 29.7) % height,
    radius: i % 9 === 0 ? 1.9 : 0.95,
  }));
  return (c: Pen, times: number[], t: number, lit: number, quiet: boolean) => {
    const age = t - times[count - 1];
    const time = quiet ? 0 : t;
    const river = quiet ? Number(age < 0) : 1 - ease(0.22, 1.95, age);
    const prev = lit - 1;
    const from = times[prev] ?? times[0] - 2.1;
    const to = times[lit] ?? from + 1;
    const fractionAlong = clamp((t - from) / (to - from));
    const blend = quiet
      ? 0
      : mix(fractionAlong, ease(0, 1, fractionAlong), 0.77);
    const head = mix(lights[prev]?.x ?? 8, lights[lit]?.x ?? width - 8, blend);
    c.clearRect(0, 0, width, height);
    c.globalCompositeOperation = "lighter";
    c.fillStyle = "#c3dcff";
    for (let i = 0; i < field.length; i++) {
      const { x, y, radius } = field[i];
      c.globalAlpha =
        (0.32 + 0.24 * Math.sin(time * 1.8 + i * 8)) *
        Math.sin((Math.PI * y) / height);
      c.fillRect(x, y, radius, radius);
    }
    if (river > 0) {
      c.globalAlpha = river * 0.87;
      blue(c, head);
      c.globalAlpha = river;
      gold(c, head);
      // Floating dust follows the same curve without moving the anchors.
      for (let i = 0; i < 70; i++) {
        const u = (i * 0.618 + time * (0.014 + (i % 3) * 0.006)) % 1;
        const x = axis(u),
          y = wave(u) + Math.cos(i * 2.6 + time) * 13;
        c.globalAlpha =
          river *
          Math.sin(u * Math.PI) *
          (0.52 + 0.38 * Math.sin(time * 3.1 + i * 8));
        c.fillStyle = x < head ? "#ffefbd" : "#d4faff";
        c.fillRect(x, y, 1.7, 1.7);
      }
    }
    c.save();
    c.translate(450, 78);
    drawStars(c, age, time, head - width / 2, quiet);
    c.restore();
    if (!quiet && river > 0 && t > times[0] - 2.1) {
      const closest = Math.min(
        prev < 0 ? Infinity : t - from,
        lit === count ? Infinity : to - t,
      );
      const power = 1 - ease(0.02, 0.61, closest);
      const x = lit === count ? lights[count - 1].x : head;
      const y = wave(fraction(x));
      if (age < 0.64) {
        const intensity =
          ease(-2.1, -1.55, t - times[0]) * (1 - ease(0.32, 0.64, age));
        arrival(
          c,
          x,
          y,
          prev < 0 ? 0 : (t - from) / 0.62,
          power * intensity,
          intensity,
        );
      }
    }
    c.globalAlpha = 1;
  };
}
