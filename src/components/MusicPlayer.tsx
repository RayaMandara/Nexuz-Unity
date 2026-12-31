"use client";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  X,
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
  Shuffle,
  Repeat1,
  ListMusic,
} from "lucide-react";
import { supabase } from "@/lib/supabase";
import { useLanguage } from "@/context/LanguageContext";
import "./player.css";
interface Song {
  id: number;
  title: string;
  artist: string;
  url: string;
  duration: number;
}
const time = (n: number) =>
  Math.floor(n / 60) + ":" + String(Math.floor(n % 60)).padStart(2, "0");
export default function MusicPlayer({
  open,
  close,
  onPlaying,
  suspended,
}: {
  open: boolean;
  suspended: boolean;
  close: () => void;
  onPlaying: (v: boolean) => void;
}) {
  const { language } = useLanguage();
  const en = language === "en";
  const reduced = useReducedMotion();
  const [songs, setSongs] = useState<Song[]>([]);
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [volume, setVolume] = useState(0.3);
  const [muted, setMuted] = useState(false);
  const [position, setPosition] = useState(0);
  const [duration, setDuration] = useState(0);
  const [shuffle, setShuffle] = useState(false);
  const [repeat, setRepeat] = useState(false);
  const [failed, setFailed] = useState(false);
  const [status, setStatus] = useState("idle");
  const [queue, setQueue] = useState(false);
  const audio = useRef<HTMLAudioElement>(null);
  const resumeAfterCredits = useRef(false);
  useEffect(() => {
    const el = audio.current;
    if (!el) return;
    if (suspended) {
      if (!el.paused) resumeAfterCredits.current = true;
      el.pause();
    } else if (resumeAfterCredits.current) {
      resumeAfterCredits.current = false;
      el.play().catch((err) => {
        if (err.name !== "AbortError") setFailed(true);
      });
    }
  }, [suspended]);
  const panel = useRef<HTMLDivElement>(null);
  const song = songs[index];
  function load() {
    supabase
      .from("songs")
      .select("id,title,artist,url,duration")
      .order("id")
      .then(({ data, error }) => {
        setStatus(error ? "error" : "ready");
        setSongs(data || []);
      });
  }
  useEffect(() => {
    if (open && status === "idle") load();
  }, [open, status]);
  useEffect(() => {
    if (!open) return;
    const trigger = document.getElementById("sound-toggle");
    const outside = (e: Event) => {
      if (
        !panel.current?.contains(e.target as Node) &&
        !trigger?.contains(e.target as Node)
      )
        close();
    };
    const escape = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        close();
        trigger?.focus();
      }
    };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", escape);
    };
  }, [open, close]);
  function change(i: number, start: boolean) {
    const el = audio.current;
    if (suspended || !el || !songs[i]) return;
    setFailed(false);
    setIndex(i);
    setPosition(0);
    setDuration(0);
    el.src = songs[i].url;
    el.volume = volume;
    el.muted = muted;
    if (start) play(el);
  }
  function play(el: HTMLAudioElement) {
    setFailed(false);
    el.play().catch((err) => {
      if (err.name !== "AbortError") setFailed(true);
    });
  }
  function toggle() {
    const el = audio.current;
    if (!el || suspended) return;
    if (!el.paused) el.pause();
    else if (!el.src || el.error) change(index, true);
    else play(el);
  }
  function step(d: number, auto = false) {
    const n = songs.length;
    const offset =
      shuffle && n > 1 ? 1 + Math.floor(Math.random() * (n - 1)) : d;
    change((index + offset + n) % n, auto || playing);
  }
  function state(value: boolean) {
    setPlaying(value);
    onPlaying(value);
  }
  const length = duration || Number(song?.duration) || 0;
  return (
    <>
      <audio
        ref={audio}
        preload="none"
        loop={repeat}
        onPlaying={() => state(true)}
        onPause={() => state(false)}
        onEnded={() => step(1, true)}
        onError={() => {
          setFailed(true);
          state(false);
        }}
        onLoadedMetadata={(e) =>
          setDuration(
            Number.isFinite(e.currentTarget.duration)
              ? e.currentTarget.duration
              : 0,
          )
        }
        onTimeUpdate={(e) => setPosition(e.currentTarget.currentTime)}
      />
      <AnimatePresence>
        {open && (
          <motion.div
            ref={panel}
            id="sound-panel"
            role="region"
            aria-label="Nexuz Music"
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: reduced ? 0 : 0.2 }}
          >
            <div className="sound-head">
              <b>Nexuz Music</b>
              <button
                aria-label={en ? "Close" : "Tutup"}
                onClick={() => {
                  close();
                  document.getElementById("sound-toggle")?.focus();
                }}
              >
                <X />
              </button>
            </div>
            {status === "error" ? (
              <button
                onClick={() => {
                  setStatus("loading");
                  load();
                }}
              >
                {en ? "Reload playlist" : "Muat ulang daftar lagu"}
              </button>
            ) : status !== "ready" ? (
              <p>{en ? "Loading…" : "Memuat…"}</p>
            ) : !song ? (
              <p>{en ? "No tracks yet" : "Belum ada lagu di koleksi kelas."}</p>
            ) : (
              <>
                <div className="track" data-playing={playing}>
                  <span className="turntable" aria-hidden>
                    <span className={"vinyl" + (playing ? " turning" : "")} />
                    <svg viewBox="0 0 96 96" fill="none">
                      <path
                        d="M87 10L87 58L76 69"
                        stroke="currentColor"
                        strokeWidth="2.2"
                      />
                      <circle cx="87" cy="10" r="5" fill="#d4e6ff" />
                      <circle cx="87" cy="10" r="2" fill="#142547" />
                      <path d="M79 66L73 72" stroke="#ffe6ad" strokeWidth="5" />
                    </svg>
                  </span>
                  <div key={song.id} aria-live="polite">
                    <strong>{song.title}</strong>
                    <span>{song.artist}</span>
                    <span aria-hidden className="track-meter">
                      {Array.from({ length: 24 }, (_, i) => (
                        <i
                          key={i}
                          style={{
                            height: 4 + ((i * 13) % 11) + "px",
                            animationDelay: -i * 0.34 + "s",
                            animationDuration: 0.5 + (i % 5) * 0.12 + "s",
                          }}
                        />
                      ))}
                    </span>
                  </div>
                </div>
                {failed && (
                  <small role="alert">
                    {en
                      ? "Unable to play this track."
                      : "Lagu ini gagal diputar. Coba lagu lain."}
                  </small>
                )}
                <input
                  aria-label={en ? "Seek" : "Posisi lagu"}
                  type="range"
                  min="0"
                  max={length || 1}
                  value={Math.min(position, length)}
                  step=".1"
                  disabled={!duration}
                  onChange={(e) => {
                    if (audio.current)
                      audio.current.currentTime = +e.target.value;
                    setPosition(+e.target.value);
                  }}
                />
                <div className="times">
                  <span>{time(position)}</span>
                  <span>{length ? time(length) : "--:--"}</span>
                </div>
                <div className="transport">
                  <button
                    aria-label={en ? "Shuffle" : "Acak lagu"}
                    aria-pressed={shuffle}
                    onClick={() => setShuffle(!shuffle)}
                  >
                    <Shuffle />
                  </button>
                  <button
                    aria-label={en ? "Previous track" : "Lagu sebelumnya"}
                    onClick={() => step(-1)}
                  >
                    <SkipBack />
                  </button>
                  <button
                    className="listen"
                    aria-label={
                      playing ? (en ? "Pause" : "Jeda") : en ? "Play" : "Putar"
                    }
                    onClick={toggle}
                  >
                    {playing ? <Pause /> : <Play />}
                  </button>
                  <button
                    aria-label={en ? "Next track" : "Lagu berikutnya"}
                    onClick={() => step(1)}
                  >
                    <SkipForward />
                  </button>
                  <button
                    aria-label={en ? "Repeat" : "Ulangi lagu"}
                    aria-pressed={repeat}
                    onClick={() => setRepeat(!repeat)}
                  >
                    <Repeat1 />
                  </button>
                </div>
                <div className="levels">
                  <button
                    aria-label={en ? "Mute" : "Bisukan"}
                    aria-pressed={muted}
                    onClick={() => {
                      setMuted(!muted);
                      if (audio.current) audio.current.muted = !muted;
                    }}
                  >
                    {muted || !volume ? <VolumeX /> : <Volume2 />}
                  </button>
                  <input
                    type="range"
                    aria-label="Volume"
                    min="0"
                    max="1"
                    step=".01"
                    value={muted ? 0 : volume}
                    onChange={(e) => {
                      setMuted(false);
                      setVolume(+e.target.value);
                      if (audio.current) {
                        audio.current.volume = +e.target.value;
                        audio.current.muted = false;
                      }
                    }}
                  />
                  <button
                    aria-label={en ? "Playlist" : "Daftar lagu"}
                    aria-expanded={queue}
                    onClick={() => setQueue(!queue)}
                  >
                    <ListMusic />
                    {index + 1}/{songs.length}
                  </button>
                </div>
                {queue && (
                  <div className="queue">
                    {songs.map((s, i) => (
                      <button
                        key={s.id}
                        aria-current={index === i}
                        onClick={() => {
                          if (i !== index) change(i, playing);
                          setQueue(false);
                        }}
                      >
                        {i + 1}. {s.title}
                      </button>
                    ))}
                  </div>
                )}
              </>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
