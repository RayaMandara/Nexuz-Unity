"use client";

import { useEffect, useRef, type RefObject } from "react";
import Image from "next/image";
import ProfileVoice from "./ProfileVoice";
import type { Student } from "./StudentList";
import { Flower2, X } from "lucide-react";
import { useLanguage } from "../context/LanguageContext";

// Return to the print's actual position, even after a shuffle or screen rotation.
function foldedPosition(
  dialog: HTMLDialogElement,
  origin: HTMLButtonElement | null,
) {
  if (
    !origin?.isConnected ||
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  )
    return;
  const from = origin.getBoundingClientRect();
  const to = dialog.getBoundingClientRect();
  const dx = from.x + from.width / 2 - to.x - to.width / 2;
  const dy = from.y + from.height / 2 - to.y - to.height / 2;
  const zoom = Math.max(
    0.16,
    Math.min(from.width / to.width, from.height / to.height),
  );
  return {
    transform: `translate3d(${dx}px,${dy}px,0) scale(${zoom}) rotate(${dx < 0 ? -5 : 5}deg)`,
    opacity: 0,
  };
}

export default function StudentModal({
  student,
  origin,
  onClose,
}: {
  student: Student | null;
  origin: RefObject<HTMLButtonElement | null>;
  onClose: () => void;
}) {
  const { t, language } = useLanguage();
  const modal = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = modal.current;
    if (!student || !dialog) return;
    dialog.showModal();
    const panel = dialog.firstElementChild!;
    const from = foldedPosition(dialog, origin.current);
    if (from && panel.animate) {
      panel.animate(
        [from, { opacity: 1, offset: 0.38 }, { transform: "none", opacity: 1 }],
        {
          duration: student.enable_sad_emoji ? 640 : 500,
          easing: "cubic-bezier(.17,.73,.21,1)",
        },
      );
    }
    return () => {
      panel.getAnimations().forEach((animation) => animation.cancel());
      dialog.close();
    };
  }, [student, origin]);
  if (!student) return null;
  function dismiss() {
    const dialog = modal.current;
    if (!dialog || dialog.dataset.closing) return;
    const to = foldedPosition(dialog, origin.current);
    const panel = dialog.firstElementChild!;
    if (!to || !panel.animate) return onClose();
    dialog.dataset.closing = "true";
    const exit = panel.animate([to], {
      duration: 260,
      easing: "cubic-bezier(.42,0,.73,.45)",
      fill: "forwards",
    });
    exit.onfinish = onClose;
  }
  const aliases = Array.from(
    new Set([student.nickname, student.aka].filter(Boolean)),
  );
  return (
    <dialog
      className="portrait"
      data-memorial={student.enable_sad_emoji || undefined}
      ref={modal}
      aria-labelledby="portrait-name"
      onCancel={(event) => {
        event.preventDefault();
        dismiss();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) dismiss();
      }}
    >
      <div>
        <button
          className="portrait-close"
          aria-label={language === "en" ? "Close" : "Tutup profil"}
          onClick={dismiss}
        >
          <X size={19} />
        </button>
        <div className="portrait-page">
          <div
            className="portrait-print"
            data-initial={(student.nickname || student.name).slice(0, 1)}
          >
            <Image
              width={480}
              height={640}
              unoptimized
              src={student.photo}
              alt={student.name}
              onLoad={(e) => {
                e.currentTarget.dataset.ready = "true";
              }}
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
