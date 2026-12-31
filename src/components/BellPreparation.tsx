"use client";

import { useEffect, useRef, useState } from "react";
import { RotateCcw, Play } from "lucide-react";

// Check the nodes used on screen (including every repeated strip frame).
// A fetched file is not necessarily ready to paint.
async function develop(image: HTMLImageElement, signal: AbortSignal) {
  try {
    await image.decode();
    return true;
  } catch {
    if (signal.aborted) return false;
    // Some browsers reject decode() when the responsive source changes.
    if (image.complete && image.naturalWidth) return true;
    // Try the original if Next's thumbnail failed, or retry a portrait once.
    const original = image.dataset.original || image.currentSrc || image.src;
    image.removeAttribute("srcset");
    image.src = original;
    try {
      await image.decode();
      return true;
    } catch {
      if (signal.aborted) return false;
      if (image.closest(".bell-person")) image.hidden = true;
      else image.src = "/background.jpeg";
      return false;
    }
  }
}

type Props = {
  pending: boolean;
  failed: boolean;
  en: boolean;
  onReady: () => void;
};

export default function BellPreparation({
  pending,
  failed,
  en,
  onReady,
}: Props) {
  const panel = useRef<HTMLDivElement>(null);
  const [percent, setPercent] = useState(0);
  const [error, setError] = useState(false);
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    const timeout = window.setTimeout(() => setSlow(true), 20000);
    return () => clearTimeout(timeout);
  }, []);
  useEffect(() => {
    if (pending) return;
    const controller = new AbortController();
    const { signal } = controller;
    const images = Array.from(
      panel.current!.parentElement!.querySelectorAll("img"),
    );
    let count = 0;
    const prepared = images.map(async (image) => {
      const ok = await develop(image, signal);
      if (!signal.aborted && ok)
        setPercent(Math.floor((++count * 100) / images.length));
      return ok;
    });
    Promise.all(prepared).then(async (results) => {
      await document.fonts.ready;
      if (signal.aborted) return;
      if (failed || results.includes(false)) setError(true);
      else onReady();
    });
    return () => controller.abort();
  }, [pending, failed, onReady]);

  return (
    <div ref={panel} className="bell-leader">
      <div className="bell-dial" aria-hidden>
        <svg viewBox="0 0 240 240" fill="none">
          <circle cx="120" cy="120" r="93" stroke="#e4c98e25" />
          <circle
            cx="120"
            cy="120"
            r="85"
            stroke="#e4c98e45"
            strokeDasharray="1 4.56"
          />
          <circle
            className="bell-trace"
            cx="120"
            cy="120"
            r="93"
            stroke="currentColor"
            pathLength="100"
            strokeDasharray="100"
            strokeDashoffset={100 - percent}
            transform="rotate(-90 120 120)"
          />
          {Array.from({ length: 24 }, (_, i) => (
            <g
              key={i}
              transform={"rotate(" + 15 * i + " 120 120)"}
              opacity={i * 100 < percent * 24 ? 1 : 0.3}
            >
              <path d="M120 16V22" stroke="currentColor" />
              <circle cx="120" cy="27" r="1.7" fill="currentColor" />
            </g>
          ))}
        </svg>
        <em>
          {pending ? (
            "N"
          ) : (
            <>
              {percent}
              <sup>%</sup>
            </>
          )}
        </em>
      </div>
      <div className="bell-loading-title">
        The Last <em>Bell</em>
      </div>
      <p role="status">
        {error
          ? en
            ? "Some memories couldn't load."
            : "Sebagian kenangan belum bisa dimuat."
          : slow
            ? en
              ? "Still waiting for the photos…"
              : "Masih menunggu foto selesai dimuat…"
            : en
              ? "Preparing the class album…"
              : "Menyiapkan foto kelas…"}
      </p>
      {(error || slow) && (
        <div className="bell-retry">
          <button onClick={() => location.reload()}>
            <RotateCcw size={16} />
            {en ? "Retry" : "Coba lagi"}
          </button>
          {error && (
            <button onClick={onReady}>
              <Play size={16} />
              {en ? "Play what’s ready" : "Putar yang tersedia"}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
