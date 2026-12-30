"use client";
import { isHomeroomTeacher } from "@/lib/studentRole";
import BellFinale, { useFrames } from "./BellFinale";
import { useCallback, useEffect, useRef, useState } from "react";
import { Pause, Play, RotateCcw, SkipForward } from "lucide-react";
import Image, { getImageProps } from "next/image";
import { Print, type Photo } from "./Orbit";
import type { Student } from "./StudentList";
import "./lastBell.css";

type Props = {
  photos: Photo[];
  roster: Student[];
  en: boolean;
  quiet: boolean;
  blocked: boolean;
  failed: boolean;
  muted: boolean;
};

// Each person in the credits adds one light to the same arch.
function ClassSky({ count, lit }: { count: number; lit: number }) {
  if (!count) return null;
  const points = Array.from({ length: count }, (_, i) => {
    const t = (i + 0.5) / count;
    return {
      x: 12 + t * 456,
      y:
        44 -
        30 * Math.sin(t * Math.PI) +
        Math.sin(i * 8.3) * 5 +
        Math.cos(i * 7.9) * 4,
    };
  });
  return (
    <svg className="bell-sky" viewBox="0 0 480 64" aria-hidden>
      <defs>
        <radialGradient id="roll-light">
          <stop stopColor="#ffedc1" stopOpacity=".8" />
          <stop offset=".3" stopColor="#ffbf66" stopOpacity=".32" />
          <stop offset="1" stopColor="#ffba4c" stopOpacity="0" />
        </radialGradient>
      </defs>
      {points.map(({ x, y }, i) => (
        <g key={i} transform={`translate(${x} ${y})`} data-lit={i < lit}>
          {i > 0 && (
            <path d={`M0 0 L${points[i - 1].x - x} ${points[i - 1].y - y}`} />
          )}
          <circle r="13" fill="url(#roll-light)" />
          <circle r={i % 3 === 0 ? 1.85 : 1.35} fill="currentColor" />
        </g>
      ))}
    </svg>
  );
}

// Count calendar days in Bali, including our first day together.
const firstDay = Date.parse("2024-07-19T00:00:00+08:00");
const dayMs = 86400000;
function daysTogether() {
  return Math.max(0, Math.floor((Date.now() - firstDay) / dayMs) + 1);
}

function Together({
  en,
  quiet,
  hold,
}: {
  en: boolean;
  quiet: boolean;
  hold: boolean;
}) {
  const counter = useRef<HTMLOutputElement>(null);
  const [visible, setVisible] = useState(false);
  const elapsed = useRef(0);
  useEffect(() => {
    const node = counter.current!;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) elapsed.current = 0;
        setVisible(entry.isIntersecting);
      },
      { root: node.closest(".bell-screen"), rootMargin: "0px 0px -8% 0px" },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    if (!visible || hold) return;
    const node = counter.current!;
    const format = new Intl.NumberFormat(en ? "en-US" : "id-ID");
    const total = daysTogether();
    const started = performance.now() - elapsed.current;
    let frame = 0;
    function tick(now: number) {
      elapsed.current = Math.max(0, now - started);
      const t = quiet ? 1 : Math.min(1, elapsed.current / 1650);
      const value = format.format(Math.round(total * (1 - (1 - t) ** 3)));
      if (node.value !== value) node.value = value;
      if (t < 1) frame = requestAnimationFrame(tick);
    }
    tick(performance.now());
    return () => cancelAnimationFrame(frame);
  }, [visible, hold, en, quiet]);
  return (
    <div className="bell-frame bell-days">
      <small>{en ? "Since July 19, 2024" : "Sejak 19 Juli 2024"}</small>
      <div className="bell-count">
        <output ref={counter} aria-live="off">
          0
        </output>
        <em>{en ? "days together" : "hari bersama"}</em>
      </div>
      <p>
        {en
          ? "Of all those days, I miss the ones we never thought to photograph the most."
          : "Dari sekian banyak hari, aku paling kangen hari-hari yang nggak sempat kita foto."}
      </p>
    </div>
  );
}

function GalleryStrip({
  photos,
  right = false,
}: {
  photos: Photo[];
  right?: boolean;
}) {
  if (!photos.length) return null;
  const lane =
    photos.length === 1
      ? photos
      : photos.filter((_, i) => i % 2 === Number(right));
  // Each frame occupies 16% of the viewport. Repeat just enough for the seam.
  const frames = Array.from(
    { length: lane.length + 7 },
    (_, i) => lane[i % lane.length],
  );
  return (
    <div
      aria-hidden
      className={"bell-strip " + (right ? "bell-right" : "bell-left")}
    >
      <div
        style={{
          animationDuration: lane.length * (right ? 0.295 : 0.255) + "s",
        }}
      >
        {frames.map((photo, i) => (
          <Print key={photo.id + "-" + i} photo={photo} sizes="17vw" />
        ))}
      </div>
    </div>
  );
}
export default function LastBell({
  photos,
  roster,
  en,
  quiet,
  blocked,
  failed,
  muted,
}: Props) {
  const reel = useRef<HTMLDivElement>(null);
  const film = useRef<Animation | null>(null);
  const soundtrack = useRef<HTMLAudioElement>(null);
  const [needsTap, setNeedsTap] = useState(false);
  const [paused, setPaused] = useState(quiet);
  const [lit, setLit] = useState(0);
  const picks = useFrames();
  const first =
    picks.first ||
    photos.find((p) => p.title.toLowerCase() === "the beginning")?.src ||
    photos[0]?.src;
  const last = picks.last || photos[photos.length - 1]?.src;
  const frames = { first, last };
  const [cut, setCut] = useState(-1);
  const ended = cut === 2;
  const nextCut = useCallback(() => setCut((n) => Math.min(2, n + 1)), []);
  // Warm the same responsive source the closing scene will use.
  useEffect(() => {
    for (const src of [first, last]) {
      if (!src) continue;
      const image = new window.Image();
      image.fetchPriority = "low";
      image.decoding = "async";
      const { props } = getImageProps({
        src,
        width: 1680,
        height: 1040,
        sizes: "(max-width: 740px) 78vw, 64vw",
        alt: "",
        unoptimized: !src.includes("/storage/v1/object/public/gallery/"),
      });
      image.sizes = props.sizes || "";
      if (props.srcSet) image.srcset = props.srcSet;
      image.src = props.src;
    }
  }, [first, last]);
  const [hidden, setHidden] = useState(false);
  const hold = paused || blocked || hidden;
  const students = roster.filter((s) => !isHomeroomTeacher(s));
  const teachers = roster.filter(isHomeroomTeacher);

  useEffect(() => {
    if (!quiet) return;
    const frame = requestAnimationFrame(() => setPaused(true));
    return () => cancelAnimationFrame(frame);
  }, [quiet]);
  useEffect(() => {
    const visibility = () => setHidden(document.hidden);
    visibility();
    document.addEventListener("visibilitychange", visibility);
    return () => document.removeEventListener("visibilitychange", visibility);
  }, []);
  useEffect(() => {
    const strip = reel.current!;
    const screen = strip.parentElement!;
    let previous = 0;
    // Keep the same point in the roll when fonts load or the phone rotates.
    function measure() {
      const distance = strip.offsetHeight - screen.clientHeight;
      if (distance <= 0 || previous === distance) return;
      previous = distance;
      const old = film.current;
      const progress = old?.effect?.getComputedTiming().progress ?? 0;
      const running = old?.playState === "running";
      old?.cancel();
      const speed = 2 * Math.max(34, Math.min(52, screen.clientHeight * 0.055));
      // A change in pace as the cast crosses the centre, with the same
      // reading time for the opening dedication and the closing message.
      const cast = strip.querySelectorAll<HTMLElement>(".bell-cast");
      const centre = screen.clientHeight / 2;
      const start = cast.length ? cast[0].offsetTop - centre : 0;
      const last = cast[cast.length - 1];
      const end = last ? last.offsetTop + last.offsetHeight - centre : 0;
      const castTime = (end - start) / 2;
      const length = start + castTime + distance - end;
      const duration = (length / speed) * 1000;
      const frame = (pixels: number, offset: number) => ({
        transform: "translate3d(0," + -pixels + "px,0)",
        offset,
      });
      const animation = strip.animate(
        [
          frame(0, 0),
          ...(cast.length
            ? [
                frame(start, start / length),
                frame(end, (start + castTime) / length),
              ]
            : []),
          frame(distance, 1),
        ],
        { duration, fill: "both", easing: "linear" },
      );
      animation.pause();
      animation.currentTime = progress * duration;
      animation.onfinish = () => setCut((n) => (n === -1 ? 0 : n));
      film.current = animation;
      if (running) animation.play();
    }
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(screen);
    observer.observe(strip);
    return () => {
      observer.disconnect();
      film.current?.cancel();
      film.current = null;
    };
  }, []);
  useEffect(() => {
    const strip = reel.current!;
    const screen = strip.parentElement!;
    // Start the portrait push-in as it enters the visible part of the reel.
    const portraits = Array.from(strip.querySelectorAll(".bell-person"));
    const focus = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          entry.target.toggleAttribute("data-in-frame", entry.isIntersecting);
          if (entry.intersectionRatio >= 0.65) {
            const number = portraits.indexOf(entry.target) + 1;
            setLit((previous) => Math.max(previous, number));
          }
        }
      },
      { root: screen, rootMargin: "-10% 0px", threshold: [0, 0.65] },
    );
    portraits.forEach((person) => focus.observe(person));

    return () => focus.disconnect();
  }, [roster.length]);

  function playSong(song: HTMLAudioElement) {
    song.play().catch((error) => {
      if (error.name === "NotAllowedError" && soundtrack.current === song)
        setNeedsTap(true);
    });
  }
  useEffect(() => {
    if (hold || cut >= 0) film.current?.pause();
    else film.current?.play();
  }, [hold, cut]);

  // Only leaving the scene resets the music and side reels.
  useEffect(() => {
    const song = soundtrack.current!;
    if (hold) return;
    song.volume = 0.5;
    playSong(song);
    return () => song.pause();
  }, [hold]);

  function restart() {
    const song = soundtrack.current;
    if (song) {
      song.currentTime = 0;
      if (song.paused) playSong(song);
    }
    if (film.current) film.current.currentTime = 0;
    setLit(0);
    setCut(-1);
    setPaused(false);
  }
  function names(list: Student[], heading: string) {
    if (!list.length) return null;
    return (
      <div className="bell-cast">
        <h2>{heading}</h2>
        {list.map((s) => (
          <div key={s.id} className="bell-person">
            {s.photo && (
              <Image
                unoptimized
                width={400}
                height={420}
                src={s.photo}
                alt=""
                style={{
                  objectPosition:
                    (s.image_position_x ?? 50) +
                    "% " +
                    (s.image_position_y ?? 40) +
                    "%",
                }}
                onError={(e) => {
                  e.currentTarget.hidden = true;
                }}
              />
            )}
            <div className="bell-signature">
              <p>{s.name}</p>
              <small>
                {isHomeroomTeacher(s)
                  ? en
                    ? "Homeroom teacher"
                    : "Wali Kelas"
                  : s.nickname}
              </small>
            </div>
          </div>
        ))}
      </div>
    );
  }
  return (
    <section
      className="bell-screen"
      data-hold={hold}
      data-closing={cut >= 0}
      aria-label="The Last Bell"
    >
      <audio
        ref={soundtrack}
        src="/LAST-BELL.mp3"
        preload="auto"
        muted={muted}
        loop
        onPlaying={() => setNeedsTap(false)}
      />
      <div className="bell-projector" aria-hidden>
        <i />
        <i />
      </div>
      <svg width="0" height="0" aria-hidden style={{ position: "absolute" }}>
        <defs>
          <filter id="bell-vertical-motion" colorInterpolationFilters="sRGB">
            <feGaussianBlur stdDeviation="0 2.6" />
          </filter>
        </defs>
      </svg>
      <GalleryStrip photos={photos} />
      <GalleryStrip photos={photos} right />
      <div className="bell-grain" aria-hidden />
      <div className="bell-reel" ref={reel} aria-hidden={cut >= 0}>
        <header className="bell-frame">
          <small>NEXUZ UNITY　 /　 2024 — 2027</small>
          <h1>
            The Last <em>Bell</em>
          </h1>
          <p>
            {en
              ? "For three years we left saying, “See you tomorrow.” When was the last time we said it?"
              : "Tiga tahun kita bilang, “Sampai besok.” Rasanya aneh, ya, besok kita nggak perlu masuk kelas lagi."}
          </p>
        </header>
        <Together en={en} quiet={quiet} hold={hold || ended} />
        <div className="bell-dedication">
          <span>✦</span>
          <h2>{en ? "One more time, Ma’am." : "Sekali lagi, Bu."}</h2>
          <p>
            {en
              ? "I used to wait for my own name at roll call. Now I’d love to hear every single one, from the first to the last."
              : "Dulu pas absen, aku cuma nunggu namaku dipanggil. Sekarang aku pengin dengar nama kalian satu per satu, dari awal sampai akhir."}
          </p>
          {failed && (
            <p role="alert">
              {en ? "Names unavailable." : "Daftar nama gagal dimuat."}
            </p>
          )}
        </div>
        {names(students, en ? "Class of 2024" : "Angkatan 2024")}
        {names(
          teachers,
          en ? "With gratitude" : "Terima kasih, Bapak & Ibu Guru",
        )}
        <div className="bell-dedication">
          <span>✦</span>
          <h2>{en ? "Save me a seat." : "Titip satu kursi, ya."}</h2>
          <p>
            {en
              ? "We used to save each other a seat with a backpack. When life gets busy, let’s save each other a little time, too."
              : "Dulu kita saling menyisakan bangku. Nanti, kalau sudah sibuk, semoga kita masih bisa saling menyisakan waktu."}
          </p>
        </div>
        <div className="bell-frame" aria-hidden />
      </div>
      <ClassSky count={roster.length} lit={ended ? roster.length : lit} />
      {cut >= 0 && (
        <BellFinale
          key={cut}
          frames={frames}
          photos={photos}
          en={en}
          quiet={quiet}
          hold={hold}
          step={cut}
          next={nextCut}
        />
      )}
      <div className="bell-console">
        {needsTap && !hold && !muted && (
          <button
            className="bell-enable"
            onClick={() => {
              const song = soundtrack.current!;
              playSong(song);
            }}
          >
            <Play />
            {en ? "Play song" : "Putar lagu"}
          </button>
        )}
        <button onClick={() => (ended ? restart() : setPaused((v) => !v))}>
          {ended ? <RotateCcw /> : paused ? <Play /> : <Pause />}
          {ended
            ? en
              ? "Replay"
              : "Putar ulang"
            : paused
              ? en
                ? "Play"
                : "Putar"
              : en
                ? "Pause"
                : "Jeda"}
        </button>
        {!ended && (
          <button
            onClick={() => {
              if (cut < 0) {
                film.current?.finish();
                setCut(0);
                setPaused(false);
              } else nextCut();
            }}
          >
            {cut < 0 ? (en ? "Finale" : "Penutup") : en ? "Next" : "Lanjut"}
            <SkipForward />
          </button>
        )}
      </div>
    </section>
  );
}
