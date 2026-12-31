"use client";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import Image from "next/image";
import {
  ArrowRight,
  Check,
  X,
  Flame,
  Star,
  Trophy,
  Volume2,
  VolumeX,
  RotateCcw,
  Play,
} from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";
import "./arcade.css";
type Person = { src: string; title: string };
function mix<T>(items: T[]) {
  const list = [...items];
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}

type Cue = "start" | "hit" | "miss" | "victory" | "finish";
function useGameAudio() {
  const context = useRef<AudioContext | null>(null);
  const [sound, setSound] = useState(true);
  useEffect(
    () => () => {
      void context.current?.close();
      context.current = null;
    },
    [],
  );
  function cue(type: Cue, enabled = sound) {
    if (!enabled || !window.AudioContext) return;
    try {
      const ctx = (context.current ??= new AudioContext());
      if (ctx.state === "suspended") void ctx.resume().catch(() => {});
      // Short pitch sweeps give each action a distinct sound without an audio download.
      function pop(
        from: number,
        to: number,
        length: number,
        delay = 0,
        volume = 0.09,
      ) {
        const t = ctx.currentTime + delay;
        const tone = ctx.createOscillator(),
          gain = ctx.createGain();
        tone.type = type === "miss" ? "triangle" : "sine";
        tone.frequency.setValueAtTime(from, t);
        tone.frequency.exponentialRampToValueAtTime(to, t + length * 0.68);
        gain.gain.setValueAtTime(0, t);
        gain.gain.linearRampToValueAtTime(volume, t + 0.008);
        gain.gain.exponentialRampToValueAtTime(0.0001, t + length);
        tone.connect(gain).connect(ctx.destination);
        tone.start(t);
        tone.stop(t + length + 0.02);
      }
      if (type === "miss") pop(290, 92, 0.32);
      else if (type === "hit") {
        pop(460, 1030, 0.18);
        pop(810, 1540, 0.24, 0.085);
      } else if (type === "victory") {
        pop(190, 950, 0.46);
        pop(95, 40, 0.45, 0.2, 0.15);
        for (let i = 0; i < 15; i++)
          pop(
            780 + Math.random() * 1400,
            350,
            0.11,
            0.24 + Math.random() * 0.85,
            0.035,
          );
      } else pop(260, type === "start" ? 710 : 490, 0.26);
    } catch {
      /* Play remains available when audio is unavailable. */
    }
  }
  return {
    sound,
    cue,
    toggle: () => {
      if (sound) {
        void context.current?.close().catch(() => {});
        context.current = null;
      } else cue("start", true);
      setSound(!sound);
    },
  };
}
function Burst({ big = false }: { big?: boolean }) {
  return (
    <div className="quiz-burst" aria-hidden>
      {Array.from({ length: big ? 96 : 34 }, (_, i) => {
        const side = i % 2 ? 1 : -1;
        return (
          <i
            key={i}
            style={
              {
                "--dx":
                  side * (big ? -(6 + ((i * 53) % 58)) : 10 + ((i * 37) % 39)) +
                  "vw",
                "--dy": -(16 + ((i * 23) % (big ? 75 : 34))) + "vh",
                "--turn": ((i * 137) % 720) + "deg",
                left: big ? (side === 1 ? "98%" : "2%") : "50%",
                background: [
                  "var(--gold)",
                  "var(--ice)",
                  "var(--paper)",
                  "var(--blue)",
                  "var(--paper)",
                ][i % 5],
                animationDelay: (i % 11) * (big ? 0.04 : 0.012) + "s",
              } as CSSProperties
            }
          />
        );
      })}
    </div>
  );
}

function VictoryFlare() {
  return (
    <div aria-hidden className="victory-flares">
      {[0, 1, 2, 3].map((i) => (
        <svg key={i} viewBox="-50 -50 100 100">
          {Array.from({ length: 18 }, (_, j) => (
            <path
              key={j}
              d={j % 2 ? "M0 -6V-37" : "M0 -4V-49"}
              transform={`rotate(${20 * j})`}
              pathLength={1}
            />
          ))}
        </svg>
      ))}
    </div>
  );
}

export default function Arcade({
  people,
  quiet,
  blocked,
}: {
  people: Person[];
  quiet: boolean;
  blocked: boolean;
}) {
  const en = useLanguage().language === "en";
  const { cue, sound, toggle } = useGameAudio();
  const [rounds, setRounds] = useState<{ person: Person; choices: Person[] }[]>(
    [],
  );
  const [answers, setAnswers] = useState<Person[]>([]);
  const [n, step] = useState(0);
  const players = people.filter((p) => p.src && p.title);
  const count = Math.min(10, rounds.length || players.length);
  const target = Math.ceil(count * 0.8);
  const current = rounds[n],
    answer = answers[n];
  const [photo, develop] = useState<"loading" | "ready" | "error">("loading");
  const loading = photo === "loading";
  const upcoming = rounds[n + 1]?.person.src;
  useEffect(() => {
    if (!upcoming || loading || blocked) return;
    const image = new window.Image();
    image.fetchPriority = "low";
    image.src = upcoming;
    void image.decode().catch(() => {
      /* The next round will retry the image. */
    });
  }, [upcoming, loading, blocked]);
  useEffect(() => {
    if (current && !loading && !answer && !blocked) {
      first.current?.focus({ preventScroll: true });
    }
  }, [current, loading, answer, blocked]);
  const hits = answers.map((a, i) => a === rounds[i].person);
  const score = hits.filter(Boolean).length;
  const combo = hits.length - 1 - hits.lastIndexOf(false);
  const best = hits.reduce(
    ([max, run], yes) => [Math.max(max, yes ? run + 1 : 0), yes ? run + 1 : 0],
    [0, 0],
  )[0];
  const win = !!answer && answer === current?.person;
  const finished = !current && rounds.length > 0;
  const victory = finished && score >= target;
  const perfect = victory && score === count;
  const next = useRef<HTMLButtonElement>(null);
  const first = useRef<HTMLButtonElement>(null);
  function start() {
    cue("start");
    setRounds(
      mix(players)
        .slice(0, 10)
        .map((person) => ({
          person,
          choices: mix([
            person,
            ...mix(players.filter((x) => x.title !== person.title)).slice(0, 3),
          ]),
        })),
    );
    step(0);
    setAnswers([]);
    develop("loading");
  }
  function pick(person: Person) {
    if (answer || !current || blocked || loading) return;
    cue(person === current.person ? "hit" : "miss");
    setAnswers([...answers, person]);
    requestAnimationFrame(() => next.current?.focus({ preventScroll: true }));
  }
  function advance() {
    if (!answer || blocked) return;
    if (n === count - 1) cue(score >= target ? "victory" : "finish");
    develop("loading");
    step(n + 1);
    if (n === count - 1)
      requestAnimationFrame(() =>
        first.current?.focus({ preventScroll: true }),
      );
  }
  const result = perfect
    ? en
      ? "Perfect!"
      : "Sempurna!"
    : victory
      ? en
        ? "You won!"
        : "Kamu menang!"
      : en
        ? "Good try!"
        : "Coba lagi, ya!";
  return (
    <section
      className="quiz-show"
      data-state={
        victory
          ? "won"
          : !current
            ? "intro"
            : answer
              ? win
                ? "hit"
                : "miss"
              : "play"
      }
      data-perfect={perfect}
      data-still={quiet || blocked}
    >
      <div className="quiz-rays" aria-hidden />
      <div className="quiz-sprinkles" aria-hidden>
        {Array.from({ length: 46 }, (_, i) => (
          <i
            key={i}
            style={{
              left: ((i * 29) % 99) + "%",
              top: ((i * 67) % 98) + "%",
              animationDelay: -(i % 9) * 0.41 + "s",
            }}
          />
        ))}
      </div>
      <button
        className="quiz-audio"
        aria-pressed={sound}
        aria-label={en ? "Sound effects" : "Efek suara"}
        onClick={toggle}
      >
        {sound ? <Volume2 /> : <VolumeX />}
        {en ? "SFX" : "Efek suara"}
      </button>
      {!quiet && (win || victory) && <Burst key={n} big={victory} />}
      {!quiet && victory && <VictoryFlare />}
      {!current ? (
        <div className="quiz-intro" key={finished ? "done" : "welcome"}>
          <div className="quiz-fan" aria-hidden>
            {(finished ? rounds.map((r) => r.person) : players)
              .slice(0, 5)
              .map((p, i, arr) => {
                const pos = i - (arr.length - 1) / 2;
                return (
                  <div
                    key={i}
                    style={
                      {
                        "--pos": pos,
                        "--dip": pos * pos,
                        "--delay": i * 0.065 + "s",
                        zIndex: 5 - Math.abs(Math.round(pos)),
                      } as CSSProperties
                    }
                  >
                    <Image
                      width={180}
                      height={200}
                      unoptimized
                      src={p.src}
                      alt=""
                    />
                  </div>
                );
              })}
            {victory && <Trophy className="quiz-trophy" />}
          </div>
          {finished ? (
            <div aria-live="polite" className="quiz-final">
              <h1>{result}</h1>
              <strong>
                {score}
                <span> / {count}</span>
              </strong>
              <p>
                {perfect
                  ? en
                    ? "Every face, every name."
                    : "Semua benar! Kamu masih ingat setiap nama."
                  : victory
                    ? en
                      ? "You know your class!"
                      : "Kamu masih mengenali teman-teman sekelasmu!"
                    : (en ? "Win with " : "Target menang ") +
                      target +
                      "/" +
                      count}
                　·　{en ? "Best streak" : "Kombo terbaik"} ×{best}
              </p>
            </div>
          ) : (
            <>
              <h1>
                {en ? "Guess" : "Tebak"} <em>{en ? "Who!" : "Teman!"}</em>
              </h1>
              <p>
                {en
                  ? "Guess the name as the photo comes into focus."
                  : "Bisa tebak siapa ini sebelum fotonya terlihat jelas?"}
              </p>
              {players.length >= 2 && (
                <div className="quiz-goal">
                  <Star size={16} fill="currentColor" />
                  {count} {en ? "rounds" : "ronde"}　·　
                  {en ? "Win with" : "Menang dengan"} {target}
                  {en ? "" : " jawaban benar"}
                </div>
              )}
            </>
          )}
          {players.length < 2 ? (
            <p>
              {en
                ? "Not enough photos"
                : "Perlu setidaknya dua foto untuk bermain."}
            </p>
          ) : (
            <button className="quiz-cta" onClick={start} ref={first}>
              {finished ? <RotateCcw /> : <Play fill="currentColor" />}
              {finished
                ? en
                  ? "Play again"
                  : "Main lagi"
                : en
                  ? "Play"
                  : "Mulai main"}
            </button>
          )}
        </div>
      ) : (
        <div className="quiz-round">
          <div className="quiz-meta">
            <span>
              {en ? "Round" : "Ronde"} {n + 1} / {count}
            </span>
            <span>
              <Star fill="currentColor" /> {score}
            </span>
            <span>
              <Flame fill="currentColor" /> ×{combo}
            </span>
          </div>
          <div className="quiz-track" aria-hidden>
            {rounds.map((_, i) => (
              <i
                key={i}
                data-mark={
                  hits[i] === undefined
                    ? i === n
                      ? "now"
                      : ""
                    : hits[i]
                      ? "yes"
                      : "no"
                }
              />
            ))}
          </div>
          <div className="quiz-print" key={n} data-photo={photo}>
            <div>
              {photo === "error" ? (
                <strong>
                  {current.person.title
                    .split(/\s+/)
                    .map((name) => name[0])
                    .join("")
                    .slice(0, 4)}
                </strong>
              ) : (
                <Image
                  unoptimized
                  loading="eager"
                  width={450}
                  height={450}
                  src={current.person.src}
                  alt=""
                  onLoad={() => develop("ready")}
                  onError={() => develop("error")}
                  className={answer || loading ? "" : "quiz-hidden"}
                />
              )}
              {!answer && <i className="quiz-finder" aria-hidden />}
            </div>
            {answer && <span>{win ? <Check /> : <X />}</span>}
          </div>
          <h2 aria-live="polite" key={n + "-" + !!answer}>
            {loading
              ? en
                ? "Loading photo…"
                : "Memuat foto…"
              : !answer && photo === "error"
                ? en
                  ? "Guess the initials"
                  : "Tebak dari inisialnya"
                : answer
                  ? win
                    ? combo >= 3
                      ? (en ? "On fire!" : "Mantap!") + " ×" + combo
                      : en
                        ? "Correct! +1"
                        : "Betul! +1"
                    : (en ? "Oops! It’s " : "Ups, itu ") + current.person.title
                  : en
                    ? "Who is this?"
                    : "Siapa ini?"}
          </h2>
          <div className="quiz-picks">
            {current.choices.map((p, i) => (
              <button
                key={i}
                ref={i === 0 ? first : undefined}
                disabled={!!answer || loading}
                data-mark={
                  answer
                    ? p === current.person
                      ? "yes"
                      : p === answer
                        ? "no"
                        : ""
                    : undefined
                }
                onClick={() => pick(p)}
              >
                <b>
                  {answer && p === current.person ? (
                    <Check />
                  ) : p === answer ? (
                    <X />
                  ) : (
                    "ABCD"[i]
                  )}
                </b>
                {p.title}
              </button>
            ))}
          </div>
          <div className="quiz-next">
            {answer && (
              <button ref={next} className="quiz-cta" onClick={advance}>
                {n === count - 1
                  ? en
                    ? "Results"
                    : "Lihat hasil"
                  : en
                    ? "Next"
                    : "Lanjut"}
                <ArrowRight />
              </button>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
