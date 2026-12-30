import {
  clusterRadius,
  drawCluster,
  ease,
  mix,
  palette,
  poses,
  stamp,
  TAU,
  type LightState,
} from "./galaxy";

// Gather on tap, face the plane of the galaxy, then fly past the lights.
const approachMs = 1880;
const revealMs = 620;
const focus = (t: number) => ease(0.04, 0.54, t);
function zoom(t: number) {
  return 1 + 3.7 * Math.min(1, t / 0.68) ** 3;
}

function createExposure(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  initial: LightState,
  localScale: number,
) {
  const ink = palette(initial.amber);
  const radius = Math.hypot(width, height) * 0.5;
  const sky = initial.amber ? "#110906" : "#02071b";
  const count = Math.min(
    388,
    Math.max(190, Math.round((width * height) / 3050)),
  );
  // The tunnel is separate from the 24 points. Project both ends of a
  // short shutter interval so the nearest dust leaves the longest streaks.
  const dust = Array.from({ length: count }, (_, i) => {
    const a = (TAU * (i + Math.random())) / count;
    return {
      x: Math.cos(a),
      y: Math.sin(a),
      z: Math.random(),
      size: 0.5 + 1.55 * Math.random() ** 4,
      distance: radius * (0.028 + 0.108 * Math.random()),
      light: 0.58 + 0.42 * Math.random(),
    };
  });
  function tunnel(t: number, alpha: number) {
    const speed = 2.75 * t * t;
    const shutter = 0.004 + 0.11 * t * t;
    ctx.save();
    ctx.rotate(0.27 * t);
    ctx.lineCap = "round";
    for (const p of dust) {
      const z = p.z - speed;
      const depth = z - Math.floor(z);
      const d = depth + 0.009;
      const head = p.distance / d;
      if (head > radius * 1.25) continue;
      const tail = p.distance / (d + shutter);
      const energy = alpha * p.light * (1 - depth * depth);
      const x = head * p.x,
        y = head * p.y;
      ctx.globalAlpha = energy;
      ctx.strokeStyle =
        p.size > 1.18 ? ink.paper : p.size > 0.66 ? ink.ice : ink.color;
      ctx.lineWidth = p.size * (1.65 - depth);
      ctx.beginPath();
      ctx.moveTo(p.x * tail, p.y * tail);
      ctx.lineTo(x, y);
      ctx.stroke();
      if (p.size > 1.18) {
        stamp(ctx, ink.light, x, y, p.size * (5 - 3 * depth), energy);
        if (head - tail > 8) {
          ctx.lineWidth *= 5;
          ctx.globalAlpha = energy * 0.105;
          ctx.stroke();
        }
      }
    }
    ctx.restore();
  }
  const pose = { ...initial };
  return (t: number, x: number, y: number) => {
    const gather = ease(0, 0.21, t);
    const turn = ease(0.2, 0.61, t);
    const flight = ease(0.285, 0.545, t);
    const flood = ease(0.78, 1, t);
    const pass = ease(0.5, 0.73, t);
    const size = mix(localScale, 1, gather);
    pose.time = initial.time + (t * approachMs) / 1000;
    pose.gather = mix(initial.gather, 1, gather);
    const span =
      clusterRadius(pose.gather) * size +
      radius * (0.12 * turn + 2.12 * (t / 0.8) ** 4);
    ctx.clearRect(0, 0, width, height);
    ctx.save();
    ctx.fillStyle = sky;
    ctx.globalAlpha = ease(0.13, 0.53, t);
    ctx.fillRect(0, 0, width, height);
    ctx.translate(x, y);
    ctx.globalCompositeOperation = "lighter";

    // The foremost spiral and its individual stars move continuously from the
    // link. Reuse its texture for the more distant layers of the tunnel.
    if (pass < 1) drawCluster(ctx, pose, span, turn, 1 - pass, size);
    if (flight > 0) {
      ctx.save();
      ctx.rotate(1.8 * t + 0.3);
      stamp(ctx, ink.spiral, 0, 0, radius * (0.3 + 1.52 * pass), 0.25 * flight);
      ctx.rotate(1.5 * t);
      stamp(
        ctx,
        ink.spiral,
        0,
        0,
        radius * (0.09 + 0.62 * pass),
        0.21 * flight,
      );
      ctx.restore();
      stamp(ctx, ink.haze, 0, 0, radius * 1.15, 0.38 * flight);
      tunnel(ease(0.235, 0.97, t), flight * (1 - flood));
    }
    if (turn > 0) {
      const core =
        16 + radius * (0.035 * turn + 0.11 * pass + 3.1 * flood * flood);
      stamp(ctx, ink.haze, 0, 0, core * 2.6, turn * 0.78);
      stamp(ctx, ink.nucleus, 0, 0, core, turn);
      ctx.scale(1, 0.045 + 0.21 * flood);
      stamp(ctx, ink.nucleus, 0, 0, core * 3, turn * 0.66);
    }
    ctx.restore();
    // Switch routes only at full exposure. The destination fades in below.
    if (flood > 0) {
      ctx.globalAlpha = flood;
      ctx.fillStyle = ink.paper;
      ctx.fillRect(0, 0, width, height);
      ctx.globalAlpha = 1;
    }
  };
}

export async function enterOrbit(
  anchor: HTMLAnchorElement,
  arrive: () => void,
) {
  const stage = anchor.closest<HTMLElement>(".universe, .light-map")!;
  const point = anchor.querySelector<HTMLElement>(".starlight")!;
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    arrive();
    return;
  }
  canvas.className = "transit";
  canvas.setAttribute("aria-hidden", "true");
  const w = innerWidth,
    h = innerHeight;
  // Bound the pixel budget even on high-DPI or ultrawide displays.
  const ratio = Math.min(devicePixelRatio, 1.4, Math.sqrt(1500000 / (w * h)));
  canvas.width = Math.round(w * ratio);
  canvas.height = Math.round(h * ratio);
  ctx.scale(canvas.width / w, canvas.height / h);
  const source = point.querySelector("canvas");
  const initial = source && poses.get(source);
  const pose = initial
    ? { ...initial }
    : {
        seed: Number(anchor.dataset.seed) || 0,
        amber: anchor.dataset.id === "last",
        time: performance.now() / 1000,
        gather: 0,
      };
  let camera: Animation | undefined;
  const currentURL = location.href;
  anchor.classList.add("entering");
  document.body.appendChild(canvas);
  try {
    const bounds = stage.getBoundingClientRect();
    const target = point.getBoundingClientRect();
    const x = target.left + target.width / 2,
      y = target.top + target.height / 2;
    const paint = createExposure(
      ctx,
      w,
      h,
      pose,
      target.width / point.offsetWidth,
    );
    paint(0, x, y);
    const dx = w / 2 - x,
      dy = h / 2 - y;
    const origin = x - bounds.left + "px " + (y - bounds.top) + "px";
    const frames = Array.from({ length: 65 }, (_, i) => i / 64);
    const options: KeyframeAnimationOptions = {
      duration: approachMs,
      fill: "both",
    };
    const motion = stage.animate(
      frames.map((t) => ({
        transformOrigin: origin,
        transform: `translate3d(${dx * focus(t)}px,${dy * focus(t)}px,0) scale(${zoom(t)})`,
      })),
      options,
    );
    camera = motion;
    await new Promise<void>((resolve) => {
      function draw() {
        if (
          !anchor.isConnected ||
          currentURL !== location.href ||
          motion.playState === "idle"
        ) {
          resolve();
          return;
        }
        const t = Math.min(1, Number(motion.currentTime) / approachMs);
        paint(t, x + dx * focus(t), y + dy * focus(t));
        if (t < 1) requestAnimationFrame(draw);
        else resolve();
      }
      requestAnimationFrame(draw);
    });
    if (!anchor.isConnected || currentURL !== location.href) return;
    arrive();
    await canvas.animate([{ opacity: 1 }, { opacity: 0 }], {
      duration: revealMs,
      easing: "cubic-bezier(.38,0,.24,1)",
      fill: "forwards",
    }).finished;
  } finally {
    camera?.cancel();
    canvas.remove();
    anchor.classList.remove("entering");
  }
}
