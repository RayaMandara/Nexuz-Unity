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
      ctx.globalAlpha = 1;
    }
    function resize() {
      const dpr = Math.min(devicePixelRatio, el.clientWidth < 700 ? 1.2 : 1.5);
      width = el.clientWidth;
      height = el.clientHeight;
      if (!width || !height) return;
      el.width = width * dpr;
      el.height = height * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      draw(performance.now());
    }
    const observer = new ResizeObserver(resize);
    observer.observe(el);
    function tick(now: number) {
      if (now - last > 32) {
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
