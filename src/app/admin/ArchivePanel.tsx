"use client";
import { useState, useEffect } from "react";
import { Archive, Upload, RotateCcw } from "lucide-react";
import Image from "next/image";
import type { Frames } from "@/components/BellFinale";

export default function ArchivePanel({
  gallery,
}: {
  gallery: { src: string; year: string; title: string }[];
}) {
  const [frames, setFrames] = useState<Frames>({});
  const [busy, setBusy] = useState("loading");
  const [msg, message] = useState("");
  const [error, fail] = useState("");
  const first = gallery.find((p) => p.title.toLowerCase() === "the beginning");
  const last = gallery
    .slice()
    .sort((a, b) => String(a.year).localeCompare(String(b.year)))
    .at(-1);
  useEffect(() => {
    let active = true;
    fetch("/api/finale", { cache: "no-store" })
      .then(async (r) => {
        if (!r.ok) throw Error();
        const data = await r.json();
        if (active) setFrames(data);
      })
      .catch(() => {
        if (active) fail("Gagal membaca pilihan foto. Coba muat ulang.");
      })
      .finally(() => {
        if (active) setBusy("");
      });
    return () => {
      active = false;
    };
  }, []);
  async function change(frame: keyof Frames, file?: File) {
    if (!file && !confirm("Gunakan foto bawaan lagi untuk adegan ini?")) return;
    message("");
    fail("");
    if (file && file.size > 4 * 1024 * 1024) {
      fail("Gunakan foto hingga 4 MB.");
      return;
    }
    setBusy(frame);
    try {
      const response = await fetch("/api/finale?frame=" + frame, {
        method: file ? "PUT" : "DELETE",
        body: file,
      });
      const data = await response.json();
      if (!response.ok) throw Error(data.error);
      setFrames(data);
      message(
        file
          ? "Foto tersimpan. Buka ulang The Last Bell untuk melihatnya."
          : "Foto bawaan dipakai lagi.",
      );
    } catch (e) {
      fail(e instanceof Error ? e.message : "Foto belum tersimpan.");
    } finally {
      setBusy("");
    }
  }
  async function backup() {
    setBusy("backup");
    fail("");
    message("Menyiapkan arsip…");
    try {
      const { downloadArchive } = await import("./downloadArchive");
      const missing = await downloadArchive(message);
      message(
        missing
          ? "Arsip sebagian. " +
              missing +
              " berkas gagal. Baca laporan.txt di dalam ZIP."
          : "Arsip siap. Simpan ZIP di tempat pribadi.",
      );
    } catch (e) {
      message("");
      fail(e instanceof Error ? e.message : "Gagal membuat arsip.");
    } finally {
      setBusy("");
    }
  }
  return (
    <section className="bell-admin">
      <h2>The Last Bell</h2>
      <p>
        Dua foto ini muncul setelah absen terakhir. Pilih JPG, PNG, atau WebP
        hingga 4 MB. Foto akan tampil hitam putih di penutup.
      </p>
      <div className="bell-pair">
        {(["first", "last"] as const).map((frame, i) => {
          const title = i ? "Sebelum berpisah" : "Waktu kita kenal";
          return (
            <article key={frame}>
              <Image
                unoptimized
                width={720}
                height={450}
                src={
                  frames[frame] ||
                  (i ? last?.src : first?.src) ||
                  "/background.jpeg"
                }
                alt={title}
              />
              <p>
                0{i + 1}　/　
                {frames[frame]
                  ? "Pilihan admin"
                  : i
                    ? "Foto terakhir di album"
                    : "Foto pertama di album"}
              </p>
              <h3>{title}</h3>
              <div>
                <label>
                  <Upload size={16} />
                  {busy === frame ? "Memproses…" : "Ganti foto"}
                  <input
                    type="file"
                    aria-label={"Ganti foto " + title}
                    disabled={!!busy}
                    accept="image/jpeg,image/png,image/webp"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) void change(frame, f);
                      e.target.value = "";
                    }}
                  />
                </label>
                {frames[frame] && (
                  <button disabled={!!busy} onClick={() => change(frame)}>
                    <RotateCcw size={16} /> Reset
                  </button>
                )}
              </div>
            </article>
          );
        })}
      </div>
      <h3>Arsip kelas</h3>
      <p>
        Unduh data kelas, foto, VN, dan pesan dalam ZIP. Untuk arsip besar, gunakan laptop dan biarkan tab
        terbuka.
      </p>
      <button className="bell-download" disabled={!!busy} onClick={backup}>
        <Archive size={17} />{" "}
        {busy === "backup" ? "Menyiapkan ZIP…" : "Unduh arsip"}
      </button>
      <p role="status">{msg}</p>
      {error && <p role="alert">{error}</p>}
    </section>
  );
}
