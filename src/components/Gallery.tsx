"use client";
import { useRef, useState, useEffect } from "react";
import {
  ArrowLeft,
  ArrowRight,
  GalleryHorizontalEnd,
  LayoutGrid,
  Rows3,
  Maximize2,
  Search,
  X,
} from "lucide-react";
import { motion, useMotionValue, useSpring } from "framer-motion";
import { Print, pad, type Photo } from "./Orbit";
import "./gallery.css";

type Props = {
  photos: Photo[];
  years: string[];
  year: string;
  search: string;
  setYear: (year: string) => void;
  setSearch: (query: string) => void;
  quiet: boolean;
  blocked: boolean;
  pending: boolean;
  en: boolean;
  open: (i: number, rect: DOMRect) => void;
};
type Mode = "film" | "grid" | "list";
export default function Gallery({
  photos,
  years,
  year,
  search,
  setYear,
  setSearch,
  quiet,
  blocked,
  pending,
  en,
  open,
}: Props) {
  const [mode, setMode] = useState<Mode>("film");
  const [selected, select] = useState(0);
  const rail = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; y: number } | null>(null);
  const pull = useMotionValue(0);
  const offset = useSpring(pull, { stiffness: 385, damping: 33, mass: 0.55 });
  const moved = useRef(false);
  const wheel = useRef({ amount: 0, time: 0, last: 0 });
  const count = photos.length;
  const index = selected < count ? selected : 0;
  const current = photos[index];
  const controls = [
    ["film", GalleryHorizontalEnd, en ? "Filmstrip" : "Film"],
    ["grid", LayoutGrid, en ? "Grid" : "Kisi"],
    ["list", Rows3, en ? "List" : "Daftar"],
  ] as const;
  function shift(d: number) {
    if (count > 1) select((index + d + count) % count);
  }
  useEffect(() => {
    if (mode !== "film" || blocked || count < 2) return;
    function key(e: KeyboardEvent) {
      if (
        e.target instanceof HTMLInputElement ||
        e.altKey ||
        e.ctrlKey ||
        e.metaKey
      )
        return;
      if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
        e.preventDefault();
        select((index + (e.key === "ArrowLeft" ? -1 : 1) + count) % count);
      }
    }
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [index, mode, count, blocked]);
  useEffect(() => {
    const bar = rail.current;
    const item = bar?.children[index] as HTMLElement | undefined;
    if (!bar || !item) return;
    const center = () =>
      bar.scrollTo({
        left: item.offsetLeft + (item.offsetWidth - bar.clientWidth) / 2,
        behavior: quiet ? "instant" : "smooth",
      });
    const observer = new ResizeObserver(center);
    observer.observe(bar);
    return () => observer.disconnect();
  }, [index, mode, count, quiet]);

  return (
    <div className="film-gallery" data-mode={mode}>
      <header className="film-header">
        <h1>
          {en ? "Gallery" : "Galeri"}
          <sup aria-live="polite">{pad(count)}</sup>
        </h1>
        <div className="film-years">
          {["", ...years].map((y) => (
            <button
              key={y}
              aria-pressed={year === y}
              onClick={() => {
                select(0);
                setYear(y);
              }}
            >
              {y || (en ? "All" : "Semua")}
            </button>
          ))}
        </div>
        <label className="film-search">
          <Search size={16} />
          <input
            type="search"
            placeholder={en ? "Search photos" : "Cari foto"}
            aria-label={en ? "Search photos" : "Cari foto"}
            value={search}
            onChange={(e) => {
              select(0);
              setSearch(e.target.value);
            }}
          />
          {search && (
            <button
              aria-label={en ? "Clear" : "Hapus pencarian"}
              onClick={() => {
                select(0);
                setSearch("");
              }}
            >
              <X size={16} />
            </button>
          )}
        </label>
        <div className="film-modes">
          {controls.map(([id, Icon, label]) => (
            <button
              key={id}
              title={label}
              aria-label={label}
              aria-pressed={mode === id}
              onClick={() => setMode(id)}
            >
              <Icon size={18} />
            </button>
          ))}
        </div>
      </header>
      {pending || !current ? (
        <div className="film-empty" role="status">
          {pending
            ? en
              ? "Loading photos…"
              : "Memuat foto…"
            : en
              ? "No photos found."
              : "Foto tidak ditemukan."}
          {!pending && (
            <button
              onClick={() => {
                select(0);
                setSearch("");
                setYear("");
              }}
            >
              {en ? "Show all" : "Tampilkan semua"}
            </button>
          )}
        </div>
      ) : mode === "film" ? (
        <>
          <div className="film-halo" aria-hidden>
            <motion.div
              key={current.id}
              initial={{ opacity: quiet ? 1 : 0 }}
              animate={{ opacity: 1 }}
            >
              <Print photo={current} />
            </motion.div>
          </div>
          <motion.div
            className="film-stage"
            style={quiet ? undefined : { x: offset }}
            onWheel={(e) => {
              if (e.ctrlKey || blocked) return;
              const now = performance.now(),
                w = wheel.current;
              const delta =
                (Math.abs(e.deltaY) > Math.abs(e.deltaX)
                  ? e.deltaY
                  : e.deltaX) * (e.deltaMode ? 16 : 1);
              if (now - w.time > 150 || delta * w.amount < 0) w.amount = 0;
              w.time = now;
              if (now - w.last < 330) return;
              w.amount += delta;
              if (Math.abs(w.amount) >= 42) {
                shift(Math.sign(w.amount));
                w.amount = 0;
                w.last = now;
              }
            }}
            onPointerDown={(e) => {
              pull.set(0);
              moved.current = false;
              if (!e.isPrimary || e.button !== 0) {
                drag.current = null;
                return;
              }
              drag.current = { x: e.clientX, y: e.clientY };
              (e.target as HTMLElement).setPointerCapture(e.pointerId);
            }}
            onPointerMove={(e) => {
              const start = drag.current;
              if (!start || quiet || blocked || count < 2) return;
              const dx = e.clientX - start.x;
              if (Math.abs(dx) > Math.abs(e.clientY - start.y)) {
                pull.set(78 * Math.tanh(dx / 135));
              }
            }}
            onPointerCancel={() => {
              drag.current = null;
              pull.set(0);
            }}
            onPointerUp={(e) => {
              pull.set(0);
              const start = drag.current;
              drag.current = null;
              if (!start) return;
              const dx = start.x - e.clientX,
                dy = start.y - e.clientY;
              if (Math.abs(dx) > 42 && Math.abs(dx) > Math.abs(dy)) {
                moved.current = true;
                shift(Math.sign(dx));
              }
            }}
          >
            {photos.map((p, i) => {
              // Shortest signed distance along the circular strip.
              let slot = i - index;
              if (slot > count / 2) slot -= count;
              if (slot < -count / 2) slot += count;
              if (Math.abs(slot) > 2) return null;
              const side = Math.sign(slot),
                depth = Math.abs(slot);
              return (
                <motion.button
                  key={p.id}
                  className="film-slide"
                  onLoadCapture={({ target, currentTarget }) => {
                    if (
                      target instanceof HTMLImageElement &&
                      target.naturalHeight
                    ) {
                      currentTarget.style.setProperty(
                        "--ratio",
                        String(target.naturalWidth / target.naturalHeight),
                      );
                    }
                  }}
                  data-depth={depth}
                  style={{ zIndex: 4 - depth }}
                  initial={quiet ? false : { opacity: 0 }}
                  animate={{
                    x: side * (depth === 2 ? 112 : 74) + "%",
                    y: depth * depth * 3 + "%",
                    scale: [1, 0.78, 0.61][depth],
                    rotate: side * depth * 5,
                    opacity: [1, 0.76, 0.42][depth],
                  }}
                  transition={{
                    duration: quiet ? 0 : 0.55,
                    ease: [0.2, 0.78, 0.2, 1],
                  }}
                  tabIndex={depth ? -1 : 0}
                  aria-label={
                    (depth
                      ? en
                        ? "Select "
                        : "Pilih "
                      : en
                        ? "Open "
                        : "Buka ") + p.title
                  }
                  onClick={(e) => {
                    if (moved.current && e.detail) return;
                    if (depth) select(i);
                    else
                      open(
                        i,
                        e.currentTarget
                          .querySelector("img")!
                          .getBoundingClientRect(),
                      );
                  }}
                >
                  <Print
                    photo={p}
                    sizes={depth ? "360px" : "(max-width:740px) 85vw, 55vw"}
                  />
                  {!depth && (
                    <>
                      <span className="focus-marks" aria-hidden />
                      <Maximize2 />
                    </>
                  )}
                </motion.button>
              );
            })}
          </motion.div>
          <div className="film-caption">
            <button
              aria-label={en ? "Previous photo" : "Foto sebelumnya"}
              disabled={count < 2}
              onClick={() => shift(-1)}
            >
              <ArrowLeft />
            </button>
            <div aria-live="polite">
              <motion.h2
                key={current.id}
                initial={quiet ? false : { opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
              >
                {current.title} <em>{current.year}</em>
              </motion.h2>
              <small>
                {pad(index + 1)}{" "}
                <i>
                  <span style={{ width: ((index + 1) / count) * 100 + "%" }} />
                </i>{" "}
                {pad(count)}
              </small>
            </div>
            <button
              aria-label={en ? "Next photo" : "Foto berikutnya"}
              disabled={count < 2}
              onClick={() => shift(1)}
            >
              <ArrowRight />
            </button>
          </div>
          <div className="film-reel" ref={rail}>
            {photos.map((p, i) => (
              <button
                key={p.id}
                aria-current={i === index ? "true" : undefined}
                aria-label={pad(i + 1) + " " + p.title}
                onClick={() => select(i)}
              >
                <Print photo={p} sizes="112px" lazy={Math.abs(index - i) > 4} />
                {index === i && (
                  <motion.span
                    className="reel-cue"
                    aria-hidden
                    layoutId={quiet || blocked ? undefined : "gallery-cue"}
                    transition={{
                      duration: quiet ? 0 : 0.4,
                      ease: [0.2, 0.85, 0.22, 1],
                    }}
                  />
                )}
              </button>
            ))}
          </div>
        </>
      ) : (
        <div className={"film-" + mode}>
          {photos.map((p, i) => (
            <motion.button
              key={p.id}
              initial={quiet ? false : { opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: quiet ? 0 : Math.min(i * 0.025, 0.16) }}
              onClick={(e) => {
                select(i);
                open(
                  i,
                  e.currentTarget.querySelector("img")!.getBoundingClientRect(),
                );
              }}
            >
              <small>{pad(i + 1)}</small>
              <div>
                <Print
                  photo={p}
                  lazy={i > 5}
                  sizes="(max-width:850px) 48vw, 36vw"
                />
              </div>
              <span>{p.title}</span>
              <time>{p.year}</time>
              <Maximize2 size={18} />
            </motion.button>
          ))}
        </div>
      )}
    </div>
  );
}
