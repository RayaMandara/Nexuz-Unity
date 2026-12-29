// The camera follows a fixed point in the existing scene. The same projection
// places the vanishing point of the trails as the camera moves forward.
export async function enterOrbit(
  anchor: HTMLAnchorElement,
  arrive: () => void,
) {
  const point = anchor.querySelector<HTMLElement>(".starlight")!;
  const { left, top, width, height } = point.getBoundingClientRect();
  const x = left + width / 2,
    y = top + height / 2;
  const stage = anchor.closest<HTMLElement>(".universe, .light-map")!;
  const canvas = document.createElement("canvas");
  canvas.className = "transit";
  canvas.setAttribute("aria-hidden", "true");
  const context = canvas.getContext("2d");
  if (!context) {
    arrive();
    return;
  }
  const ctx = context;
  const w = innerWidth,
    h = innerHeight;
  const ratio = Math.min(devicePixelRatio, 1.15);
  canvas.width = w * ratio;
  canvas.height = h * ratio;
  ctx.scale(ratio, ratio);
  const color = "#ecf8ff";
  const radius = Math.hypot(w, h) * 0.54;
  const stars = Array.from({ length: 130 }, () => ({
    angle: Math.random() * Math.PI * 2,
    depth: Math.random(),
    size: 0.35 + Math.random() * 1.45,
  }));
  const bounds = stage.getBoundingClientRect();
  const smooth = (v: number) => {
    const k = Math.max(0, Math.min(1, v));
    return k * k * (3 - 2 * k);
  };
  const focus = (t: number) => smooth(t / 0.62);
  const zoom = (t: number) => 1 + 1.8 * t * t + 3 * t ** 5;
  const frames = Array.from({ length: 49 }, (_, i) => i / 48);
  const duration = 680;
  const animations: Animation[] = [];
  document.body.appendChild(canvas);
  anchor.classList.add("entering");
  const start = performance.now();
  try {
    animations.push(
      stage.animate(
        frames.map((t) => ({
          transformOrigin: x - bounds.left + "px " + (y - bounds.top) + "px",
          transform:
            "translate(" +
            (w / 2 - x) * focus(t) +
            "px," +
            (h / 2 - y) * focus(t) +
            "px) scale(" +
            zoom(t) +
            ")",
        })),
        { duration, fill: "both" },
      ),
    );
    // Keep the light itself point-sized as its surroundings rush past.
    animations.push(
      point.animate(
        frames.map((t) => ({ transform: "scale(" + 1 / zoom(t) + ")" })),
        { duration, fill: "both" },
      ),
    );
    await new Promise<void>((resolve) => {
      function draw(now: number) {
        const t = Math.min(1, (now - start) / duration);
        const cx = x + (w / 2 - x) * focus(t),
          cy = y + (h / 2 - y) * focus(t);
        ctx.clearRect(0, 0, w, h);
        ctx.fillStyle = "#030b24";
        ctx.globalAlpha = smooth((t - 0.24) / 0.46) * 0.96;
        ctx.fillRect(0, 0, w, h);
        ctx.save();
        ctx.translate(cx, cy);
        const speed = t * t * 1.85;
        const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, radius * 0.66);
        glow.addColorStop(0, color);
        glow.addColorStop(0.14, "#2969df99");
        glow.addColorStop(1, "#0f32a300");
        ctx.globalAlpha = smooth((t - 0.12) / 0.55);
        ctx.fillStyle = glow;
        ctx.fillRect(-radius, -radius, 2 * radius, 2 * radius);
        ctx.globalCompositeOperation = "lighter";
        for (const star of stars) {
          const z = (star.depth - speed + 2) % 1;
          const distance = 0.065 / (0.055 + z);
          const tail = 0.065 / (0.055 + z + 0.072 * t);
          const u = Math.cos(star.angle) * radius,
            v = Math.sin(star.angle) * radius;
          ctx.globalAlpha = smooth((t - 0.15) / 0.45) * (1 - z) ** 2 * 0.78;
          ctx.strokeStyle = star.size > 1.3 ? "#f7fbff" : color;
          ctx.lineWidth = star.size;
          ctx.beginPath();
          ctx.moveTo(u * tail, v * tail);
          ctx.lineTo(u * distance, v * distance);
          ctx.stroke();
        }
        ctx.restore();
        ctx.globalAlpha = smooth((t - 0.79) / 0.21);
        ctx.fillStyle = "#eff8ff";
        ctx.fillRect(0, 0, w, h);
        if (t < 1) requestAnimationFrame(draw);
        else resolve();
      }
      requestAnimationFrame(draw);
    });
    animations.forEach((a) => a.cancel());
    if (anchor.isConnected) arrive();
    await canvas.animate([{ opacity: 1 }, { opacity: 0 }], {
      duration: 290,
      easing: "ease-out",
      fill: "forwards",
    }).finished;
  } finally {
    animations.forEach((a) => a.cancel());
    anchor.classList.remove("entering");
    canvas.remove();
  }
}
