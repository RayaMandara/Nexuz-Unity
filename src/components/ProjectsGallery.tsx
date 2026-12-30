"use client";

import { useState, useEffect } from "react";
import Image from "next/image";
import { supabase } from "@/lib/supabase";
import { ArrowUpRight, Check, Clock } from "lucide-react";

import { useLanguage } from "../context/LanguageContext";

interface Project {
  id: number;
  name: string;
  image_url: string;
  tech_stack: string;
  description: string;
  project_link: string;
  year: string;
  status: string;
}

export default function ProjectsGallery() {
  const { language, t } = useLanguage();
  const en = language === "en";
  const [projects, setProjects] = useState<Project[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [filter, setFilter] = useState("all");
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let live = true;
    supabase
      .from("projects")
      .select("*")
      .order("id", { ascending: false })
      .then(({ data, error }) => {
        if (!live) return;
        setFailed(!!error);
        setProjects(data ?? []);
      });
    return () => {
      live = false;
    };
  }, [attempt]);
  const filters = [
    ["all", t("projects_filter_all")],
    ["Selesai", t("projects_filter_done")],
    [
      "Dalam Pengembangan",
      language === "id" ? "Dikerjakan" : t("projects_filter_wip"),
    ],
  ];
  const visible = projects?.filter(
    (p) => filter === "all" || p.status === filter,
  );
  return (
    <div className="workshop">
      <header>
        <div>
          <small className="edition">
            Nexuz Unity <i /> RPL
          </small>
          <h1>
            {en ? "Our " : "Karya "}
            <em>{en ? "work." : "kita."}</em>
          </h1>
          <p>
            {en
              ? "Remember the first time we got it to run?"
              : "Yang paling seru itu waktu satu orang bilang, “Eh, bisa!” Terus semuanya ikut merapat ke layarnya."}
          </p>
        </div>
        <svg
          className="work-wiring"
          viewBox="0 0 300 120"
          aria-hidden
          fill="none"
          stroke="currentColor"
        >
          <path d="M2 84H50L74 60H91 M29 46H57L78 25H126M290 23H260L223 60H210M182 94H230L250 74H291" />
          <path
            className="work-current"
            pathLength="1"
            d="M2 84H50L74 60H91 M29 46H57L78 25H126M290 23H260L223 60H210M182 94H230L250 74H291"
          />
          <path
            className="work-tag"
            d="M127 39L101 60L127 81M162 22L139 98M175 39L201 60L175 81"
            strokeWidth="3"
          />
          <circle cx="126" cy="25" r="3" />
          <circle cx="182" cy="94" r="3" />
        </svg>
        <div className="work-tabs">
          {filters.map(([id, title]) => (
            <button
              key={id}
              aria-pressed={filter === id}
              onClick={() => setFilter(id)}
            >
              {title}
            </button>
          ))}
        </div>
      </header>
      {!visible ? (
        <div
          className="works"
          aria-busy="true"
          aria-label={en ? "Loading" : "Memuat karya"}
        >
          {[1, 2, 3].map((n) => (
            <div key={n} className="work-frame" />
          ))}
        </div>
      ) : !visible.length ? (
        <div className="work-empty" role="status">
          {failed ? (
            <button
              onClick={() => {
                setProjects(null);
                setAttempt((a) => a + 1);
              }}
            >
              {en
                ? "Couldn’t load projects. Retry"
                : "Karya belum bisa dimuat. Coba lagi"}
            </button>
          ) : !projects?.length ? (
            t("projects_no_data")
          ) : (
            t("projects_empty_filter").replace(
              "{filter}",
              filters.find(([id]) => id === filter)?.[1] ?? filter,
            )
          )}
        </div>
      ) : (
        <div className="works" key={filter}>
          {visible.map((p, index) => {
            const done = p.status === "Selesai";
            const Icon = done ? Check : Clock;
            return (
              <article key={p.id}>
                <div className="work-frame">
                  <div aria-hidden>
                    <i />
                    <i />
                    <i />
                    <span>
                      {String(index + 1).padStart(2, "0")}　/　{p.year}
                    </span>
                  </div>
                  {p.image_url ? (
                    <Image
                      unoptimized
                      loading={index === 0 ? "eager" : "lazy"}
                      src={p.image_url}
                      alt={p.name}
                      width={800}
                      height={450}
                    />
                  ) : (
                    <em>{p.name}</em>
                  )}
                </div>
                <div className="work-copy">
                  {p.status && (
                    <small>
                      <Icon size={15} />
                      {done
                        ? t("projects_status_done")
                        : p.status === filters[2][0]
                          ? t("projects_status_wip")
                          : p.status}
                    </small>
                  )}
                  <h2>{p.name}</h2>
                  <p>{p.description}</p>
                  <span>{p.tech_stack}</span>
                  {p.project_link && (
                    <a
                      href={p.project_link}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      {t("projects_view")} <ArrowUpRight size={17} />
                    </a>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
