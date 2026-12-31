"use client";
import { useEffect, useRef, useState } from "react";
import { motion, useScroll, useTransform } from "framer-motion";
import { ArrowDown, ArrowUp, Maximize2 } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { useLanguage } from "@/context/LanguageContext";
import { Print, pad, type Photo } from "./Orbit";
import "./story.css";
import { storyYears } from "@/lib/storyYears";

type Entry = {
  id: number;
  year: string;
  date: string;
  title: string;
  description: string;
};
type Props = {
  album: Photo[];
  pending: boolean;
  quiet: boolean;
  open: (photo: Photo, origin: DOMRect) => void;
};

const memories: Record<string, [string, string]> = {
  "2024": [
    "Saat MPLS, kita masih saling menanyakan nama. Sebulan kemudian, kita sudah saling memanggil dari seberang lapangan.",
    "At orientation we were still learning names. By August we were shouting them across the schoolyard.",
  ],
  "2025": [
    "Aku mulai lupa tempat mana yang kita kunjungi lebih dulu saat study tour. Tapi aku masih ingat siapa yang duduk di sebelahku.",
    "I’ve forgotten the order of the stops on our study tour. I still remember who sat next to me.",
  ],
  "2026": [
    "Dulu kita selalu mencari tempat yang bagus untuk berfoto. Sekarang, foto yang paling sering kulihat justru foto kita di kelas.",
    "We used to look for beautiful places to take pictures. Now the place I most want to remember is our classroom.",
  ],
  "2027": [
    "Nanti, untuk bertemu saja kita harus mencari waktu yang cocok. Dulu, kita tinggal berangkat sekolah.",
    "Someday we’ll have to find a date that works for everyone. We used to just show up for school.",
  ],
};

// Two paths meet at the last chapter. The points are static and drawn only
// once, with one glint at the meeting point.
function ReunionArc({ quiet }: { quiet: boolean }) {
  const orbit = "M8 61C118 89 165 24 280 38";
  return (
    <svg className="story-reunion" viewBox="0 0 560 84" fill="none" aria-hidden>
      <defs>
        <radialGradient id="story-dawn">
          <stop stopColor="#fff" />
          <stop offset=".13" stopColor="#ffedcc" />
          <stop offset=".3" stopColor="#ffd788" stopOpacity=".54" />
          <stop offset="1" stopColor="#ffb977" stopOpacity="0" />
        </radialGradient>
      </defs>
      {[false, true].map((right) => (
        <g
          key={Number(right)}
          transform={right ? "translate(560 76) rotate(180)" : undefined}
        >
          <motion.path
            d={orbit}
            stroke="#b8d6ff"
            strokeOpacity=".62"
            initial={quiet ? false : { pathLength: 0 }}
            whileInView={{ pathLength: 1 }}
            viewport={{ once: true }}
            transition={{ duration: quiet ? 0 : 1.75, ease: "easeInOut" }}
          />
          <path
            d={orbit}
            pathLength="24"
            stroke="#e5f2ff"
            strokeWidth="3"
            strokeLinecap="round"
            strokeDasharray="0 2"
            strokeDashoffset="1"
          />
        </g>
      ))}
      <motion.g
        initial={quiet ? false : { opacity: 0 }}
        whileInView={{ opacity: 1 }}
        viewport={{ once: true }}
        transition={quiet ? { duration: 0 } : { delay: 1.3, duration: 0.65 }}
      >
        <circle cx="280" cy="38" r="19" fill="url(#story-dawn)" />
        <ellipse cx="280" cy="38" rx="56" ry="3" fill="url(#story-dawn)" />
      </motion.g>
    </svg>
  );
}

export default function Timeline({ album, pending, quiet, open }: Props) {
  const { t, language } = useLanguage();
  const en = language === "en";
  const [events, setEvents] = useState<Entry[]>([]);
  const [failed, setFailed] = useState(false);
  const story = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll();
  const zoom = useTransform(scrollYProgress, [0, 0.18], [1, 1.035]);
  useEffect(() => {
    let active = true;
    async function load() {
      const { data, error } = await supabase
        .from("timeline")
        .select("*")
        .order("id");
      if (!active) return;
      setFailed(!!error);
      if (data) setEvents(data);
    }
    void load();
    const subscription = supabase
      .channel("timeline-channel")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "timeline" },
        load,
      )
      .subscribe();
    return () => {
      active = false;
      void subscription.unsubscribe();
    };
  }, []);
  const photos = album.slice(1);
  const intro =
    photos.find((p) => p.title.toLowerCase() === "the beginning") ??
    photos[0] ??
    album[0];
  const years = storyYears;
  const translated = t("timeline_data");
  const reveal = quiet
    ? {}
    : {
        initial: { opacity: 0, y: 30 },
        whileInView: { opacity: 1, y: 0 },
        viewport: { once: true, amount: 0.1 },
        transition: { duration: 0.65 },
      };
  function jump(target: HTMLElement | null) {
    target?.scrollIntoView({
      behavior: quiet ? "instant" : "smooth",
      block: "start",
    });
  }
  return (
    <article className="school-story" ref={story}>
      <motion.div
        className="story-progress"
        aria-hidden
        style={{ scaleX: scrollYProgress }}
      />
      <header className="story-overture">
        <button
          className="story-panorama"
          disabled={pending}
          aria-label={(en ? "View photo: " : "Buka foto ") + intro.title}
          onClick={(e) => open(intro, e.currentTarget.getBoundingClientRect())}
        >
          <div className="story-halo" aria-hidden>
            <Print photo={intro} />
          </div>
          <motion.div style={{ scale: quiet ? 1 : zoom }}>
            <Print photo={intro} sizes="100vw" />
          </motion.div>
          <span>
            <Maximize2 size={16} />
            {intro.title}
          </span>
        </button>
        <div className="story-intro">
          <small>
            NEXUZ UNITY <i /> 2024 — 2027
          </small>
          <h1>
            {en ? "Our" : "Cerita"}{" "}
            <em>
              {en ? "story." : "kita."}
              <svg className="story-ink" aria-hidden viewBox="0 0 220 26">
                <path
                  pathLength="1"
                  d="M3 19 Q85 1 212 6 Q129 10 96 20 Q129 14 179 14"
                />
              </svg>
            </em>
          </h1>
          <p>
            {en
              ? "We walked into that room as strangers. Somewhere along the way, we started saving each other seats."
              : "Entah sejak kapan, satu bangku kosong saja sudah cukup untuk membuat kelas terasa berbeda."}
          </p>
        </div>
        <button
          className="story-scroll"
          onClick={() =>
            jump(story.current?.querySelector(".story-year,.story-end") ?? null)
          }
        >
          {en ? "Start here" : "Mulai dari awal"} <ArrowDown size={18} />
        </button>
      </header>
      {failed && (
        <p role="alert">
          {en
            ? "The timeline could not load."
            : "Catatan perjalanan belum bisa dimuat."}
        </p>
      )}
      {years.map((year, index) => {
        const entries = events.filter((e) => String(e.year) === year);
        const frames = photos.filter(
          (p) => String(p.year) === year && p !== intro,
        );
        return (
          <div
            className="story-year"
            key={year}
            data-empty={!entries.length && !frames.length}
          >
            <div className="story-year-label">
              <small>
                {en ? "Chapter" : "Bab"} {pad(index + 1)} <i /> RPL
              </small>
              <motion.h2
                initial={quiet ? false : { opacity: 0, x: -14 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true }}
                transition={{
                  duration: quiet ? 0 : 0.72,
                  ease: [0.2, 0.77, 0.22, 1],
                }}
              >
                <i className="year-orbit" aria-hidden />
                {year.slice(0, 2)}
                <em>{year.slice(2)}</em>
              </motion.h2>
              {memories[year] && <p>{memories[year][en ? 1 : 0]}</p>}
            </div>
            <div className="story-archive">
              {entries.map((entry) => {
                const copy =
                  language !== "id" &&
                  typeof translated === "object" &&
                  translated?.[entry.title];
                return (
                  <motion.div
                    className="story-entry"
                    key={entry.id}
                    {...reveal}
                  >
                    <time>{(copy && copy.date) || entry.date}</time>
                    <h3>{(copy && copy.title) || entry.title}</h3>
                    <p>{(copy && copy.description) || entry.description}</p>
                  </motion.div>
                );
              })}
              <div className="story-frames">
                {frames.map((photo, i) => (
                  <motion.button
                    key={photo.id}
                    {...reveal}
                    onClick={(e) =>
                      open(photo, e.currentTarget.getBoundingClientRect())
                    }
                  >
                    <div>
                      <Print
                        photo={photo}
                        lazy
                        sizes="(max-width:740px) 92vw, 54vw"
                      />
                      <Maximize2 size={19} />
                    </div>
                    <span>
                      <small>{pad(i + 1)}</small>
                      {photo.title}
                    </span>
                    {photo.description && <p>{photo.description}</p>}
                  </motion.button>
                ))}
              </div>
            </div>
          </div>
        );
      })}
      <footer className="story-end">
        <ReunionArc quiet={quiet} />
        <small>
          NEXUZ UNITY <i /> 2027
        </small>
        <motion.h2 {...reveal}>
          {en ? "When we meet" : "Kalau nanti"}{" "}
          <em>{en ? "again." : "bertemu lagi."}</em>
        </motion.h2>
        <p>
          {en
            ? "Call me by the name you used in class. Just for a moment, I want to feel like I’m sitting next to you again."
            : "Panggil aku dengan nama yang dulu kalian teriakkan dari ujung kelas. Aku ingin menoleh dan melihat kalian tertawa lagi."}
        </p>
        <button
          onClick={() =>
            window.scrollTo({ top: 0, behavior: quiet ? "instant" : "smooth" })
          }
        >
          <ArrowUp size={16} />
          {en ? "Back to the beginning" : "Kembali ke awal"}
        </button>
      </footer>
    </article>
  );
}
