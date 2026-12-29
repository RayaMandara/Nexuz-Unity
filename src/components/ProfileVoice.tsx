"use client";
import { useEffect, useRef, useState } from "react";
import { Mic, X, Square } from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";

export default function ProfileVoice({
  id,
  name,
  admin = false,
}: {
  id: number;
  name: string;
  admin?: boolean;
}) {
  const { language } = useLanguage();
  const [expanded, setExpanded] = useState(!admin);
  const [url, setUrl] = useState<string | null>(null);
  const [preview, setPreview] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [reading, setReading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const [phase, setPhase] = useState<
    "idle" | "waiting" | "recording" | "finishing"
  >("idle");
  const [seconds, setSeconds] = useState(0);
  type Capture = {
    stream?: MediaStream;
    recorder?: MediaRecorder;
    timer?: number;
  };
  const session = useRef<Capture | null>(null);
  function release() {
    const current = session.current;
    session.current = null;
    if (!current) return;
    window.clearInterval(current.timer);
    if (current.recorder?.state === "recording") current.recorder.stop();
    current.stream?.getTracks().forEach((track) => track.stop());
  }
  useEffect(() => {
    window.addEventListener("pagehide", release);
    return () => {
      window.removeEventListener("pagehide", release);
      release();
    };
  }, []);
  function cancel() {
    release();
    setPhase("idle");
  }
  function finish() {
    const current = session.current;
    if (current?.recorder?.state === "recording") {
      setPhase("finishing");
      window.clearInterval(current.timer);
      current.recorder.stop();
    }
  }
  async function record() {
    if (session.current) return;
    if (
      !navigator.mediaDevices?.getUserMedia ||
      typeof MediaRecorder === "undefined"
    ) {
      setError(
        "Perekaman memerlukan HTTPS atau localhost dan browser yang mendukung mikrofon.",
      );
      return;
    }
    const current: Capture = {};
    session.current = current;
    setError("");
    setPhase("waiting");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (session.current !== current) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }
      current.stream = stream;
      const mimeType = [
        "audio/webm;codecs=opus",
        "audio/mp4",
        "audio/ogg;codecs=opus",
        "audio/webm",
      ].find((type) => MediaRecorder.isTypeSupported(type));
      if (!mimeType) {
        cancel();
        setError("Format rekaman tidak didukung browser ini.");
        return;
      }
      const recorder = new MediaRecorder(stream, {
        mimeType,
        audioBitsPerSecond: 64000,
      });
      current.recorder = recorder;
      const chunks: Blob[] = [];
      let size = 0;
      recorder.ondataavailable = (e) => {
        if (session.current !== current || !e.data.size) return;
        chunks.push(e.data);
        size += e.data.size;
        if (size >= 3900000) finish();
      };
      recorder.onerror = () => {
        if (session.current === current) {
          cancel();
          setError("Perekaman gagal. Coba lagi.");
        }
      };
      recorder.onstop = () => {
        if (session.current !== current) return;
        const type = mimeType.split(";")[0];
        release();
        setPhase("idle");
        if (!size || size > 4194304) {
          setError("Rekaman kosong atau lebih dari 4 MB. Silakan rekam ulang.");
          return;
        }
        pick(
          new File(chunks, "voice-" + id + "." + type.split("/")[1], { type }),
        );
      };
      recorder.start(500);
      setSeconds(0);
      setPhase("recording");
      const start = performance.now();
      current.timer = window.setInterval(() => {
        if (session.current !== current) return;
        const elapsed = Math.floor((performance.now() - start) / 1000);
        setSeconds(Math.min(180, elapsed));
        if (elapsed >= 180) finish();
      }, 250);
    } catch (err) {
      if (session.current !== current) return;
      cancel();
      setError(
        err instanceof DOMException && err.name === "NotAllowedError"
          ? "Izin mikrofon ditolak. Izinkan akses mikrofon di browser untuk merekam."
          : "Mikrofon tidak tersedia. Periksa perangkat dan coba lagi.",
      );
    }
  }

  const endpoint = "/api/voice?student=" + id;
  useEffect(() => {
    if (!expanded) return;
    const controller = new AbortController();
    fetch(endpoint, { signal: controller.signal, cache: "no-store" })
      .then(async (r) => {
        const data = await r.json();
        if (controller.signal.aborted) return;
        if (!r.ok) setError(data.error);
        else setUrl(data.url);
      })
      .catch(() => {
        if (!controller.signal.aborted) setError("Rekaman tidak dapat dimuat.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setReading(false);
      });
    return () => controller.abort();
  }, [expanded, endpoint]);
  useEffect(
    () => () => {
      if (preview) URL.revokeObjectURL(preview);
    },
    [preview],
  );
  function pick(f?: File) {
    setError("");
    setFile(null);
    setPreview("");
    if (!f) return;
    if (!f.size || f.size > 4194304 || !f.type.startsWith("audio/")) {
      setError("Pilih audio maksimal 4 MB.");
      return;
    }
    setFile(f);
    setPreview(URL.createObjectURL(f));
  }
  async function save(method: "PUT" | "DELETE") {
    if (method === "DELETE" && !confirm("Hapus rekaman " + name + "?")) return;
    setBusy(true);
    setError("");
    try {
      const res = await fetch(endpoint, {
        method,
        body: method === "PUT" ? file : null,
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error);
        return;
      }
      setUrl(data.url);
      pick();
    } catch {
      setError("Gagal menyimpan. Coba lagi.");
    } finally {
      setBusy(false);
    }
  }
  if (!admin)
    return url ? (
      <div className="profile-voice">
        <p>{language === "en" ? "Voice note" : "Pesan suara"}</p>
        <audio aria-label={name} controls preload="none" src={url} />
      </div>
    ) : null;
  return (
    <div className="voice-editor">
      <button
        type="button"
        aria-expanded={expanded}
        onClick={() => {
          cancel();
          setReading(!expanded);
          setExpanded(!expanded);
          pick();
        }}
        disabled={busy}
      >
        <Mic size={16} /> Rekaman {expanded && <X size={14} />}
      </button>
      {expanded && (
        <fieldset disabled={busy || reading}>
          <legend>Pesan suara · {name}</legend>
          {reading && <p>Memuat rekaman…</p>}
          {url && phase === "idle" && (
            <audio
              controls
              preload="none"
              src={url}
              aria-label="Rekaman tersimpan"
            />
          )}
          <p>
            Rekaman di profil bisa didengar publik. Pastikan pemilik suara
            setuju.
          </p>

          <div className="vn">
            {phase === "idle" ? (
              <button type="button" onClick={record}>
                <Mic size={17} />
                {preview ? "Rekam ulang" : "Rekam VN"}
              </button>
            ) : (
              <>
                {phase === "recording" && (
                  <button type="button" onClick={finish}>
                    <Square size={15} fill="currentColor" />
                    Berhenti
                  </button>
                )}
                <span role="status">
                  {phase === "waiting"
                    ? "Menunggu izin mikrofon…"
                    : phase === "finishing"
                      ? "Menyiapkan pratinjau…"
                      : "Merekam"}
                </span>
                {phase === "recording" && (
                  <time>
                    {String(Math.floor(seconds / 60)).padStart(2, "0")}:
                    {String(seconds % 60).padStart(2, "0")}
                  </time>
                )}
                <button type="button" onClick={cancel}>
                  Batal
                </button>
              </>
            )}
          </div>
          {phase === "idle" && (
            <p>Maks. 3 menit atau 4 MB. Rekaman baru dikirim saat disimpan.</p>
          )}
          {phase === "idle" && preview && (
            <>
              <p>Pratinjau</p>
              <audio
                controls
                src={preview}
                aria-label="Pratinjau"
                onError={() => {
                  setFile(null);
                  setError("Audio tidak dapat diputar.");
                }}
              />
            </>
          )}
          {error && <p role="alert">{error}</p>}
          {phase === "idle" && (
            <div>
              <button
                type="button"
                disabled={!file}
                onClick={() => save("PUT")}
              >
                {busy ? "Memproses…" : url ? "Simpan pengganti" : "Simpan VN"}
              </button>
              {preview && (
                <button type="button" onClick={() => pick()}>
                  Buang pratinjau
                </button>
              )}
              {url && !preview && (
                <button type="button" onClick={() => save("DELETE")}>
                  Hapus rekaman
                </button>
              )}
            </div>
          )}
        </fieldset>
      )}
    </div>
  );
}
