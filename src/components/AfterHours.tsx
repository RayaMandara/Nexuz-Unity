"use client";
/* eslint-disable @next/next/no-img-element */
import { useEffect, useRef, type ReactNode } from "react";
import { ArrowDownRight, ArrowUpRight, Play, Pause } from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";
import "../app/night.css";
type Frame = { id: number; src: string; year: string; title: string };
export default function AfterHours({
  all,
  slide,
  auto,
  choose,
  open,
  play,
  controls,
}: {
  all: Frame[];
  slide: number;
  auto: boolean;
  choose: (i: number) => void;
  open: () => void;
  play: () => void;
  controls: ReactNode;
}) {
  const { language } = useLanguage();
  const strip = useRef<HTMLDivElement>(null);
  const touch = useRef<number | null>(null);
  const current = all[slide];
  useEffect(() => {
    const el = strip.current;
    const chosen = el?.querySelector<HTMLElement>("[aria-current=true]");
    if (el && chosen)
      el.scrollTo({
        left: chosen.offsetLeft - (el.clientWidth - chosen.clientWidth) / 2,
        behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
          ? "instant"
          : "smooth",
      });
  }, [slide, all.length]);
  return (
    <div className="nightfall">
      <svg
        className="exposure"
        aria-hidden
        viewBox="0 0 1440 860"
        preserveAspectRatio="none"
      >
        <defs>
          <linearGradient id="cobalt">
            <stop stopColor="#1133ff" />
            <stop offset=".25" stopColor="#326aff" />
            <stop offset=".47" stopColor="#c5eaff" />
            <stop offset=".7" stopColor="#324eff" />
            <stop offset="1" stopColor="#080836" />
          </linearGradient>
          <filter id="bloom" x="-50%" y="-100%" width="200%" height="300%">
            <feGaussianBlur stdDeviation="24" />
          </filter>
        </defs>
        <g fill="none" stroke="url(#cobalt)">
          <path
            filter="url(#bloom)"
            strokeWidth="64"
            opacity=".65"
            d="M-100 672C700 745 845 44 1590 3"
          />
          {Array.from({ length: 54 }, (_, i) => (
            <path
              key={i}
              opacity={(0.09 + 0.3 * Math.sin((i / 54) * Math.PI)).toFixed(4)}
              strokeWidth={i % 11 === 0 ? 2 : 0.78}
              d={`M-100 ${570 + i * 4}C${600 + i * 6} ${950 - i * 7} 845 ${-90 + i * 6} 1590 ${-75 + i * 3}`}
            />
          ))}
        </g>
      </svg>
      <div className="overture">
        <div className="signature">
          <p>
            RPL <i /> BADUNG, BALI <i /> 2024–2027
          </p>
          <h1>NEXUZ</h1>
          <em>We were here.</em>
          <a href="#timeline">
            {language === "en"
              ? "Start exploring"
              : language === "ban"
                ? "Wiwit carita"
                : "Mulai perjalanan"}
            <ArrowDownRight size={19} />
          </a>
        </div>
        <div
          className="negatives"
          onTouchStart={(e) => {
            touch.current = e.touches[0].clientX;
          }}
          onTouchEnd={(e) => {
            if (touch.current !== null) {
              const dx = touch.current - e.changedTouches[0].clientX;
              if (Math.abs(dx) > 65)
                choose((slide + Math.sign(dx) + all.length) % all.length);
            }
            touch.current = null;
          }}
        >
          {all.length > 2 &&
            [2, 1].map((i) => (
              <img
                key={i}
                className={"behind layer" + i}
                src={all[(slide + i) % all.length].src}
                width="800"
                height="600"
                alt=""
              />
            ))}
          <button className="negative" onClick={open}>
            <span className="film-edge">
              <span>NXZ &nbsp; / &nbsp; {current.year}</span>
              <span>FRAME {String(slide + 1).padStart(2, "0")}</span>
            </span>
            <img
              key={current.id}
              src={current.src}
              alt={current.title}
              fetchPriority="high"
              width="900"
              height="630"
            />
            <span className="film-title">
              {current.title}
              <ArrowUpRight size={21} />
            </span>
          </button>
        </div>
      </div>
      <div className="reel">
        <div className="reel-heading">
          <div className="years">
            {[...new Set(all.map((p) => p.year))].map((y) => (
              <button
                aria-pressed={current.year === y}
                key={y}
                onClick={() => choose(all.findIndex((p) => p.year === y))}
              >
                {y==="2024–2027"?(language==="id"?"Sampul":"Cover"):y}
              </button>
            ))}
          </div>
          {all.length > 1 && (
            <button
              className="show"
              aria-label="Slideshow"
              aria-pressed={auto}
              onClick={play}
            >
              {auto ? <Pause size={15} /> : <Play size={15} />}{" "}
              {auto ? "Pause" : "Slideshow"}
            </button>
          )}
        </div>
        <div className="roll">
          <div ref={strip} className="frames">
            {all.map((p, i) => (
              <button
                aria-current={slide === i}
                key={p.id}
                onClick={() => choose(i)}
              >
                <img loading="lazy" fetchPriority="low" width="160" height="100" src={p.src} alt={p.title} />
              </button>
            ))}
          </div>
          {controls}
        </div>
      </div>
    </div>
  );
}
