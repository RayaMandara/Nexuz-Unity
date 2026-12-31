"use client";
import { useEffect, useRef } from "react";

type DustProps = { quiet: boolean; suspended?: boolean; position?: number };

// Keep the dust in its own layer so particles never interfere with the links.
export default function OrbitDust({
  quiet,
  suspended,
  position = 0,
}: DustProps) {
  const movement = useRef({ index: position, at: -5000, direction: 0 });
  useEffect(() => {
    if (movement.current.index !== position) {
      movement.current = {
        index: position,
        at: performance.now(),
        direction: Math.sign(position - movement.current.index),
      };
    }
  }, [position]);
  const mounted = useRef<number | null>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    if (suspended) return;
    const el = canvas.current!;
    const context = el.getContext("2d");
    if (!context) return;
    const ctx = context;
    const stage = el.parentElement!;
    // Use the link's resting position once on hover, never force layout per frame.
    let active: HTMLElement | null = null;
    let starX = 0,
      starY = 0,
      entry = 0,
      exit = -Infinity;
    function locate(link: HTMLElement) {
      const point = link.querySelector(".starlight")!.getBoundingClientRect();
      const area = el.getBoundingClientRect();
      starX = point.left + point.width / 2 - area.left - width / 2;
      starY = point.top + point.height / 2 - area.top - height / 2;
    }
    function illuminate(e: Event) {
      if (quiet || !(e.target instanceof Element)) return;
      const target = e.target.closest<HTMLElement>(".light-link");
      if (target && target !== active) {
        active = target;
        entry = performance.now();
        locate(target);
      }
      if (!target && active) {
        active = null;
        exit = performance.now();
      }
    }
    function release(e: Event) {
      if (
        (e as FocusEvent).relatedTarget instanceof Element &&
        ((e as FocusEvent).relatedTarget as Element).closest(".light-link")
      )
        return;
      if (active) {
        active = null;
        exit = performance.now();
      }
    }
    stage.addEventListener("pointerover", illuminate);
    stage.addEventListener("focusin", illuminate);
    stage.addEventListener("focusout", release);
    stage.addEventListener("pointerleave", release);

    // 24 sparks follow the curve from the wordmark to the selected light.
    function bridge(now: number) {
      const age = (now - entry) / 1000;
      const alpha = active
        ? Math.min(1, age * 3)
        : Math.max(0, 1 - (now - exit) / 350);
      if (!alpha || quiet) return;
      const warm = active?.dataset.id === "last";
      ctx.save();
      ctx.translate(width / 2, height / 2);
      ctx.globalCompositeOperation = "lighter";
      const bend = starX * starY > 0 ? 1 : -1;
      const a = 0.5 * starX - 0.43 * bend * starY,
        b = 0.5 * starY + 0.43 * bend * starX;
      const gradient = ctx.createLinearGradient(0, 0, starX, starY);
      gradient.addColorStop(0, "transparent");
      gradient.addColorStop(0.48, warm ? "#ffba6255" : "#8dc8ff40");
      gradient.addColorStop(1, warm ? "#ffcc87" : "#a6dcff");
      ctx.globalAlpha = alpha * 0.85;
      ctx.strokeStyle = gradient;
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(a, b, starX, starY);
      ctx.stroke();
      ctx.fillStyle = warm ? "#ffd291" : "#ccefff";
      for (let i = 0; i < 24; i++) {
        const t = (i * 0.618 + age * (0.4 + 0.12 * (i % 3))) % 1;
        const k = 2 * t * (1 - t);
        const x = a * k + t * t * starX + Math.cos(i * 47 + age) * k * 32;
        const y = b * k + t * t * starY + Math.sin(i * 21 + age) * k * 32;
        ctx.globalAlpha = alpha * t;
        ctx.beginPath();
        ctx.arc(x, y, 0.7 + (i % 4) * 0.3, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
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
      if (!quiet) {
        const { at, direction } = movement.current;
        const progress = (now - at) / 950;
        if (progress >= 0 && progress < 1) {
          // The same wheel or swipe that advances the photos displaces the dust.
          ctx.fillStyle = "#cce4ff";
          const radius = Math.min(width * 0.36, height * 0.55);
          for (let i = 0; i < 72; i++) {
            const p = stars[i];
            const angle =
              p.phase - direction * (1 - (1 - progress) ** 3) * (0.4 + p.depth);
            const r = radius * (0.66 + p.depth * 0.8);
            const x = r * Math.cos(angle);
            const y =
              r * Math.sin(angle) * (width > height ? 0.53 : 1.23) - x * 0.14;
            ctx.globalAlpha =
              Math.sin(progress * Math.PI) * (0.3 + p.depth * 0.65);
            ctx.fillRect(
              width / 2 + x,
              height / 2 + y,
              1.3 + p.depth,
              1.3 + p.depth,
            );
          }
        }
        bridge(now);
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
      if (active) locate(active);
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
      stage.removeEventListener("pointerover", illuminate);
      stage.removeEventListener("focusin", illuminate);
      stage.removeEventListener("focusout", release);
      stage.removeEventListener("pointerleave", release);
      document.removeEventListener("visibilitychange", sync);
      cancelAnimationFrame(frame);
    };
  }, [quiet, suspended]);
  return <canvas ref={canvas} className="orbit-dust" aria-hidden />;
}
