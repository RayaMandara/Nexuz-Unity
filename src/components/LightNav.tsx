"use client";
import { useState, type CSSProperties, type MouseEvent } from "react";
import { enterOrbit } from "./orbitFlight";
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
  onArrive: (id: string) => void;
};
const lights = destinations.filter((id) => id !== "home");

export default function LightNav({
  labels,
  page,
  mode,
  quiet,
  onArrive,
}: Props) {
  const [preview, setPreview] = useState<string | null>(null);
  const radial = mode === "map";
  const ids = radial ? destinations : lights;
  function travel(e: MouseEvent<HTMLAnchorElement>, id: string) {
    if (e.ctrlKey || e.metaKey || e.altKey || e.shiftKey || e.button !== 0)
      return;
    e.preventDefault();
    if (document.querySelector(".transit")) return;
    if (quiet || !e.currentTarget.animate || page === id) {
      onArrive(id);
      return;
    }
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
          <small>
            2024 <i /> 2027
          </small>
          <em key={preview}>{preview ? labels[preview] : "Nexuz"}</em>
          <span>{preview ? "NEXUZ UNITY" : labels[page]}</span>
        </div>
      )}
      {ids.map((id, i) => {
        const style = {
          "--delay": -i * 0.53 + "s",
          "--pulse": 2.25 + (i % 4) * 0.23 + "s",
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
              onPointerEnter={
                radial
                  ? (e) => {
                      if (e.pointerType === "mouse") setPreview(id);
                    }
                  : undefined
              }
              onPointerLeave={radial ? () => setPreview(null) : undefined}
              onFocus={radial ? () => setPreview(id) : undefined}
              onBlur={radial ? () => setPreview(null) : undefined}
              onClick={(e) => travel(e, id)}
              aria-current={id === page ? "page" : undefined}
            >
              <span className="starlight" aria-hidden />
              <span className="light-name">{labels[id]}</span>
            </a>
          </span>
        );
      })}
    </nav>
  );
}
