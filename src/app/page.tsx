"use client";
import { isHomeroomTeacher } from "@/lib/studentRole";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { AnimatePresence, MotionConfig, motion } from "framer-motion";
import {
  AudioLines,
  Volume2,
  VolumeX,
  X,
  SlidersHorizontal,
} from "lucide-react";
import { supabase } from "@/lib/supabase";
import { useLanguage, type Language } from "@/context/LanguageContext";
import dynamic from "next/dynamic";
import type { Student } from "@/components/StudentList";
import Orbit, { type Photo } from "@/components/Orbit";
import PhotoRoom from "@/components/PhotoRoom";
import MusicPlayer from "@/components/MusicPlayer";
import FloatingMenu from "@/components/FloatingMenu";
import "./space.css";
import "@/components/projects.css";
import "./reunion.css";
import "./celestial.css";
import OrbitDust from "@/components/OrbitDust";
import LightNav from "@/components/LightNav";
import SilkLight from "@/components/SilkLight";

const scenes = {
  timeline: () => import("@/components/Timeline"),
  siswa: () => import("@/components/StudentList"),
  games: () => import("@/components/Arcade"),
  kenangan: () => import("@/components/MemoryBook"),
  last: () => import("@/components/LastBell"),
  galeri: () => import("@/components/Gallery"),
  projek: () => import("@/components/ProjectsGallery"),
};
const Timeline = dynamic(scenes.timeline);
const StudentList = dynamic(scenes.siswa);
const Arcade = dynamic(scenes.games);
const MemoryBook = dynamic(scenes.kenangan);
const LastBell = dynamic(scenes.last);
const Gallery = dynamic(scenes.galeri);
const ProjectsGallery = dynamic(scenes.projek);

const cover: Photo = {
  id: -1,
  title: "The Stones",
  year: "2024",
  src: "/background.jpeg",
};
const sections = [
  "home",
  "galeri",
  "siswa",
  "timeline",
  "projek",
  "games",
  "kenangan",
  "last",
];
const preference = "(prefers-reduced-motion: reduce)";
function watchMotion(notify: () => void) {
  const media = window.matchMedia(preference);
  media.addEventListener("change", notify);
  return () => media.removeEventListener("change", notify);
}
const needsRoster = (id: string) => ["siswa", "last", "games"].includes(id);
type Show = { list: Photo[]; index: number; origin?: DOMRect };
export default function Home() {
  const { language, t, changeLanguage } = useLanguage();
  const en = language === "en";
  const [page, setPage] = useState("home");
  const [showMenu, setMenu] = useState(false);
  const [music, setMusic] = useState(false);
  const [bellMuted, setBellMuted] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [pending, setPending] = useState(true);
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [error, setError] = useState(false);
  const [roster, setRoster] = useState<Student[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [offset, setOffset] = useState(0);
  const [view, setView] = useState<Show | null>(null);
  const [year, setYear] = useState("");
  const [search, setSearch] = useState("");
  const [settings, setSettings] = useState(false);
  const quiet = useSyncExternalStore(
    watchMotion,
    () => window.matchMedia(preference).matches,
    () => false,
  );
  const menuTrigger = useRef<HTMLButtonElement>(null);
  const closeMenu = useRef<HTMLButtonElement>(null);
  function dismissMenu() {
    setMenu(false);
    requestAnimationFrame(() =>
      menuTrigger.current?.focus({ preventScroll: true }),
    );
  }
  function revealMenu() {
    setMusic(false);
    setSettings(false);
    setMenu(true);
    requestAnimationFrame(() =>
      closeMenu.current?.focus({ preventScroll: true }),
    );
  }
  const labels: Record<string, string> = {
    home: en ? "Home" : "Beranda",
    galeri: t("nav_gallery"),
    siswa: en ? "Classmates" : "Teman",
    timeline: en ? "Our story" : "Cerita",
    projek: t("nav_projects"),
    games: en ? "Guess Who" : "Tebak Teman",
    kenangan: t("memory_title"),
    last: "The Last Bell",
  };
  const album = [cover, ...photos];
  const visible = album.filter(
    (p) =>
      (!year || year === p.year) &&
      [p.title, p.description, p.year]
        .join(" ")
        .toLowerCase()
        .includes(search.trim().toLowerCase()),
  );
  const open = (list: Photo[], index = 0, origin?: DOMRect) => {
    if (list.length) {
      setMenu(false);
      setMusic(false);
      setView({ list, index, origin });
    }
  };
  const dismiss = useCallback(() => setMusic(false), []);
  const rotate = useCallback(
    (delta: number) => setOffset((v) => v + delta),
    [],
  );
  useEffect(() => {
    let alive = true;
    supabase
      .from("gallery")
      .select("id,src,title,year,description")
      .order("year")
      .order("id")
      .then(({ data, error }) => {
        if (!alive) return;
        setPending(false);
        setPhotos(data || []);
        setError(!!error);
      });
    return () => {
      alive = false;
    };
  }, []);
  const [prepareRoster, setPrepareRoster] = useState(false);
  const needPeople = needsRoster(page);
  const loadRoster = prepareRoster || needPeople;
  useEffect(() => {
    // A small metadata-only query while idle. No photo downloads on home.
    const timer = window.setTimeout(() => setPrepareRoster(true), 1200);
    return () => clearTimeout(timer);
  }, []);
  useEffect(() => {
    if (!loadRoster || roster) return;
    let live = true;
    supabase
      .from("students")
      .select(
        "id,name,nickname,aka,hobby,dream,quote,jurusan,role,is_teacher,gender,image_position_x,image_position_y,enable_sad_emoji",
      )
      .order("id")
      .then(({ data, error }) => {
        if (live) {
          setFailed(!!error);
          setRoster(
            (data || []).map((person) => ({
              ...person,
              photo: "/api/portraits/" + person.id,
            })),
          );
        }
      });
    return () => {
      live = false;
    };
  }, [loadRoster, roster]);
  // Let the first portraits travel with the camera, not ahead of every visit.
  const [approach, setApproach] = useState("");
  useEffect(() => {
    if (!roster || !needsRoster(approach)) return;
    const first =
      approach === "games"
        ? roster.filter((person) => !isHomeroomTeacher(person))
        : roster;
    first.slice(0, approach === "siswa" ? 8 : 5).forEach((person) => {
      const img = new Image();
      img.fetchPriority = "high";
      img.src = person.photo + (approach === "last" ? "?view=credits" : "");
    });
  }, [roster, approach]);
  useEffect(() => {
    const route = () => {
      const hash = location.hash.slice(1);
      setPage(
        sections.includes(hash) ? hash : hash === "voices" ? "siswa" : "home",
      );
      setSearch("");
      setYear("");
      setMenu(false);
      setView(null);
      setMusic(false);
      window.scrollTo({ top: 0, behavior: "instant" });
    };
    route();
    window.addEventListener("hashchange", route);
    return () => window.removeEventListener("hashchange", route);
  }, []);
  useEffect(() => {
    const shared = () => {
      if (!location.hash.startsWith("#foto-")) return;
      const items = [cover, ...photos];
      const index = items.findIndex(
        (p) => p.id === Number(location.hash.slice(6)),
      );
      if (index >= 0) setView({ list: items, index });
    };
    shared();
    window.addEventListener("hashchange", shared);
    return () => window.removeEventListener("hashchange", shared);
  }, [photos]);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (view || document.querySelector(".fixed.inset-0")) return;
      if (e.key === "Escape" && showMenu) {
        dismissMenu();
        return;
      }
      if (
        showMenu ||
        music ||
        /INPUT|TEXTAREA|SELECT/.test((e.target as HTMLElement).tagName)
      )
        return;
      if (page === "home") {
        if (e.key === "ArrowLeft") rotate(-1);
        if (e.key === "ArrowRight") rotate(1);
      }
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [view, showMenu, page, music, rotate]);
  function arrive(id: string) {
    setMenu(false);
    setMusic(false);
    if (location.hash !== "#" + id) location.hash = id;
    else window.scrollTo({ top: 0, behavior: "instant" });
  }
  const destinations = {
    labels,
    page,
    quiet,
    onDepart: (id: string) => {
      if (needsRoster(id)) {
        setPrepareRoster(true);
        setApproach(id);
      }
      // Fetch the destination while the camera is travelling.
      if (id in scenes)
        void scenes[id as keyof typeof scenes]().catch(() => {});
    },
    onArrive: arrive,
  };
  const close = () => {
    setView(null);
    if (location.hash.startsWith("#foto-"))
      history.replaceState(null, "", "#home");
  };
  return (
    <MotionConfig reducedMotion={quiet ? "always" : "never"}>
      <main
        className="space"
        data-finale={page === "last"}
        data-paused={quiet}
        data-orbit={page === "home"}
      >
        <header className="mast">
          <button
            className="insignia class-seal"
            data-id={page}
            ref={menuTrigger}
            onClick={showMenu ? dismissMenu : revealMenu}
            aria-controls="orbit-directory"
            aria-expanded={showMenu}
            aria-label={en ? "Orbit navigation" : "Navigasi orbit"}
          >
            <SilkLight amber={page === "last"} />
          </button>
          <div className="head-tools">
            {page === "last" ? (
              <button
                id="sound-toggle"
                aria-label={en ? "Mute soundtrack" : "Bisukan lagu"}
                aria-pressed={bellMuted}
                onClick={() => setBellMuted((m) => !m)}
              >
                {bellMuted ? <VolumeX /> : <Volume2 />}
                <span>
                  {bellMuted
                    ? en
                      ? "Muted"
                      : "Senyap"
                    : en
                      ? "Soundtrack"
                      : "Lagu"}
                </span>
              </button>
            ) : (
              <button
                id="sound-toggle"
                aria-label={en ? "Music" : "Musik"}
                data-playing={playing}
                aria-expanded={music}
                onClick={() => {
                  setMenu(false);
                  setMusic(!music);
                }}
              >
                <AudioLines />
                <span>
                  {playing
                    ? en
                      ? "Playing"
                      : "Diputar"
                    : en
                      ? "Music"
                      : "Musik"}
                </span>
              </button>
            )}
            {showMenu && (
              <button
                ref={closeMenu}
                aria-label={en ? "Close menu" : "Tutup menu"}
                onClick={dismissMenu}
              >
                <X />
              </button>
            )}
          </div>
          <MusicPlayer
            suspended={page === "last"}
            open={music && page !== "last"}
            close={dismiss}
            onPlaying={setPlaying}
          />
        </header>
        <AnimatePresence>
          {showMenu && (
            <motion.div
              className="directory"
              id="orbit-directory"
              onClick={(e) => {
                if (e.target === e.currentTarget) dismissMenu();
              }}
              initial={{ opacity: quiet ? 1 : 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0, transition: { duration: quiet ? 0 : 0.18 } }}
              transition={{
                duration: quiet ? 0 : 0.24,
                ease: [0.65, 0, 0.25, 1],
              }}
            >
              <OrbitDust quiet={quiet} />
              <LightNav {...destinations} mode="map" memories={album} />
              <div className="sky-options">
                <button
                  className="sky-adjust"
                  aria-label={en ? "Settings" : "Pengaturan"}
                  aria-expanded={settings}
                  onClick={() => setSettings(!settings)}
                >
                  <SlidersHorizontal size={18} />
                </button>
                {settings && (
                  <div className="settings">
                    <select
                      aria-label="Bahasa"
                      value={language}
                      onChange={(e) =>
                        changeLanguage(e.target.value as Language)
                      }
                    >
                      <option value="id">Indonesia</option>
                      <option value="en">English</option>
                      <option value="ban">Bali</option>
                    </select>
                    <FloatingMenu />
                  </div>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
        <div inert={showMenu || !!view} className="pages">
          <motion.div
            className="scene"
            key={page}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: quiet ? 0 : 0.4 }}
          >
            {page === "home" && (
              <Orbit
                suspended={!!view || showMenu}
                navigation={<LightNav {...destinations} mode="track" />}
                photos={album}
                offset={offset}
                rotate={rotate}
                open={(p, rect) => open(album, album.indexOf(p), rect)}
                reduced={quiet}
              />
            )}
            {page === "galeri" && (
              <Gallery
                photos={visible}
                years={[...new Set(album.map((p) => p.year))]}
                year={year}
                search={search}
                setYear={setYear}
                setSearch={setSearch}
                quiet={quiet}
                blocked={!!view || showMenu || music}
                pending={pending}
                en={en}
                open={(i, rect) => open(visible, i, rect)}
              />
            )}
            {needPeople && page !== "last" && !roster && (
              <p className="wait gathering" role="status">
                <SilkLight seed={3} />
                {en
                  ? "Getting everyone together…"
                  : "Sebentar, teman-teman sedang berkumpul…"}
              </p>
            )}
            {needPeople && page !== "last" && failed && (
              <p className="wait">
                {en ? "Could not load profiles" : "Profil belum bisa dimuat."}
                <button
                  className="ml-3 underline"
                  onClick={() => {
                    setFailed(false);
                    setRoster(null);
                  }}
                >
                  {en ? "Retry" : "Coba lagi"}
                </button>
              </p>
            )}
            {page === "siswa" && roster && !failed && (
              <StudentList roster={roster} quiet={quiet} />
            )}
            {page === "timeline" && (
              <Timeline
                album={album}
                pending={pending}
                quiet={quiet}
                open={(photo, origin) =>
                  open(album, album.indexOf(photo), origin)
                }
              />
            )}
            {page === "projek" && <ProjectsGallery />}
            {page === "kenangan" && <MemoryBook album={album} quiet={quiet} />}
            {page === "games" && roster && !failed && (
              <Arcade
                quiet={quiet}
                blocked={showMenu || music}
                people={roster
                  .filter((s) => !isHomeroomTeacher(s))
                  .map((s) => ({
                    src: s.photo,
                    title: s.name,
                    quote: s.quote,
                  }))}
              />
            )}
            {page === "last" && (
              <LastBell
                muted={bellMuted}
                photos={album}
                roster={roster ?? []}
                en={en}
                quiet={quiet}
                pending={!roster || pending}
                blocked={showMenu}
                failed={failed || error}
              />
            )}
          </motion.div>
          {error && (
            <small role="alert" className="notice">
              {en
                ? "Gallery unavailable. Reload to try again."
                : "Galeri gagal dimuat. Muat ulang halaman."}
            </small>
          )}
        </div>
        {view && (
          <PhotoRoom
            quiet={quiet}
            list={view.list}
            origin={quiet ? undefined : view.origin}
            first={view.index}
            done={close}
          />
        )}
      </main>
    </MotionConfig>
  );
}
