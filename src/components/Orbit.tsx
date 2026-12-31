"use client";
import OrbitDust from "./OrbitDust";
import Image from "next/image";
import {
  useRef,
  useState,
  useEffect,
  type ReactNode,
  type CSSProperties,
} from "react";
import { motion } from "framer-motion";
import { Maximize2 } from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";

export type Photo = {
  id: number;
  title: string;
  src: string;
  year: string;
  description?: string;
};
export const pad = (n: number) => String(n).padStart(2, "0");
export function Print({
  photo,
  sizes = "360px",
  lazy = false,
}: {
  photo: Photo;
  sizes?: string;
  lazy?: boolean;
}) {
  const [raw, setRaw] = useState(false);
  const [loaded, setLoaded] = useState(false);
  return (
    <Image
      width={520}
      height={350}
      alt={photo.title}
      src={photo.src}
      draggable={false}
      sizes={sizes}
      loading={lazy ? "lazy" : "eager"}
      data-developed={loaded}
      onLoad={() => setLoaded(true)}
      onError={() => setRaw(true)}
      unoptimized={
        raw || !photo.src.includes("/storage/v1/object/public/gallery/")
      }
    />
  );
}

// Optional public launch date. Ease into a warmer sky over the first year.
const reunionDate = Date.parse(
  (process.env.NEXT_PUBLIC_REUNION_DATE || "2027-07-01") + "T00:00:00+08:00",
);
const whispers: Record<string, [string, string]> = {
  "the beginning": [
    "Siapa teman pertamamu di kelas ini?",
    "Who did you talk to first?",
  ],
  "event agustusan": [
    "Masih ingat siapa yang kita dukung waktu itu?",
    "Remember who we cheered for?",
  ],
  "upacara bendera": [
    "Dulu, siapa yang berdiri di sebelahmu saat upacara?",
    "Who stood next to you in line?",
  ],
  "the stones": [
    "Kalau bisa kembali ke hari itu, apa yang ingin kamu katakan?",
    "What would you tell us in this photo?",
  ],
  p5: [
    "Masih ingat siapa saja teman satu kelompokmu?",
    "Can you still name your group?",
  ],
  bioskop: [
    "Mana yang lebih kamu ingat, filmnya atau teman yang duduk di sebelahmu?",
    "Remember the movie, or just who you saw it with?",
  ],
  studytour: [
    "Di perjalanan pulang, kamu duduk di sebelah siapa?",
    "Who sat beside you on the way back?",
  ],
  "foto majalah": [
    "Ternyata kita pernah serapi ini.",
    "We really did dress up for this.",
  ],
  persami: [
    "Siapa yang paling akhir tidur malam itu?",
    "Who was the last one awake?",
  ],
  "foto bersama di kelas": [
    "Masih ingat letak bangkumu?",
    "Could you still find your desk?",
  ],
};
function whisper(photo: Photo, en: boolean) {
  return (
    photo.description?.trim() ||
    whispers[photo.title.toLowerCase()]?.[en ? 1 : 0] ||
    photo.title
  );
}
// Coordinates are percentages of the stage, clockwise from the left.
const wide = [
  [9, 42, 19, -7],
  [26, 9, 13, 7],
  [42, 5, 11, -6],
  [57, 7, 13, 5],
  [78, 11, 16, -5],
  [99, 26, 14, 9],
  [90, 52, 18, 6],
  [98, 81, 13, -8],
  [72, 93, 14, -6],
  [54, 97, 12, 5],
  [35, 96, 15, -5],
  [14, 79, 14, 6],
  [-3, 68, 13, -7],
];
const narrow = [
  [0, 27, 24, -9],
  [17, 12, 33, 7],
  [48, 6, 21, -8],
  [77, 14, 33, 5],
  [102, 28, 23, -7],
  [103, 53, 19, -3],
  [97, 79, 26, 6],
  [87, 94, 24, -5],
  [52, 95, 34, -6],
  [18, 95, 20, 6],
  [5, 80, 24, -6],
  [-6, 55, 17, 7],
  [-7, 23, 14, 3],
];
type Props = {
  navigation: ReactNode;
  photos: Photo[];
  offset: number;
  rotate: (n: number) => void;
  open: (p: Photo, rect: DOMRect) => void;
  reduced: boolean;
  suspended: boolean;
};
export default function Orbit({
  navigation,
  photos,
  offset,
  rotate,
  open,
  reduced,
  suspended,
}: Props) {
  const [mobile, setMobile] = useState(false);
  const [reunion, setReunion] = useState(0);
  useEffect(() => {
    function season() {
      const age = Date.now() - reunionDate;
      if (age >= 0) setReunion(Math.min(1, 0.36 + age / 31557600000));
    }
    season();
    document.addEventListener("visibilitychange", season);
    return () => document.removeEventListener("visibilitychange", season);
  }, []);
  const pointerFrame = useRef(0);

  const press = useRef<number | null>(null);
  const drag = useRef(false);
  const stage = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const node = stage.current!;
    let distance = 0,
      last = 0,
      step = -Infinity,
      direction = 0;
    function scroll(e: WheelEvent) {
      if (e.ctrlKey) return;
      e.preventDefault();
      const delta =
        (Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY) *
        (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? node.clientHeight : 1);
      const now = performance.now();
      if (now - last > 150 || distance * delta < 0) distance = 0;
      last = now;
      distance += delta;
      if (
        Math.abs(distance) < 42 ||
        (now - step < 235 && direction === Math.sign(distance))
      )
        return;
      step = now;
      direction = Math.sign(distance);
      rotate(direction);
      distance = 0;
    }
    node.addEventListener("wheel", scroll, { passive: false });
    return () => {
      node.removeEventListener("wheel", scroll);
      cancelAnimationFrame(pointerFrame.current);
    };
  }, [rotate]);
  const { language } = useLanguage();
  const lowMotion = reduced;
  useEffect(() => {
    const mq = matchMedia("(max-aspect-ratio: 1/1)");
    const sync = () => setMobile(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);
  const slots = mobile ? narrow : wide;
  const visible = Math.min(slots.length, photos.length);
  // Keep one card beyond each edge so reversing never spawns a card at the title.
  const buffer = photos.length > 1 ? 1 : 0;
  const entries = Array.from({ length: visible + 2 * buffer }, (_, j) => {
    const i = j - buffer;
    const index =
      (((i + offset) % photos.length) + photos.length) % photos.length;
    const slot = Math.floor((i * slots.length) / visible);
    const hidden = i < 0 || i >= visible;
    const position = hidden ? [-10, i < 0 ? 60 : 64, 12, -6] : slots[slot];
    return {
      photo: photos[index],
      position,
      slot,
      hidden,
      key: offset + i,
      index,
    };
  });
  return (
    <div
      className="universe"
      ref={stage}
      style={{ "--reunion": reunion } as CSSProperties}
      onPointerDown={(e) => {
        drag.current = false;
        press.current = e.clientX;
      }}
      onPointerCancel={() => (press.current = null)}
      onPointerUp={(e) => {
        if (press.current !== null) {
          const dx = press.current - e.clientX;
          press.current = null;
          if (Math.abs(dx) > 30) {
            drag.current = true;
            rotate(Math.sign(dx));
          }
        }
      }}
      onPointerMove={(e) => {
        if (lowMotion || e.pointerType !== "mouse") return;
        const node = e.currentTarget;
        cancelAnimationFrame(pointerFrame.current);
        pointerFrame.current = requestAnimationFrame(() => {
          const rect = node.getBoundingClientRect();
          node.style.setProperty(
            "--mx",
            String((e.clientX - rect.left) / rect.width - 0.5),
          );
          node.style.setProperty(
            "--my",
            String((e.clientY - rect.top) / rect.height - 0.5),
          );
        });
      }}
      onPointerLeave={(e) => {
        press.current = null;
        cancelAnimationFrame(pointerFrame.current);
        e.currentTarget.style.setProperty("--mx", "0");
        e.currentTarget.style.setProperty("--my", "0");
      }}
    >
      <div className="nebula" aria-hidden />
      {!!reunion && <div className="reunion-sun" aria-hidden />}
      <OrbitDust quiet={!!lowMotion} suspended={suspended} position={offset} />
      <div className="paths" aria-hidden>
        <i />
        <i />
        <i />
      </div>
      {navigation}
      <div className="orbit-title">
        <span>
          2024 <i /> 2027
        </span>
        <h1>Nexuz</h1>
        <p>
          {reunion
            ? language === "en"
              ? "Welcome back, class of 2024."
              : "Selamat datang kembali, angkatan 2024."
            : "SMK Pariwisata Triatma Jaya Badung"}
        </p>
      </div>
      {entries.map(
        ({ photo, position: [x, y, w, r], slot, hidden, key, index }) => (
          <motion.button
            key={key}
            inert={hidden}
            aria-hidden={hidden}
            className="satellite"
            aria-label={photo.title + " · " + photo.year}
            data-slot={slot}
            style={
              {
                width: mobile ? "33%" : "19%",
                aspectRatio:
                  index % 4 === 3 ? "1.67" : index % 3 === 0 ? "1.19" : "1.46",
                pointerEvents: hidden ? "none" : undefined,
                "--depth": (w - 7) * 3 + "px",
              } as CSSProperties
            }
            initial={
              hidden || lowMotion || photos.length === 1
                ? false
                : {
                    x: "0cqw",
                    y: "0cqh",
                    scale: 0.22,
                    opacity: 0,
                  }
            }
            animate={{
              x: x - 50 + "cqw",
              y: y - 50 + "cqh",
              rotate: r,
              scale: w / (mobile ? 33 : 19),
              opacity: hidden ? 0 : 1,
            }}
            transition={
              lowMotion
                ? { duration: 0 }
                : {
                    type: "spring",
                    stiffness: 152,
                    damping: 23,
                    mass: 0.85,
                    opacity: { duration: 0.32 },
                  }
            }
            onClick={(e) => {
              if (e.detail && drag.current) return;
              open(photo, e.currentTarget.getBoundingClientRect());
            }}
          >
            <span className="depth">
              <span className="photograph">
                <Print photo={photo} sizes="(max-width: 740px) 33vw, 19vw" />
                <span className="print-year" aria-hidden>
                  {photo.year}
                </span>
                <span className="orbit-hint">
                  <span>{whisper(photo, language === "en")}</span>
                  <Maximize2 size={14} />
                </span>
              </span>
            </span>
          </motion.button>
        ),
      )}
      <span className="sr-only">
        {language === "en"
          ? "Swipe or use arrow keys to move"
          : "Geser atau gunakan tombol panah untuk menjelajah"}
      </span>
    </div>
  );
}
