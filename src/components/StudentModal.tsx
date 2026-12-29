"use client";

import { useEffect, useRef } from "react";
import Image from "next/image";
import ProfileVoice from "./ProfileVoice";
import type { Student } from "./StudentList";
import { Flower2, X } from "lucide-react";
import { useLanguage } from "../context/LanguageContext";

export default function StudentModal({
  student,
  onClose,
}: {
  student: Student | null;
  onClose: () => void;
}) {
  const { t, language } = useLanguage();
  const modal = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = modal.current;
    if (!student || !dialog) return;
    dialog.showModal();
    return () => dialog.close();
  }, [student]);
  if (!student) return null;
  const aliases = Array.from(
    new Set([student.nickname, student.aka].filter(Boolean)),
  );
  return (
    <dialog
      className="portrait"
      data-memorial={student.enable_sad_emoji || undefined}
      ref={modal}
      aria-labelledby="portrait-name"
      onCancel={onClose}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div>
        <button
          className="portrait-close"
          aria-label={language === "en" ? "Close" : "Tutup profil"}
          onClick={onClose}
        >
          <X size={19} />
        </button>
        <div className="portrait-page">
          <div className="portrait-print">
            <Image
              width={480}
              height={640}
              unoptimized
              src={student.photo}
              alt={student.name}
              style={{
                objectPosition:
                  (student.image_position_x ?? 50) +
                  "% " +
                  (student.image_position_y ?? 50) +
                  "%",
              }}
            />
            <span>
              NEXUZ UNITY <i /> 2024 — 2027
            </span>
          </div>
          <div className="portrait-copy">
            {aliases.length > 0 && <small>{aliases.join(" · ")}</small>}
            <h2 id="portrait-name">{student.name}</h2>
            {student.enable_sad_emoji && (
              <p className="remembrance">
                <Flower2 aria-hidden size={30} strokeWidth={1.25} />
                {language === "en"
                  ? "There will always be a place for you in our class."
                  : "Di kelas kita, selalu ada tempat untukmu."}
              </p>
            )}
            {student.quote && <blockquote>“{student.quote}”</blockquote>}
            <dl>
              {student.hobby && (
                <div>
                  <dt>{t("student_modal_hobby")}</dt>
                  <dd>{student.hobby}</dd>
                </div>
              )}
              {student.dream && (
                <div>
                  <dt>{t("student_modal_dream")}</dt>
                  <dd>{student.dream}</dd>
                </div>
              )}
            </dl>
            <ProfileVoice
              key={student.id}
              id={student.id}
              name={student.name}
            />
          </div>
        </div>
      </div>
      {student.enable_sad_emoji && (
        <span className="tribute-petals" aria-hidden="true">
          {Array.from({ length: 16 }, (_, i) => (
            <i
              key={i}
              style={{
                left:
                  (i % 2 === 0 ? 2 + ((i * 7) % 26) : 72 + ((i * 7) % 26)) +
                  "%",
                animationDelay: i * 0.21 + "s",
                animationDuration: 4.6 + (i % 4) * 0.48 + "s",
              }}
            />
          ))}
        </span>
      )}
    </dialog>
  );
}
