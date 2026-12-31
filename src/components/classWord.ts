import { ease, mix, palette, stamp } from "./galaxy";

type Pen = CanvasRenderingContext2D;
type Point = { x: number; y: number };
const release = 0.24,
  stagger = 0.65,
  flight = 1.84,
  spread = 0.61;
export const settleTime = release + 4 * stagger + spread + flight;

// The 24 landmarks are the class lights. The pairs only place additional
// pinpoints at setup time. No font, path or connecting line is painted.
const islands = [
  {
    points: [
      [-291, 44],
      [-288, -43],
      [-214, 43],
      [-210, -44],
    ],
    edges: [
      [0, 1],
      [1, 2],
      [2, 3],
    ],
  },
  {
    points: [
      [-160, -42],
      [-161, 1],
      [-163, 44],
      [-106, -1],
      [-94, 42],
      [-91, -44],
    ],
    edges: [
      [0, 5],
      [0, 1],
      [1, 3],
      [1, 2],
      [2, 4],
    ],
  },
  {
    points: [
      [-38, -43],
      [-39, 43],
      [0, 0],
      [38, -44],
      [39, 42],
    ],
    edges: [
      [0, 2],
      [1, 2],
      [2, 3],
      [2, 4],
    ],
  },
  {
    points: [
      [90, -44],
      [91, 17],
      [126, 44],
      [161, 17],
      [164, -44],
    ],
    edges: [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 4],
    ],
  },
  {
    points: [
      [211, -42],
      [210, 44],
      [289, -44],
      [292, 41],
    ],
    edges: [
      [0, 2],
      [2, 1],
      [1, 3],
    ],
  },
];
export function shine(
  c: Pen,
  x: number,
  y: number,
  r: number,
  alpha: number,
  warm: boolean,
) {
  if (alpha <= 0) return;
  const p = palette(warm);
  stamp(c, p.haze, x, y, r * 3.1, alpha * 0.36);
  stamp(c, p.light, x, y, r, alpha);
  c.fillStyle = p.paper;
  c.globalAlpha = alpha;
  c.beginPath();
  c.arc(x, y, Math.max(1, r * 0.17), 0, Math.PI * 2);
  c.fill();
}

type Star = {
  start: Point;
  target: Point;
  radius: number;
  depart: number;
  phase: number;
  bend: number;
  anchor: boolean;
};

// Each surface reuses the same scatter so that the sky, the last scene and
// the printed keepsake have matching star positions even after a replay.
export function weaveSky(origins: Point[] = [], galaxy = false) {
  const stars: Star[] = [];
  let seed = 20240719;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const anchorCount = islands.reduce((sum, g) => sum + g.points.length, 0);
  let index = 0;

  function add(
    start: Point,
    target: Point,
    group: number,
    radius: number,
    anchor = false,
  ) {
    const depart =
      release +
      group * stagger +
      spread *
        (0.45 * rand() + 0.55 * Math.max(0, Math.min(1, (target.y + 44) / 88)));
    const phase = rand() * Math.PI * 2;
    const bend = rand() - 0.5;
    if (galaxy) {
      // Each group leaves a different part of the turning disc.
      const angle = depart * 1.87 + phase * 0.29 + group * 1.5;
      const orbit = 52 + 156 * (bend + 0.5);
      start = {
        x: Math.cos(angle) * orbit,
        y:
          -255 +
          Math.sin(angle) * orbit * 0.37 -
          Math.cos(angle) * orbit * 0.18,
      };
    }
    stars.push({ start, target, radius, depart, phase, bend, anchor });
  }

  islands.forEach(({ points, edges }, group) => {
    const anchors = points.map(([x, y]) => {
      const target = { x, y };
      const slot = Math.floor((index * origins.length) / anchorCount);
      const start = origins[slot] ?? target;
      const next = Math.floor(((index + 1) * origins.length) / anchorCount);
      add(start, target, group, 9 + 3 * rand(), true);
      // Additional profiles can join a cluster without displacing a letter.
      for (let k = slot + 1; k < next; k++) {
        add(
          origins[k],
          { x: x + 6 * Math.cos(k * 2.4), y: y + 6 * Math.sin(k * 2.4) },
          group,
          8,
          true,
        );
      }
      index++;
      return { start, target };
    });
    for (const [a, b] of edges) {
      const first = anchors[a],
        last = anchors[b];
      const dx = last.target.x - first.target.x,
        dy = last.target.y - first.target.y;
      const steps = Math.round(Math.hypot(dx, dy) / 6.2);
      for (let n = 1; n < steps; n++) {
        const f = (n + 0.32 * (rand() - 0.5)) / steps;
        const arc =
          group === 3 && (a === 1 || a === 2) ? Math.sin(f * Math.PI) * 7 : 0;
        const x =
          first.target.x +
          dx * f +
          (rand() - 0.5) * 3.2 +
          arc * (a === 1 ? -1 : 1);
        const y = first.target.y + dy * f + (rand() - 0.5) * 3.2 + arc;
        const startX = mix(first.start.x, last.start.x, f),
          startY = mix(first.start.y, last.start.y, f);
        add(
          { x: startX + rand() * 17 - 8.5, y: startY + rand() * 46 - 23 },
          { x, y },
          group,
          4.4 + rand() * 2,
        );
        // A few fainter companions have independent launches and land on
        // either side of the brightest star, like the dust of the spiral.
        for (let j = 0; j < 4; j++) {
          const a = rand() * Math.PI * 2,
            d = 2 + rand() ** 2 * (j === 0 ? 12 : 5);
          add(
            { x: startX + rand() * 37 - 18.5, y: startY + rand() * 50 - 25 },
            { x: x + Math.cos(a) * d, y: y + Math.sin(a) * d },
            group,
            0.82 + rand() * 1.48,
          );
        }
      }
    }
  });

  return (c: Pen, age: number, time: number, head: number, quiet = false) => {
    const phase = quiet ? (age >= 0 ? settleTime : 0) : age;
    const sweep = quiet
      ? Infinity
      : ((phase - settleTime + 0.22) % 5.4) * 403 - 400;
    const gold = palette(true),
      blue = palette(false);
    c.save();
    c.globalCompositeOperation = "lighter";
    for (const s of stars) {
      const dt = phase - s.depart;
      if (galaxy && dt <= 0) continue;
      const f = ease(0, flight, dt);
      let { x, y } = f === 1 ? s.target : s.start;
      if (f > 0 && f < 1) {
        const fly = Math.sin(f * Math.PI);
        const angle = s.phase + f * 4.2;
        const curl = galaxy
          ? Math.sin(f * Math.PI * 1.1 + s.phase * 0.19) * 100
          : 0;
        x =
          mix(x, s.target.x, f) +
          fly * (Math.cos(angle) * 14 + s.bend * 37 + curl);
        y = mix(y, s.target.y, f) + fly * (Math.sin(angle) * 17 + s.bend * 18);
      }
      const warm = x <= head;
      const light = warm ? gold : blue;
      const pulse = 0.5 + 0.5 * Math.sin(s.phase * 7 + time * (2 + s.bend));
      const arrival = quiet ? 0 : 1 - ease(0, 0.39, Math.abs(dt - flight));
      const gleam = Math.max(arrival, 1 - ease(0, 77, Math.abs(x - sweep))) * f;
      const visible = galaxy ? ease(0, 0.31, dt) : 1;
      if (s.radius < 3) {
        const size = s.radius * (0.87 + 0.25 * pulse + 0.22 * gleam);
        c.fillStyle = warm ? (s.bend > 0 ? "#ffbf62" : "#fff0ce") : "#c1daff";
        c.globalAlpha = visible * (0.25 + 0.39 * pulse + 0.23 * gleam);
        c.fillRect(x - size / 2, y - size / 2, size, size);
      } else if (s.anchor) {
        shine(
          c,
          x,
          y,
          s.radius * (0.86 + 0.14 * pulse + 0.33 * gleam),
          visible * (0.82 + 0.18 * pulse),
          warm,
        );
      } else {
        const radius = s.radius * (0.86 + 0.19 * pulse + 0.24 * gleam);
        stamp(
          c,
          light.light,
          x,
          y,
          radius,
          visible * (0.53 + 0.22 * pulse + 0.21 * f),
        );
        if (f > 0)
          stamp(
            c,
            light.haze,
            x,
            y,
            radius * 2.4,
            visible * f * (0.1 + 0.17 * gleam),
          );
      }
    }
    c.restore();
  };
}

const printSky = weaveSky();
export function printConstellation(c: Pen) {
  printSky(c, settleTime, 0, Infinity, true);
}
