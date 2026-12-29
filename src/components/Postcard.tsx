"use client";
import { useEffect, useRef, useState } from "react";
import { Download, X } from "lucide-react";
import { renderCard, type CardStyle } from "./postcardArt";
import "./postcard.css";
import type { Photo } from "./Orbit";

function picture(src: string) {
  const frame = new Image();
  frame.crossOrigin = "anonymous";
  frame.src = src;
  return frame.decode().then(() => frame);
}

const styles: CardStyle[] = ["album", "film", "orbit"];

export default function Postcard({
  photo,
  en,
  close,
}: {
  photo: Photo;
  en: boolean;
  close: () => void;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const samples = useRef<HTMLDivElement>(null);
  const [frame, setFrame] = useState<HTMLImageElement>();
  const [text, setText] = useState(
    en
      ? "One day, let’s take this photo again. Same people, same places."
      : "Kalau nanti kita ketemu lagi, foto bareng dengan posisi yang sama, ya.",
  );
  const [recipient, setRecipient] = useState(
    en ? "us, ten years from now" : "kita, sepuluh tahun lagi",
  );
  const [style, setStyle] = useState<CardStyle>("album");
  const [error, setError] = useState(false);
  const heading = recipient.trim()
    ? (en ? "To " : "Untuk ") + recipient.trim()
    : "";
  useEffect(() => {
    let live = true;
    Promise.all([
      picture(photo.src),
      document.fonts.load("italic 100px Instrument"),
      document.fonts.load("500 42px Manrope"),
      document.fonts.load("650 28px Manrope"),
    ])
      .then(([img]) => {
        if (!live) return;
        samples.current
          ?.querySelectorAll("canvas")
          .forEach((canvas, i) =>
            renderCard(
              canvas,
              img,
              photo,
              styles[i],
              en ? "To us" : "Untuk kita",
              photo.title,
            ),
          );
        setFrame(img);
      })
      .catch(() => {
        if (live) setError(true);
      });
    return () => {
      live = false;
    };
  }, [photo, en]);
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas || !frame) return;
    renderCard(canvas, frame, photo, style, heading, text);
  }, [frame, photo, text, heading, style]);
  function download() {
    ref.current?.toBlob(
      (blob) => {
        if (!blob) {
          setError(true);
          return;
        }
        const a = document.createElement("a");
        a.href = URL.createObjectURL(blob);
        a.download =
          "Nexuz-" + photo.year + "-" + photo.id + "-" + style + ".jpg";
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 20000);
      },
      "image/jpeg",
      0.96,
    );
  }
  return (
    <div className="postcard" role="region" aria-labelledby="card-title">
      <button
        autoFocus
        className="card-close"
        onClick={close}
        aria-label={en ? "Close card" : "Tutup kartu"}
      >
        <X size={22} />
      </button>
      <div className="card-layout">
        <div className="card-proof" data-design={style}>
          <canvas
            width={1080}
            height={1350}
            ref={ref}
            aria-label={[photo.title, heading, text].filter(Boolean).join(". ")}
          />
          {!frame && !error && (
            <span role="status">
              {en ? "Preparing photo…" : "Menyiapkan foto…"}
            </span>
          )}
        </div>
        <div className="card-editor">
          <h2 id="card-title">
            {en ? (
              <>
                Memory <em>card.</em>
              </>
            ) : (
              <>
                Kartu <em>kenangan.</em>
              </>
            )}
          </h2>
          <div
            className="card-styles"
            role="group"
            aria-label={en ? "Design" : "Desain"}
            ref={samples}
          >
            {styles.map((id) => (
              <button
                key={id}
                aria-pressed={style === id}
                onClick={() => setStyle(id)}
              >
                <canvas width="112" height="140" aria-hidden="true" />
                {id === "album" ? "Album" : id === "film" ? "Film" : "Orbit"}
              </button>
            ))}
          </div>
          <label>
            {en ? "To" : "Untuk"}
            <input
              value={recipient}
              onChange={(e) => setRecipient(e.target.value)}
              maxLength={36}
              placeholder={
                en
                  ? "A friend or the whole class"
                  : "Nama teman atau seisi kelas"
              }
            />
          </label>
          <label>
            <span>
              {en ? "Message" : "Pesan"} <small>{text.length} / 96</small>
            </span>
            <textarea
              rows={3}
              maxLength={96}
              value={text}
              placeholder={
                en ? "What will you remember?" : "Apa yang paling kamu ingat?"
              }
              onChange={(e) => setText(e.target.value)}
            />
          </label>
          {error && (
            <p role="alert">
              {en
                ? "Couldn’t prepare your card. Try again."
                : "Kartu belum bisa dibuat. Coba lagi."}
            </p>
          )}
          <button className="card-save" disabled={!frame} onClick={download}>
            <Download size={18} />
            {en ? "Download JPG" : "Unduh JPG"}
          </button>
        </div>
      </div>
    </div>
  );
}
