"use client";
import { useState, type CSSProperties, type MouseEvent } from "react";
import { enterOrbit } from "./orbitFlight";
import SilkLight from "./SilkLight";
import { Print, type Photo } from "./Orbit";
const destinations = [
  "home",
  "timeline",
  "siswa",
  "galeri",
  "projek",
  "games",
  "kenangan",
  "last",
];
type Props = {
  labels: Record<string, string>;
  page: string;
  mode: "map" | "track";
  quiet: boolean;
  memories?: Photo[];
  onDepart: (id: string) => void;
  onArrive: (id: string) => void;
};
const lights = destinations.filter((id) => id !== "home");

export default function LightNav({
  labels,
  page,
  mode,
  memories,
  quiet,
  onDepart,
  onArrive,
}: Props) {
  const [preview, setPreview] = useState<string | null>(null);
  const radial = mode === "map";
  const ids = radial ? destinations : lights;
  const glimpse =
    preview && memories?.length
      ? memories[destinations.indexOf(preview) % memories.length]
      : null;
  function travel(e: MouseEvent<HTMLAnchorElement>, id: string) {
    if (e.ctrlKey || e.metaKey || e.altKey || e.shiftKey || e.button !== 0)
      return;
    e.preventDefault();
    if (document.querySelector(".transit")) return;
    // The OS preference can change while this page stays open.
    const reduced =
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? quiet;
    if (reduced || !e.currentTarget.animate || page === id) {
      onArrive(id);
      return;
    }
    onDepart(id);
    void enterOrbit(e.currentTarget, () => onArrive(id));
  }
  return (
    <nav
      className={"light-" + mode}
      aria-label="Nexuz"
      data-preview={preview ?? undefined}
      onPointerDown={(e) => e.stopPropagation()}
    >
      {radial && (
        <div className="light-core" aria-hidden>
          {glimpse && (
            <div className="sky-glimpse" key={"memory-" + preview}>
              <Print photo={glimpse} sizes="360px" />
            </div>
          )}
          <small>
            2024 <i /> 2027
          </small>
          <em key={preview}>{preview ? labels[preview] : "Nexuz"}</em>
          <span>{preview ? "NEXUZ UNITY" : labels[page]}</span>
        </div>
      )}
      {ids.map((id, i) => {
        const style = {
          "--phase":
            (((radial ? 75 : 62) + (i * 100) / ids.length) % 100) + "%",
        } as CSSProperties;
        return (
          <span
            className="flight-lane"
            data-lane={i % 3}
            style={style}
            key={id}
          >
            <a
              href={"#" + id}
              data-id={id}
              className="light-link"
              data-seed={destinations.indexOf(id) + 1}
              onPointerEnter={
                radial
                  ? (e) => {
                      if (e.pointerType === "mouse") setPreview(id);
                    }
                  : undefined
              }
              onPointerLeave={
                radial
                  ? (e) => {
                      if (!e.currentTarget.classList.contains("entering"))
                        setPreview(null);
                    }
                  : undefined
              }
              onFocus={radial ? () => setPreview(id) : undefined}
              onBlur={radial ? () => setPreview(null) : undefined}
              onClick={(e) => travel(e, id)}
              aria-current={id === page ? "page" : undefined}
            >
              <SilkLight
                seed={destinations.indexOf(id) + 1}
                amber={id === "last"}
              />
              <span className="light-name">{labels[id]}</span>
            </a>
          </span>
        );
      })}
    </nav>
  );
}
