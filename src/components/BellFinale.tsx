"use client";
import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { drawCluster, ease, palette, stamp } from "./galaxy";
import { settleTime, weaveSky } from "./classWord";

export type Frames = { first?: string; last?: string };
const seconds = 6.8;

export function useFrames() {
  const [frames, set] = useState<Frames | null>(null);
  useEffect(() => {
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 12000);
    let live = true;
    fetch("/api/finale", { signal: controller.signal })
      .then(async (r) => {
        const value = r.ok ? await r.json() : {};
        if (live) set(value);
      })
      .catch(() => {
        if (live) set({});
      })
      .finally(() => clearTimeout(timeout));
    return () => {
      live = false;
      clearTimeout(timeout);
      controller.abort();
    };
  }, []);
  return frames;
}

const galaxyWord = weaveSky([], true);
const launch = 1.35;

// A few outlying stars peel away from the moving arms of the galaxy.
// They share the same canvas and clock as the five groups forming the name.
function reunionFrame(c: CanvasRenderingContext2D, t: number, quiet: boolean) {
  const gather = ease(0.1, 3.3, t);
  const light = palette(true);
  c.clearRect(0, 0, 960, 590);
  c.save();
  c.translate(480, 208);
  c.globalCompositeOperation = "lighter";
  for (let i = 1; i <= 165; i++) {
    const r = 140 + ((i * 83.6) % 300);
    const spin = i * 2.4 + t * (0.07 + 0.07 * (i % 4));
    const x = r * Math.cos(spin);
    const y = r * 0.35 * Math.sin(spin) - x * 0.14 + Math.sin(i * 1.9) * 23;
    const opacity =
      ease(0, 1.7, t) *
      (0.3 + 0.28 * Math.sin(spin * 2 + i)) *
      ease(465, 240, r);
    if (i % 12 === 0) stamp(c, light.light, x, y, 5 + (i % 7), opacity);
    else {
      c.globalAlpha = opacity;
      c.fillStyle = light.ice;
      c.fillRect(x, y, 2, 2);
    }
  }
  drawCluster(
    c,
    { seed: 7, amber: true, time: t * 0.68, gather },
    375 - (60 + Math.sin(t * 0.85) * 7) * gather,
    0,
    ease(0, 0.86, t),
    2.05,
  );
  // Keep a few embers in the space between the disc and the settled name.
  const afterglow = ease(
    launch + settleTime - 0.55,
    launch + settleTime + 1.7,
    t,
  );
  if (afterglow > 0) {
    for (let i = 1; i <= 95; i++) {
      const u = (i * 0.618 + t * (0.076 + 0.011 * (i % 6))) % 1;
      const x = Math.sin(i * 3.74 + u * 0.64) * (190 + ((i * 83) % 204));
      const y = 70 + u * 230 - x * 0.095;
      const intensity =
        afterglow *
        Math.sin(u * Math.PI) ** 2 *
        (0.28 + 0.24 * Math.cos(i * 2.39 + t * 1.4));
      if (i % 7 === 0) stamp(c, light.light, x, y, 5, intensity);
      else {
        c.fillStyle = light.ice;
        c.globalAlpha = intensity;
        c.fillRect(x, y, 2, 2);
      }
    }
  }
  c.translate(0, 255);
  galaxyWord(c, t - launch, t, Infinity, quiet);
  c.restore();
}

function Reunion({ quiet, hold }: { quiet: boolean; hold: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const time = useRef(0);
  useEffect(() => {
    const canvas = ref.current!;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    let frame = 0,
      last = performance.now();
    const paint = (now: number) => {
      const delta = now - last;
      if (
        delta >= (time.current < launch + settleTime ? 24 : 39) ||
        delta === 0
      ) {
        last = now;
        time.current += Math.min(delta, 100) / 1000;
        reunionFrame(
          ctx,
          quiet ? launch + settleTime + 1 : time.current,
          quiet,
        );
      }
      if (!quiet && !hold) frame = requestAnimationFrame(paint);
    };
    const resize = () => {
      const scale = Math.min(
        2,
        Math.max(1, (canvas.clientWidth * devicePixelRatio) / 960),
      );
      const w = Math.round(960 * scale),
        h = Math.round(590 * scale);
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      ctx.setTransform(w / 960, 0, 0, h / 590, 0, 0);
      cancelAnimationFrame(frame);
      last = performance.now();
      paint(last);
    };
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);
    resize();
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [quiet, hold]);
  return (
    <canvas ref={ref} width={960} height={590} role="img" aria-label="Nexuz" />
  );
}
type Props = {
  frames: Frames;
  en: boolean;
  quiet: boolean;
  hold: boolean;
  step: number;
  next: () => void;
};

export default function BellFinale({
  frames,
  en,
  quiet,
  hold,
  step,
  next,
}: Props) {
  // Remount for each cut. The remaining exposure survives menu, tab and user pauses.
  const elapsed = useRef(0);
  useEffect(() => {
    elapsed.current = 0;
  }, [step]);
  useEffect(() => {
    if (quiet || hold || step < 0 || step >= 2) return;
    const start = performance.now();
    const timer = window.setTimeout(
      next,
      Math.max(0, seconds * 1000 - elapsed.current),
    );
    return () => {
      elapsed.current += performance.now() - start;
      window.clearTimeout(timer);
    };
  }, [hold, quiet, step, next]);
  return (
    <div
      className="bell-cut"
      data-cut={step}
      hidden={step < 0}
      aria-live="polite"
    >
      {[frames.first, frames.last].map((source, i) => {
        if (!source) return null;
        const first = i === 0;
        const caption = first
          ? en
            ? "When we took this, we were still learning each other’s names."
            : "Saat foto ini diambil, kita masih belajar mengingat nama satu sama lain."
          : en
            ? "Now I can almost hear each of you laugh just by looking at this photo."
            : "Sekarang, setiap kali melihat foto ini, rasanya aku bisa mendengar tawa kalian lagi.";
        return (
          <figure key={i} hidden={step !== i}>
            <div className="bell-print">
              <Image
                sizes="(max-width: 740px) 78vw, 64vw"
                unoptimized={
                  !source.includes("/storage/v1/object/public/gallery/")
                }
                loading="eager"
                width={1680}
                height={1040}
                src={source}
                data-original={source}
                alt={
                  first
                    ? en
                      ? "Our early days"
                      : "Hari-hari pertama kita"
                    : en
                      ? "One of our last photos"
                      : "Menjelang perpisahan"
                }
              />
            </div>
            <figcaption>
              <small>
                {first
                  ? en
                    ? "01　 /　 When we met"
                    : "01　 /　 Saat kita baru kenal"
                  : en
                    ? "02　 /　 Before goodbye"
                    : "02　 /　 Sebelum berpisah"}
              </small>
              <p>{caption}</p>
            </figcaption>
          </figure>
        );
      })}
      {step === 2 && (
        <footer className="bell-frame bell-ending">
          <Reunion hold={hold} quiet={quiet} />
          <h2>{en ? "One more school day?" : "Besok kita sekelas lagi?"}</h2>
          <p>
            {en
              ? "I’d wake up early and put on that uniform one more time if I knew you’d all be there when I opened the classroom door."
              : "Aku ingin sekali lagi bangun pagi, memakai seragam, lalu membuka pintu kelas dan melihat kalian di sana."}
          </p>
          <small>SMK PARIWISATA TRIATMA JAYA BADUNG</small>
        </footer>
      )}
    </div>
  );
}
