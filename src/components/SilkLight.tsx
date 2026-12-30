"use client";

import { useEffect, useRef } from "react";
import { clamp, clusterRadius, drawCluster, ease, poses } from "./galaxy";

type Paint = (now: number, reduced: boolean) => void;
const lights = new Set<Paint>();
let frame = 0;
let motion: MediaQueryList;
function loop(now: number) {
  if (document.hidden) return;
  // Once in flight the foreground canvas owns the entire animation.
  if (!document.querySelector(".entering") || motion.matches) {
    for (const paint of lights) paint(now, motion.matches);
  }
  if (!motion.matches) frame = requestAnimationFrame(loop);
}
function resume() {
  cancelAnimationFrame(frame);
  loop(performance.now());
}

// One clock for the header, menu and home page. Idle clouds only need 30Hz.
function subscribe(paint: Paint) {
  lights.add(paint);
  if (lights.size === 1) {
    motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    motion.addEventListener("change", resume);
    document.addEventListener("visibilitychange", resume);
    resume();
  } else paint(performance.now(), motion.matches);
  return () => {
    lights.delete(paint);
    if (!lights.size) {
      cancelAnimationFrame(frame);
      motion.removeEventListener("change", resume);
      document.removeEventListener("visibilitychange", resume);
    }
  };
}

export default function SilkLight({
  seed = 0,
  amber = false,
}: {
  seed?: number;
  amber?: boolean;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current!;
    const context = canvas.getContext("2d");
    if (!context) return;
    const ctx = context;
    const target = canvas.closest<HTMLElement>(".light-link,.class-seal");
    const pages = canvas.closest<HTMLElement>(".pages");
    const pose = { seed, amber, time: 0, gather: 0 };
    poses.set(canvas, pose);
    ctx.setTransform(2, 0, 0, 2, 128, 80);
    let last = -Infinity,
      progress = 0;
    let hover = false,
      focused = false;
    function paint(now: number, reduced: boolean) {
      if (!reduced && (pages?.inert || target?.classList.contains("entering")))
        return;
      const active = hover || focused;
      const elapsed = now - last;
      if (!reduced && elapsed < 32 && !active && progress === 0) return;
      const dt = Math.min(elapsed, 42);
      progress = reduced
        ? Number(active)
        : clamp(progress + (active ? dt / 410 : -dt / 320));
      pose.gather = ease(0, 1, progress);
      pose.time = now / 1000;
      last = now;
      ctx.clearRect(-64, -40, 128, 80);
      drawCluster(ctx, pose, clusterRadius(pose.gather));
    }
    const stop = subscribe(paint);
    function update() {
      if (motion.matches) paint(performance.now(), true);
    }
    const enter = (e: PointerEvent) => {
      if (e.pointerType !== "touch") {
        hover = true;
        update();
      }
    };
    const leave = () => {
      hover = false;
      update();
    };
    const focus = () => {
      focused = !!target?.matches(":focus-visible");
      update();
    };
    const blur = () => {
      focused = false;
      update();
    };
    target?.addEventListener("pointerenter", enter);
    target?.addEventListener("pointerleave", leave);
    target?.addEventListener("focus", focus);
    target?.addEventListener("blur", blur);
    return () => {
      stop();
      poses.delete(canvas);
      target?.removeEventListener("pointerenter", enter);
      target?.removeEventListener("pointerleave", leave);
      target?.removeEventListener("focus", focus);
      target?.removeEventListener("blur", blur);
    };
  }, [seed, amber]);
  return (
    <span className="starlight" aria-hidden>
      <canvas width={256} height={160} ref={ref} />
    </span>
  );
}
