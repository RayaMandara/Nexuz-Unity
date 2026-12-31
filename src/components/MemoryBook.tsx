"use client";

import {
  type CSSProperties,
  useRef,
  useState,
  useEffect,
  useMemo,
} from "react";
import "./book.css";
import { getImageProps } from "next/image";
import { supabase } from "@/lib/supabase";
import { Print, type Photo, pad } from "./Orbit";
import {
  Send,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  ChevronsRight,
  PenLine,
  X,
} from "lucide-react";
import { useLanguage } from "../context/LanguageContext";

interface Memory {
  id: number;
  name: string;
  message: string;
  date: string;
  avatar: string;
}

// Preserve the full message and break at word boundaries when possible.
function paginate(memory: Memory) {
  const parts: Memory[] = [];
  let part = "",
    units = 0;
  for (const token of memory.message.split(/(\s+)/u)) {
    const length = Array.from(token).length;
    if (units + length > 150 && length <= 150 && token.trim() && part.trim()) {
      parts.push({ ...memory, message: part.trim() });
      part = "";
      units = 0;
    }
    for (const char of token) {
      const cost = char === "\n" ? 19 : 1;
      if (units + cost > 150) {
        if (part.trim()) parts.push({ ...memory, message: part.trim() });
        part = "";
        units = 0;
      }
      part += char;
      units += cost;
    }
  }
  if (part.trim() || !parts.length)
    parts.push({ ...memory, message: part.trim() });
  return parts;
}
// Measure the actual font and available space, including on rotation.
function fitText(el: HTMLDivElement | null) {
  if (!el) return;
  const resize = () => {
    const content = el.firstElementChild as HTMLElement;
    if (!content || !el.clientHeight) return;
    content.style.transform = "";
    const ratio = Math.min(1, el.clientHeight / content.offsetHeight);
    content.style.transform = "scale(" + ratio + ")";
  };
  const observer = new ResizeObserver(resize);
  observer.observe(el);
  observer.observe(el.firstElementChild!);
  resize();
  return () => observer.disconnect();
}
type Flip =
  "closed" | "opening" | "open" | "ending" | "next" | "prev" | "closing";
const MemoryBook = ({ album, quiet }: { album: Photo[]; quiet: boolean }) => {
  const [phase, setPhase] = useState<Flip>("closed");
  const [target, setTarget] = useState(0);
  const [failed, setFailed] = useState(false);
  const touch = useRef<{ x: number; y: number } | null>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const reader = useRef<HTMLDivElement>(null);

  const [page, turn] = useState(0);
  const [writing, write] = useState(false);
  const { t, language } = useLanguage();
  const [memories, setMemories] = useState<Memory[]>([]);
  const [name, setName] = useState("");
  const [message, setMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let live = true;
    supabase
      .from("memories")
      .select("*")
      .order("id", { ascending: false })
      .then(({ data, error }) => {
        if (!live) return;
        setFailed(!!error);
        setMemories(data || []);
        setLoading(false);
      });
    return () => {
      live = false;
    };
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !message.trim()) return;

    setIsSubmitting(true);

    const newMemory = {
      id: Date.now(),
      name: name.trim(),
      message: message.trim(),
      date: new Date().toISOString().split("T")[0],
      avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=${name.trim()}`,
    };

    const { error } = await supabase.from("memories").insert([newMemory]);

    if (error) {
      alert(t("memory_send_error").replace("{error}", error.message));
    } else {
      setMemories((previous) => [newMemory, ...previous]);
      setName("");
      setMessage("");
      turn(0);
      write(false);
    }
    setIsSubmitting(false);
  };

  const en = language === "en";

  const sheets = useMemo(() => memories.flatMap(paginate), [memories]);
  const end = sheets.length;
  const ending = phase === "ending";
  const closed = phase === "closed",
    opened = phase === "open",
    shutting = phase === "closing";
  const flipping = ending || phase === "next" || phase === "prev";
  const busy = !closed && !opened;
  const isEnd = page === end;
  const forward = ending || phase === "next";
  const left = flipping && !forward ? target : page;
  const right = flipping && forward ? target : page;
  // Warm only the next print, using the same image candidate as <Print>.
  const nextPhoto = page < end ? album[(page + 1) % album.length]?.src : null;
  useEffect(() => {
    if (!nextPhoto || !opened || writing) return;
    const image = new window.Image();
    const { props } = getImageProps({
      src: nextPhoto,
      alt: "",
      width: 520,
      height: 350,
      sizes: "360px",
      unoptimized: !nextPhoto.includes("/storage/v1/object/public/gallery/"),
    });
    image.fetchPriority = "low";
    image.sizes = props.sizes || "";
    if (props.srcSet) image.srcset = props.srcSet;
    image.src = props.src;
  }, [nextPhoto, opened, writing]);

  function finish() {
    if (shutting) {
      turn(0);
      setPhase("closed");
      requestAnimationFrame(() =>
        trigger.current?.focus({ preventScroll: true }),
      );
    } else {
      if (flipping) turn(target);
      setPhase("open");
      requestAnimationFrame(() =>
        reader.current?.focus({ preventScroll: true }),
      );
    }
  }
  // A motion preference change can cancel the CSS animation mid-turn.
  useEffect(() => {
    if (!quiet || !busy) return;
    const frame = requestAnimationFrame(() => {
      turn(shutting ? 0 : flipping ? target : page);
      setPhase(shutting ? "closed" : "open");
    });
    return () => cancelAnimationFrame(frame);
  }, [quiet, busy, shutting, flipping, target, page]);
  function openBook() {
    if (!closed || loading) return;
    setPhase(quiet ? "open" : "opening");
    if (quiet)
      requestAnimationFrame(() =>
        reader.current?.focus({ preventScroll: true }),
      );
  }
  function closeBook() {
    if (!opened || isSubmitting) return;
    write(false);
    if (quiet) {
      turn(0);
      setPhase("closed");
      requestAnimationFrame(() =>
        trigger.current?.focus({ preventScroll: true }),
      );
    } else setPhase("closing");
  }
  function go(to: number, jump = false) {
    if (!opened || writing || to < 0 || to > end || to === page) return;
    if (quiet) {
      turn(to);
      reader.current?.focus({ preventScroll: true });
      return;
    }
    setTarget(to);
    setPhase(jump ? "ending" : to > page ? "next" : "prev");
  }

  function front() {
    return (
      <div className="binding">
        <div className="foil">
          {[0, 1, 2, 3].map((i) => (
            <svg
              key={i}
              aria-hidden
              className={"foil-corner corner-" + i}
              viewBox="0 0 72 72"
              fill="none"
              stroke="currentColor"
            >
              <path d="M6 68V40C6 24 27 28 22 36S6 23 20 15C28 10 44 14 64 6 M68 6H40C24 6 28 27 36 22S23 6 15 20C10 28 14 44 6 64" />
              <path d="M6 6L12 8L8 12Z" fill="currentColor" />
            </svg>
          ))}
          <small>N E X U Z　 /　 R P L</small>
          <strong>
            {en ? "Memory" : "Buku"} <em>{en ? "Book" : "Kenangan"}</em>
          </strong>
          <div className="medallion">
            <Print photo={album[0]} />
          </div>
          <div className="foil-date">2024　—　2027</div>
          <small>BADUNG　 ·　 BALI</small>
        </div>
      </div>
    );
  }
  function picture(n: number) {
    const photo = album[n % album.length];
    return (
      <div className="leaf-art">
        <small>NEXUZ　 /　 {photo.year}</small>
        <figure>
          <Print photo={photo} />
          <figcaption>{photo.title}</figcaption>
        </figure>
        <span>✦</span>
      </div>
    );
  }
  function words(n: number) {
    const m = sheets[n];
    const flourish = (
      <svg className="ink-flourish" viewBox="0 0 180 22" aria-hidden>
        <path
          d="M2 14C64 5 162 2 174 7C182 11 110 12 76 16Q63 18 88 18"
          pathLength={1}
        />
      </svg>
    );
    return (
      <div className="leaf-words" key={n}>
        <small>
          {m ? m.date : en ? "THE LAST PAGE" : "HALAMAN TERAKHIR"}
          <i>✦</i>
          {pad(n + 1)} / {pad(end + 1)}
        </small>
        <div className="pocket-photo">
          <Print photo={album[n % album.length]} />
        </div>
        {m ? (
          <div className="inscription" ref={fitText}>
            <div>
              <blockquote>“{m.message}”</blockquote>
              <h2>
                — {m.name}
                {flourish}
              </h2>
            </div>
          </div>
        ) : (
          <div className="afterword" ref={fitText}>
            <div>
              <h2>{en ? "One more day." : "Sehari lagi."}</h2>
              <p>
                {en
                  ? "If we had one more day in that classroom, I’d want an ordinary Tuesday. Someone borrowing a pen, someone saving a seat, the whole room laughing before the joke was over."
                  : "Kalau bisa mengulang satu hari, aku ingin kembali ke hari Selasa biasa. Ada yang meminjam pulpen, ada yang menitipkan tas, ada yang sudah tertawa padahal ceritanya belum selesai."}
              </p>
              <p>
                {en
                  ? "We made this book for the day we forget what that sounded like. Open it again. We’re all still here."
                  : "Kalau suatu hari kamu mulai lupa betapa ramainya kelas kita, buka lagi buku ini, ya. Di sini kita masih sekelas."}
              </p>
              <em>Nexuz, 2027{flourish}</em>
            </div>
          </div>
        )}
      </div>
    );
  }
  return (
    <section
      className="bindery"
      data-phase={phase}
      data-quiet={quiet}
      style={{ "--read": (right + 1) / (end + 1) } as CSSProperties}
      onKeyDown={(e) => {
        if (writing) {
          if (e.key === "Escape" && !isSubmitting) write(false);
          return;
        }
        if (e.key === "ArrowLeft") go(page - 1);
        if (e.key === "ArrowRight") go(page + 1);
        if (e.key === "Escape") closeBook();
      }}
    >
      <div className="book-glints" aria-hidden>
        {Array.from({ length: 22 }, (_, i) => (
          <i
            key={i}
            style={{
              left: (i % 2 ? 96 : 4) + (i % 2 ? -1 : 1) * ((i * 17) % 23) + "%",
              top: ((i * 37) % 96) + "%",
              animationDelay: -i * 0.91 + "s",
              animationDuration: 7 + (i % 6) + "s",
            }}
          />
        ))}
      </div>
      <div
        className="book-stage"
        onTouchStart={(e) => {
          const finger = e.touches[0];
          touch.current =
            e.touches.length === 1
              ? { x: finger.clientX, y: finger.clientY }
              : null;
        }}
        onTouchEnd={(e) => {
          const start = touch.current;
          touch.current = null;
          if (!start || writing || busy || e.touches.length) return;
          const finger = e.changedTouches[0];
          const dx = finger.clientX - start.x;
          if (
            Math.abs(dx) < 55 ||
            Math.abs(dx) < Math.abs(finger.clientY - start.y) * 1.5
          )
            return;
          if (closed && dx < 0) openBook();
          else go(page + (dx < 0 ? 1 : -1));
        }}
      >
        <div className="volume">
          {!closed && (
            <div className="left-stack" aria-hidden={busy}>
              {picture(left)}
            </div>
          )}
          <div className="right-stack" inert={busy}>
            {closed ? (
              <button
                className="front-trigger"
                disabled={loading}
                ref={trigger}
                onClick={openBook}
                aria-label={en ? "Open book" : "Buka buku"}
              >
                {front()}
              </button>
            ) : (
              <div className="reading" tabIndex={-1} ref={reader}>
                {writing ? (
                  <form onSubmit={handleSubmit}>
                    <h2>{t("memory_write")}</h2>
                    <input
                      autoFocus
                      required
                      aria-label={t("memory_name")}
                      placeholder={t("memory_name_placeholder")}
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                    />
                    <textarea
                      required
                      rows={5}
                      aria-label={t("memory_message")}
                      placeholder={t("memory_message_placeholder")}
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                    />
                    <div>
                      <button
                        type="button"
                        disabled={isSubmitting}
                        onClick={() => write(false)}
                      >
                        {en ? "Cancel" : "Batal"}
                      </button>
                      <button
                        className="ink-button"
                        disabled={
                          isSubmitting || !message.trim() || !name.trim()
                        }
                      >
                        <Send size={16} />
                        {isSubmitting ? t("memory_sending") : t("memory_send")}
                      </button>
                    </div>
                  </form>
                ) : (
                  <>
                    {words(right)}
                    {opened && (
                      <div className="page-tools">
                        <button
                          className="previous-page"
                          disabled={page === 0}
                          aria-label={
                            en ? "Previous page" : "Halaman sebelumnya"
                          }
                          onClick={() => go(page - 1)}
                        >
                          <ArrowLeft />
                        </button>
                        {isEnd ? (
                          <button className="ink-button" onClick={closeBook}>
                            {en ? "Close book" : "Tutup buku"} <X size={17} />
                          </button>
                        ) : (
                          <button
                            className="ink-button"
                            onClick={() => go(page + 1)}
                          >
                            {en ? "Next" : "Lanjut"} <ArrowRight size={17} />
                          </button>
                        )}
                      </div>
                    )}
                  </>
                )}
              </div>
            )}
          </div>
          {ending &&
            [0, 1, 2, 3].map((i) => {
              const n = page + Math.floor(((end - page) * i) / 5);
              return (
                <div
                  className="turn-leaf rush"
                  key={"rush" + i}
                  inert
                  aria-hidden
                  style={{ "--i": i } as CSSProperties}
                >
                  <div className="leaf-front">{words(n)}</div>
                  <div className="leaf-back">
                    {picture(Math.min(end, n + 1))}
                  </div>
                </div>
              );
            })}
          {shutting &&
            [0, 1, 2, 3, 4].map((i) => (
              <div
                className="turn-leaf riffle"
                key={i}
                aria-hidden
                inert
                style={{ "--i": i } as CSSProperties}
              >
                <div className="leaf-front">
                  {words(Math.max(0, page - i - 1))}
                </div>
                <div className="leaf-back">
                  {picture(Math.max(0, page - i))}
                </div>
              </div>
            ))}
          {busy && (
            <div
              key={phase}
              className={
                "turn-leaf " + (flipping ? "paper-turn" : "cover-turn")
              }
              inert
              aria-hidden
              onAnimationEnd={(e) => {
                if (e.target === e.currentTarget) finish();
              }}
            >
              <div className="leaf-front">
                {flipping
                  ? words(
                      ending
                        ? Math.max(page, end - 1)
                        : forward
                          ? page
                          : target,
                    )
                  : front()}
              </div>
              <div className="leaf-back">
                {picture(flipping ? (forward ? target : page) : 0)}
              </div>
            </div>
          )}
        </div>
      </div>
      <div className="book-controls">
        {closed ? (
          <button className="open-button" onClick={openBook} disabled={loading}>
            <BookOpen size={18} />
            {loading ? t("memory_loading") : en ? "Open book" : "Buka buku"}
          </button>
        ) : (
          opened &&
          !writing && (
            <>
              <button onClick={closeBook}>
                <X size={16} />
                {en ? "Cover" : "Sampul"}
              </button>
              <button onClick={() => write(true)}>
                <PenLine size={16} />
                {en ? "Write" : "Tulis pesan"}
              </button>
              {!isEnd && (
                <button onClick={() => go(end, true)}>
                  {en ? "Last page" : "Akhir buku"}
                  <ChevronsRight size={16} />
                </button>
              )}
            </>
          )
        )}
      </div>
      {failed && (
        <p role="alert">
          {en
            ? "Messages could not load. Reload to retry."
            : "Pesan gagal dimuat. Muat ulang untuk mencoba lagi."}
        </p>
      )}
      <span className="sr-only" aria-live="polite">
        {opened && (en ? "Page " : "Halaman ") + (page + 1) + " / " + (end + 1)}
      </span>
    </section>
  );
};
export default MemoryBook;
