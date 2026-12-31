"use client";
import { useEffect, useRef, useState } from "react";
import { ArrowLeft, Check, Download, Feather, X } from "lucide-react";
import { cardStyles, renderCard, type CardStyle } from "./postcardArt";
import { cardMessages } from "@/data/cardMessages";
import "./postcard.css";
import type { Photo } from "./Orbit";

function picture(src: string) {
  const frame = new Image();
  frame.crossOrigin = "anonymous";
  frame.src = src;
  return frame.decode().then(() => frame);
}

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
  const browse = useRef<HTMLButtonElement>(null);
  const lang = en ? "en" : "id";
  const [frame, setFrame] = useState<HTMLImageElement>();
  const [text, setText] = useState(
    cardMessages.find((g) => g.id === "reuni")!.messages[0][lang],
  );
  const [group, setGroup] = useState(cardMessages[0]);
  const [draft, setDraft] = useState<string | null>(null);
  const preview = draft ?? text;
  const browsing = draft !== null;
  function finishBrowsing(accept = false) {
    if (accept) setText(preview);
    setDraft(null);
    requestAnimationFrame(() => browse.current?.focus({ preventScroll: true }));
  }
  const [recipient, setRecipient] = useState(
    en ? "us, ten years from now" : "kita, sepuluh tahun lagi",
  );
  const [style, setStyle] = useState<CardStyle>(cardStyles[0].id);
  const [error, setError] = useState(false);
  const [exportState, setExportState] = useState<
    "idle" | "rendering" | "ready"
  >("idle");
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
              cardStyles[i].id,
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
    renderCard(canvas, frame, photo, style, heading, preview);
  }, [frame, photo, preview, heading, style]);
  useEffect(() => {
    if (exportState !== "ready") return;
    const timer = window.setTimeout(() => setExportState("idle"), 2100);
    return () => window.clearTimeout(timer);
  }, [exportState]);
  function download() {
    setError(false);
    setExportState("rendering");
    ref.current?.toBlob(
      (blob) => {
        if (!blob) {
          setExportState("idle");
          setError(true);
          return;
        }
        const a = document.createElement("a");
        a.href = URL.createObjectURL(blob);
        a.download =
          "Nexuz-" + photo.year + "-" + photo.id + "-" + style + ".jpg";
        a.click();
        setExportState("ready");
        setTimeout(() => URL.revokeObjectURL(a.href), 20000);
      },
      "image/jpeg",
      0.96,
    );
  }
  return (
    <div
      className="postcard"
      role="region"
      aria-labelledby="card-title"
      onKeyDown={(event) => {
        if (browsing && event.key === "Escape") {
          event.preventDefault();
          event.stopPropagation();
          finishBrowsing();
        }
      }}
    >
      <button
        autoFocus
        className="card-close"
        onClick={browsing ? () => finishBrowsing() : close}
        aria-label={
          browsing
            ? en
              ? "Cancel"
              : "Batal"
            : en
              ? "Close card"
              : "Tutup kartu"
        }
      >
        <X size={22} />
      </button>
      <div className="card-layout">
        <div className="card-proof" data-design={style}>
          {frame && <i key={style} aria-hidden className="proof-gloss" />}
          <canvas
            width={1080}
            height={1350}
            ref={ref}
            aria-label={[photo.title, heading, preview]
              .filter(Boolean)
              .join(". ")}
          />
          {!frame && !error && (
            <span role="status">
              {en ? "Preparing photo…" : "Menyiapkan foto…"}
            </span>
          )}
        </div>
        {browsing && (
          <div className="card-editor card-inspiration">
            <div className="ideas-heading">
              <button
                autoFocus
                onClick={() => finishBrowsing()}
                aria-label={en ? "Back" : "Kembali"}
              >
                <ArrowLeft size={21} />
              </button>
              <h2 id="card-title">
                {en ? (
                  <>
                    Pick a <em>message.</em>
                  </>
                ) : (
                  <>
                    Pilih <em>pesan.</em>
                  </>
                )}
              </h2>
            </div>
            <div
              className="ideas-groups"
              role="group"
              aria-label={en ? "Themes" : "Tema"}
            >
              {cardMessages.map((item) => (
                <button
                  key={item.id}
                  aria-pressed={item === group}
                  onClick={() => {
                    if (group === item) return;
                    setGroup(item);
                    setDraft(item.messages[0][lang]);
                  }}
                >
                  {item.label[lang]}
                </button>
              ))}
            </div>
            <div
              key={group.id}
              className="ideas-lines"
              role="group"
              aria-label={group.label[lang]}
            >
              {group.messages.map((message, i) => (
                <button
                  key={message.id}
                  aria-pressed={draft === message[lang]}
                  onClick={() => setDraft(message[lang])}
                >
                  <span aria-hidden>
                    {draft === message[lang] ? (
                      <Check size={17} />
                    ) : (
                      String(i + 1).padStart(2, "0")
                    )}
                  </span>
                  {message[lang]}
                </button>
              ))}
            </div>
            <button
              className="card-save"
              disabled={draft === text}
              onClick={() => finishBrowsing(true)}
            >
              <Check size={18} />
              {en ? "Use this message" : "Pakai pesan ini"}
            </button>
          </div>
        )}
        <div className="card-editor" hidden={browsing}>
          <h2 id={browsing ? undefined : "card-title"}>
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
            {cardStyles.map(({ id, label, en: english }) => (
              <button
                key={id}
                aria-pressed={style === id}
                onClick={() => setStyle(id)}
              >
                <canvas width="112" height="140" aria-hidden="true" />
                {en ? english : label}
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
          <div className="card-writing">
            <div className="card-message-heading">
              <label htmlFor="card-message">{en ? "Message" : "Pesan"}</label>
              <small>{text.length} / 96</small>
              <button
                ref={browse}
                onClick={() => {
                  setDraft(text);
                  ref.current?.closest(".postcard")?.scrollTo({ top: 0 });
                }}
              >
                <Feather size={15} />
                {en ? "Message ideas" : "Pilih pesan"}
              </button>
            </div>
            <textarea
              id="card-message"
              rows={3}
              maxLength={96}
              value={text}
              placeholder={
                en ? "What will you remember?" : "Apa yang paling kamu ingat?"
              }
              onChange={(e) => setText(e.target.value)}
            />
          </div>
          {error && (
            <p role="alert">
              {en
                ? "Couldn’t prepare your card. Try again."
                : "Kartu belum bisa dibuat. Coba lagi."}
            </p>
          )}
          <button
            className="card-save"
            data-export={exportState}
            aria-live="polite"
            disabled={!frame || exportState === "rendering"}
            onClick={download}
          >
            {exportState === "ready" ? (
              <Check size={18} />
            ) : (
              <Download size={18} />
            )}
            {exportState === "ready"
              ? en
                ? "Download started"
                : "Unduhan dimulai"
              : exportState === "rendering"
                ? en
                  ? "Preparing JPG…"
                  : "Menyiapkan JPG…"
                : en
                  ? "Download JPG"
                  : "Unduh JPG"}
          </button>
        </div>
      </div>
    </div>
  );
}
