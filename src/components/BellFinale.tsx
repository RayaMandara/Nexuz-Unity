"use client";
import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { drawCluster, ease } from "./galaxy";
import type { Photo } from "./Orbit";

export type Frames = { first?: string; last?: string };
const seconds = 6.8;

export function useFrames() {
  const [frames, set] = useState<Frames>({});
  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/finale", { signal: controller.signal })
      .then(async (r) => {
        if (r.ok) set(await r.json());
      })
      .catch(() => {
        /* The album serves as the offline fallback. */
      });
    return () => controller.abort();
  }, []);
  return frames;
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
    function paint(now: number) {
      const delta = now - last;
      if (delta >= 32 || !time.current || quiet || hold) {
        last = now;
        time.current += Math.min(delta, 80) / 1000;
        const t = quiet ? 5 : time.current;
        const gather = ease(0.2, 3.8, t);
        ctx!.setTransform(1, 0, 0, 1, 0, 0);
        ctx!.clearRect(0, 0, 960, 480);
        ctx!.translate(480, 240);
        drawCluster(
          ctx!,
          { seed: 7, amber: true, time: t * 0.66, gather },
          430 - 126 * gather,
          0,
          ease(0, 0.9, t),
          2.2,
        );
      }
      if (!quiet && !hold && time.current < 8)
        frame = requestAnimationFrame(paint);
    }
    paint(last);
    return () => cancelAnimationFrame(frame);
  }, [quiet, hold]);
  return <canvas ref={ref} width={960} height={480} aria-hidden />;
}
type Props = {
  photos: Photo[];
  frames: Frames;
  en: boolean;
  quiet: boolean;
  hold: boolean;
  step: number;
  next: () => void;
};

export default function BellFinale({
  photos,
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
    if (quiet || hold || step >= 2) return;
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
  const first = step === 0;
  const fallback =
    photos[first ? 0 : photos.length - 1]?.src || "/background.jpeg";
  const source = (first ? frames.first : frames.last) || fallback;
  const [attempt, retry] = useState(0);
  const [ready, develop] = useState(false);
  const caption = first
    ? en
      ? "When we took this, we were still learning each other’s names."
      : "Waktu foto ini diambil, kita masih sering lupa nama satu sama lain."
    : en
      ? "Now I can almost hear each of you laugh just by looking at this photo."
      : "Sekarang, lihat foto ini saja aku bisa dengar lagi suara ketawa kalian.";
  return (
    <div className="bell-cut" data-cut={step} aria-live="polite">
      {step < 2 ? (
        <figure>
          <div className="bell-print" data-ready={ready}>
            <Image
              sizes="(max-width: 740px) 78vw, 64vw"
              onLoad={() => develop(true)}
              unoptimized={
                attempt > 0 ||
                !source.includes("/storage/v1/object/public/gallery/")
              }
              priority
              width={1680}
              height={1040}
              src={
                attempt > 2
                  ? "/background.jpeg"
                  : attempt === 2
                    ? fallback
                    : source
              }
              alt={
                first
                  ? en
                    ? "Our early days"
                    : "Hari-hari pertama kita"
                  : en
                    ? "One of our last photos"
                    : "Menjelang perpisahan"
              }
              onError={() => retry((n) => Math.min(n + 1, 3))}
            />
          </div>
          <figcaption>
            <small>
              {first
                ? en
                  ? "01　 /　 When we met"
                  : "01　 /　 Waktu kita kenal"
                : en
                  ? "02　 /　 Before goodbye"
                  : "02　 /　 Sebelum berpisah"}
            </small>
            <p>{caption}</p>
          </figcaption>
        </figure>
      ) : (
        <footer className="bell-frame bell-ending">
          <Reunion hold={hold} quiet={quiet} />
          <em className="bell-seal">Nexuz</em>
          <h2>{en ? "One more school day?" : "Besok masuk, yuk."}</h2>
          <p>
            {en
              ? "I’d wake up early and put on that uniform one more time if I knew you’d all be there when I opened the classroom door."
              : "Aku mau bangun pagi dan pakai seragam sekali lagi. Asal waktu aku buka pintu kelas, kalian masih di sana."}
          </p>
          <small>SMK PARIWISATA TRIATMA JAYA BADUNG</small>
        </footer>
      )}
    </div>
  );
}
