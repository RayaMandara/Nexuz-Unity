import { memo, type RefObject, useEffect, useRef } from "react";
import { createSky, width, height } from "./classSkyArt";
import { settleTime } from "./classWord";

type Props = {
  count: number;
  film: RefObject<Animation | null>;
  beats: RefObject<number[]>;
  hold: boolean;
  quiet: boolean;
};

function ClassSky({ count, film, beats, hold, quiet }: Props) {
  const sky = useRef<HTMLCanvasElement>(null);
  const artist = useRef<ReturnType<typeof createSky> | null>(null);
  useEffect(() => {
    if (!count) return;
    artist.current = createSky(count);
    return () => {
      artist.current = null;
    };
  }, [count]);
  useEffect(() => {
    const canvas = sky.current;
    const c = canvas?.getContext("2d");
    const draw = artist.current;
    if (!canvas || !c || !draw) return;
    let frame = 0,
      previous = -1,
      lastTick = -1,
      lastPaint = -Infinity;
    // Use the roll's clock throughout, including after a pause, resize or replay.
    const tick = (now: number) => {
      if (!hold) frame = requestAnimationFrame(tick);
      const times = beats.current;
      const current = Number(film.current?.currentTime ?? 0) / 1000;
      if (times.length !== count || current === lastTick) return;
      const next = times.findIndex((time) => time > current);
      const lit = next === -1 ? count : next;
      const moving =
        current > times[0] - 2.1 && current < times[count - 1] + settleTime + 2;
      if (lit === previous && (quiet || now - lastPaint < (moving ? 14 : 38)))
        return;
      if (lit !== previous) {
        canvas.dataset.lit = String(lit);
        canvas.dataset.complete = String(lit === count);
        previous = lit;
      }
      const word = String(
        current >= times[count - 1] + (quiet ? 0 : settleTime),
      );
      if (canvas.dataset.word !== word) canvas.dataset.word = word;
      draw(c, times, current, lit, quiet);
      lastTick = current;
      lastPaint = now;
    };
    const resize = () => {
      const scale = Math.min(
        2,
        Math.max(1, (canvas.clientWidth * devicePixelRatio) / width),
      );
      const w = Math.round(width * scale),
        h = Math.round(height * scale);
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      c.setTransform(w / width, 0, 0, h / height, 0, 0);
      lastTick = -1;
      previous = -1;
      cancelAnimationFrame(frame);
      tick(performance.now());
    };
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);
    resize();
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [count, hold, quiet, film, beats]);
  return count ? (
    <canvas
      className="bell-sky"
      width={width}
      height={height}
      ref={sky}
      aria-hidden
    />
  ) : null;
}

export default memo(ClassSky);
