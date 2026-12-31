"use client";

import Image from "next/image";
import { Shuffle } from "lucide-react";
import { useRef, useState } from "react";
import { motion } from "framer-motion";

import StudentModal from "./StudentModal";

import { useLanguage } from "../context/LanguageContext";

export interface Student {
  id: number;
  name: string;
  nickname: string;
  aka: string;
  photo: string;
  hobby: string;
  dream: string;
  quote: string;
  jurusan: string;
  is_teacher?: boolean;
  role?: string;
  gender?: string;
  image_position_x?: number;
  image_position_y?: number;
  enable_sad_emoji?: boolean;
}

const StudentList = ({
  roster,
  quiet,
}: {
  roster: Student[];
  quiet: boolean;
}) => {
  const [order, reorder] = useState<Student[]>([]);
  const group = order.length ? order : roster;
  const [peek, preview] = useState<Student | null>(null);
  function shuffle() {
    const deck = [...group];
    for (let i = deck.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [deck[j], deck[i]] = [deck[i], deck[j]];
    }
    reorder(deck);
  }
  const { t, language } = useLanguage();
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);
  const origin = useRef<HTMLButtonElement>(null);

  return (
    <section id="siswa" className="cast-page">
      <div>
        {group.length ? (
          <div className="class-wall" data-reading={!!selectedStudent}>
            <div className="wall-center">
              <div className="class-halo" aria-hidden>
                <i />
                <i />
              </div>
              <small className="edition">
                Nexuz Unity <i /> 2024 — 2027
              </small>
              <div className="wall-title">
                <motion.h1
                  key={peek?.id ?? "class"}
                  initial={quiet ? false : { opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                >
                  {peek ? (
                    peek.nickname || peek.name
                  ) : language === "en" ? (
                    <>
                      Our <em>Class</em>
                    </>
                  ) : (
                    <>
                      Satu <em>Kelas</em>
                    </>
                  )}
                </motion.h1>
                <svg
                  key={"ink-" + (peek?.id ?? "class")}
                  viewBox="0 0 360 30"
                  aria-hidden
                >
                  <path
                    pathLength="1"
                    d="M6 23 Q105 -4 351 10 Q215 8 150 25"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="3"
                    strokeLinecap="round"
                  />
                </svg>
              </div>
              <p>
                {peek
                  ? peek.quote
                    ? "“" + peek.quote + "”"
                    : peek.name
                  : language === "en"
                    ? "Pick a face to open their profile."
                    : "Masih ingat siapa yang duduk di sebelahmu?"}
              </p>
              <div className="wall-tools">
                <button onClick={shuffle}>
                  <Shuffle size={16} />
                  {language === "en" ? "Shuffle" : "Acak posisi"}
                </button>
              </div>
            </div>
            {group.map((s, i) => (
              <motion.button
                layout={quiet ? false : "position"}
                key={s.id}
                className="snapshot"
                initial={quiet ? false : { opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  delay: Math.min(i, 12) * 0.016,
                  layout: { type: "spring", stiffness: 90, damping: 17 },
                }}
                onPointerEnter={(e) => {
                  if (e.pointerType === "mouse") preview(s);
                }}
                onPointerLeave={() => preview(null)}
                onFocus={(e) => {
                  if (e.target.matches(":focus-visible")) preview(s);
                }}
                onBlur={() => preview(null)}
                onClick={(event) => {
                  origin.current = event.currentTarget;
                  setSelectedStudent(s);
                }}
                aria-label={s.name}
                aria-haspopup="dialog"
              >
                <span
                  style={{
                    rotate:
                      [-4, 3, -2, 4, -3, 2, -4, 3, 4, -2, 4, -2][i % 12] +
                      "deg",
                  }}
                >
                  <i
                    className="print-window"
                    data-initial={(s.nickname || s.name).slice(0, 1)}
                  >
                    <Image
                      unoptimized
                      width={320}
                      height={340}
                      src={s.photo}
                      alt=""
                      onLoad={(e) => {
                        e.currentTarget.dataset.ready = "true";
                      }}
                      style={{
                        objectPosition:
                          (s.image_position_x ?? 50) +
                          "% " +
                          (s.image_position_y ?? 50) +
                          "%",
                      }}
                    />
                  </i>
                  <b
                    style={{
                      fontSize:
                        Math.max(
                          13,
                          Math.min(18, 180 / (s.nickname || s.name).length),
                        ) + "cqi",
                    }}
                  >
                    {s.nickname || s.name}
                  </b>
                  <svg
                    className="pen-loop"
                    aria-hidden
                    viewBox="0 0 180 54"
                    preserveAspectRatio="none"
                  >
                    <path
                      pathLength="1"
                      d="M141 9C108 1 23 8 11 27S59 52 108 46 180 25 163 15 80 5 39 17"
                    />
                  </svg>
                </span>
              </motion.button>
            ))}
          </div>
        ) : (
          <p>{t("students_no_data")}</p>
        )}
        <StudentModal
          student={selectedStudent}
          origin={origin}
          onClose={() => setSelectedStudent(null)}
        />
      </div>
    </section>
  );
};

export default StudentList;
