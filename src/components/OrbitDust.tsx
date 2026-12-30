"use client";
import { useEffect, useRef } from "react";

type DustProps = { quiet: boolean; suspended?: boolean };

// Keep the dust in its own layer so particles never interfere with the links.
export default function OrbitDust({ quiet, suspended }: DustProps) {
  const mounted = useRef<number | null>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    if (suspended) return;
    const el = canvas.current!;
    const context = el.getContext("2d");
    if (!context) return;
    const ctx = context;
    const stars = Array.from({ length: 360 }, () => ({
      x: Math.random(),
      y: Math.random(),
      phase: Math.random() * Math.PI * 2,
      depth: Math.random() ** 2,
      speed: 0.45 + Math.random() * 1.5,
    }));
    let width = 0,
      height = 0,
      frame = 0,
      last = 0;
    const birth = mounted.current ?? performance.now();
    mounted.current = birth;
    function draw(now: number) {
      const t = quiet ? 3 : Math.max(0, (now - birth) / 1000);
      ctx.clearRect(0, 0, width, height);
      if (!width || !height) return;
      const count = Math.min(
        stars.length,
        Math.max(64, (width * height) / 6800),
      );
      for (let i = 0; i < count; i++) {
        const p = stars[i],
          a = p.phase + t * p.speed;
        const x = p.x * width + Math.sin(a * 0.32) * p.depth * 16;
        const y =
          (p.y * height + height - ((t * (3 + p.depth * 8)) % height)) % height;
        const r = 0.36 + 0.92 * p.depth;
        ctx.fillStyle = i % 3 ? "#cde4ff" : "#fff";
        ctx.globalAlpha = (0.46 + 0.29 * Math.sin(a)) * (0.5 + p.depth * 0.65);
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
      }
      // A single distant meteor in the existing dust pass, never a navigation light.
      const cycle = Math.floor((t + 8) / 14),
        flight = ((t + 8) % 14) - 12;
      if (!quiet && flight > 0 && flight < 1.25) {
        const k = flight / 1.25;
        const size = Math.min(width * 0.23, 240);
        const x =
          width * (0.25 + ((cycle * 0.382 + 0.54) % 0.6)) - k * size * 1.85;
        const y = height * (0.07 + ((cycle * 0.317) % 0.33)) + k * size * 0.72;
        const gradient = ctx.createLinearGradient(
          x,
          y,
          x + size,
          y - size * 0.39,
        );
        gradient.addColorStop(0, "#fff");
        gradient.addColorStop(0.16, "#b6ddff9c");
        gradient.addColorStop(1, "#649bff00");
        ctx.globalAlpha = Math.sin(k * Math.PI) * 0.87;
        ctx.strokeStyle = gradient;
        ctx.lineWidth = 1.15;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + size, y - size * 0.39);
        ctx.stroke();
        ctx.fillStyle = "#fff";
        ctx.beginPath();
        ctx.arc(x, y, 1.4, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
    function resize() {
      width = el.clientWidth;
      height = el.clientHeight;
      if (!width || !height) return;
      const dpr = Math.min(
        devicePixelRatio,
        1.2,
        Math.sqrt(1350000 / (width * height)),
      );
      el.width = width * dpr;
      el.height = height * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      draw(performance.now());
    }
    const observer = new ResizeObserver(resize);
    observer.observe(el);
    function tick(now: number) {
      if (now - last >= 40 && !document.querySelector(".transit")) {
        draw(now);
        last = now;
      }
      frame = requestAnimationFrame(tick);
    }
    function sync() {
      cancelAnimationFrame(frame);
      if (!quiet && !document.hidden) frame = requestAnimationFrame(tick);
    }
    sync();
    document.addEventListener("visibilitychange", sync);
    return () => {
      observer.disconnect();
      document.removeEventListener("visibilitychange", sync);
      cancelAnimationFrame(frame);
    };
  }, [quiet, suspended]);
  return <canvas ref={canvas} className="orbit-dust" aria-hidden />;
}
