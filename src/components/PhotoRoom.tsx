"use client";

import { useRef, useState, useLayoutEffect, type CSSProperties } from "react";
import {
  ImageDown,
  ArrowLeft,
  ArrowRight,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { motion } from "framer-motion";
import { type Photo, pad, Print } from "./Orbit";
import Postcard from "./Postcard";
import { useLanguage } from "@/context/LanguageContext";
import "./photoRoom.css";

export default function PhotoRoom({
  list,
  first,
  origin,
  done,
  quiet,
}: {
  list: Photo[];
  first: number;
  origin?: DOMRect;
  done: () => void;
  quiet: boolean;
}) {
  const [index, setIndex] = useState(first);
  const [card, setCard] = useState(false);
  const [zoom, setZoom] = useState(false);
  const [failed, setFailed] = useState(false);
  const [ratio, setRatio] = useState(1.5);
  const [ready, setReady] = useState(false);
  const modal = useRef<HTMLDialogElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const strip = useRef<HTMLDivElement>(null);
  const cardButton = useRef<HTMLButtonElement>(null);
  const drag = useRef<{
    x: number;
    y: number;
    left: number;
    top: number;
  } | null>(null);
  const direction = useRef(0);
  const photo = list[index];
  const en = useLanguage().language === "en";
  const multiple = list.length > 1;
  useLayoutEffect(() => {
    const el = modal.current!;
    el.showModal();
    const frame = stage.current!;
    if (origin) {
      const box = frame.getBoundingClientRect();
      const x = origin.x + origin.width / 2 - box.x - box.width / 2;
      const y = origin.y + origin.height / 2 - box.y - box.height / 2;
      const scale = Math.min(
        origin.width / box.width,
        origin.height / box.height,
      );
      frame.animate(
        [
          {
            transform:
              "translate(" + x + "px," + y + "px) scale(" + scale + ")",
          },
          { transform: "none" },
        ],
        { duration: 490, easing: "cubic-bezier(.16,.8,.26,1)" },
      );
    }
    return () => el.close();
  }, [origin]);
  useLayoutEffect(() => {
    const el = stage.current!;
    el.scrollLeft = (el.scrollWidth - el.clientWidth) / 2;
    el.scrollTop = (el.scrollHeight - el.clientHeight) / 2;
    const rail = strip.current;
    const current = rail?.children[index] as HTMLElement | undefined;
    if (rail && current)
      rail.scrollTo({
        left: current.offsetLeft + (current.offsetWidth - rail.clientWidth) / 2,
        behavior: quiet ? "instant" : "smooth",
      });
  }, [zoom, index, quiet, ratio]);
  function select(next: number, step = next - index) {
    if (next === index) return;
    direction.current = Math.sign(step);
    setZoom(false);
    setReady(false);
    setFailed(false);
    setIndex(next);
  }
  function go(step: number) {
    select((index + step + list.length) % list.length, step);
  }
  function closeCard() {
    setCard(false);
    requestAnimationFrame(() => cardButton.current?.focus());
  }
  function dismiss() {
    if (card) closeCard();
    else if (zoom) setZoom(false);
    else done();
  }
  const zoomLabel = zoom
    ? en
      ? "Zoom out"
      : "Perkecil"
    : en
      ? "Zoom in"
      : "Perbesar";
  return (
    <dialog
      className="lightroom cinema-view"
      ref={modal}
      aria-label={photo.title}
      onCancel={(e) => {
        e.preventDefault();
        dismiss();
      }}
      onKeyDown={(e) => {
        if (e.key === "Escape") {
          e.preventDefault();
          if (!e.repeat) dismiss();
          return;
        }
        if (card) return;
        if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
          e.preventDefault();
          go(e.key === "ArrowLeft" ? -1 : 1);
        }
      }}
    >
      <div
        className="projection"
        inert={card}
        data-zoom={zoom}
        style={{ "--ratio": ratio } as CSSProperties}
      >
        <div className="projection-light" aria-hidden key={photo.id}>
          <Print photo={photo} />
        </div>
        <header className="projection-head">
          <span className="projection-mark">Nexuz</span>
          <span className="projection-counter">
            {pad(index + 1)}{" "}
            <i>
              <span
                style={{ width: ((index + 1) / list.length) * 100 + "%" }}
              />
            </i>{" "}
            {pad(list.length)}
          </span>
          <button
            className="print-action"
            ref={cardButton}
            onClick={() => setCard(true)}
            aria-label={en ? "Postcard" : "Kartu kenangan"}
          >
            <ImageDown />
            <span>{en ? "Postcard" : "Kartu kenangan"}</span>
          </button>
          <button
            aria-label={zoomLabel}
            title={zoomLabel}
            aria-pressed={zoom}
            onClick={() => setZoom(!zoom)}
          >
            {zoom ? <ZoomOut /> : <ZoomIn />}
          </button>
          <button aria-label={en ? "Close" : "Tutup"} onClick={done}>
            <X />
          </button>
        </header>
        <div
          className="projection-stage"
          ref={stage}
          onPointerDown={(e) => {
            if (!e.isPrimary || e.button !== 0) {
              drag.current = null;
              return;
            }
            const el = e.currentTarget;
            drag.current = {
              x: e.clientX,
              y: e.clientY,
              left: el.scrollLeft,
              top: el.scrollTop,
            };
            el.setPointerCapture(e.pointerId);
          }}
          onPointerMove={(e) => {
            const d = drag.current;
            if (!zoom || !d) return;
            e.currentTarget.scrollLeft = d.left + d.x - e.clientX;
            e.currentTarget.scrollTop = d.top + d.y - e.clientY;
          }}
          onPointerCancel={() => (drag.current = null)}
          onPointerUp={(e) => {
            const d = drag.current;
            drag.current = null;
            if (!d) return;
            const dx = d.x - e.clientX,
              dy = d.y - e.clientY;
            if (!zoom && Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.3)
              go(Math.sign(dx));
            else if (Math.hypot(dx, dy) < 6) setZoom(!zoom);
          }}
        >
          <motion.div
            key={photo.id}
            className="projection-image"
            initial={
              quiet
                ? false
                : { opacity: 0, x: direction.current * 36, scale: 0.98 }
            }
            animate={{ opacity: 1, x: 0, scale: 1 }}
            transition={{
              duration: quiet ? 0 : 0.38,
              ease: [0.2, 0.78, 0.24, 1],
            }}
          >
            {!ready && <Print photo={photo} />}
            {!failed && (
              <motion.img
                draggable={false}
                src={photo.src}
                alt={photo.title}
                onLoad={({ currentTarget: img }) => {
                  setRatio(img.naturalWidth / img.naturalHeight);
                  setReady(true);
                }}
                onError={() => setFailed(true)}
                style={{ opacity: ready ? 1 : 0 }}
              />
            )}
          </motion.div>
        </div>
        {multiple && (
          <>
            <button
              className="frame-step prev"
              aria-label={en ? "Previous photo" : "Foto sebelumnya"}
              onClick={() => go(-1)}
            >
              <ArrowLeft />
            </button>
            <button
              className="frame-step next"
              aria-label={en ? "Next photo" : "Foto berikutnya"}
              onClick={() => go(1)}
            >
              <ArrowRight />
            </button>
          </>
        )}
        <div className="projection-caption" aria-live="polite">
          <h2>
            {photo.title} <em>{photo.year}</em>
          </h2>
          {photo.description && <p>{photo.description}</p>}
        </div>
        {multiple && (
          <div className="projection-strip" ref={strip}>
            {list.map((p, i) => (
              <button
                key={p.id}
                aria-label={pad(i + 1) + " · " + p.title}
                aria-current={index === i ? "true" : undefined}
                onClick={() => select(i)}
              >
                <Print photo={p} />
              </button>
            ))}
          </div>
        )}
      </div>
      {card && <Postcard photo={photo} close={closeCard} en={en} />}
    </dialog>
  );
}
