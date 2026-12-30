import { Zip, ZipPassThrough, strToU8 } from "fflate";
import { supabase } from "@/lib/supabase";

// Store compressed media as-is. Append one object at a time so we can
// release its input buffer before requesting the next one.
export async function downloadArchive(progress: (s: string) => void) {
  const auth = await fetch("/api/session", { cache: "no-store" });
  if (!auth.ok) throw Error("Masuk kembali ke admin.");
  const chunks: BlobPart[] = [];
  const missing: string[] = [];
  const zip = new Zip((err, chunk) => {
    if (err) throw err;
    chunks.push(new Uint8Array(chunk));
  });
  function add(name: string, bytes: Uint8Array) {
    const entry = new ZipPassThrough(name);
    zip.add(entry);
    entry.push(bytes, true);
  }
  for (const table of [
    "students",
    "memories",
    "gallery",
    "timeline",
    "projects",
    "songs",
    "games",
  ]) {
    progress("Membaca " + table + "…");
    const rows = [];
    for (let start = 0; ; start += 100) {
      const { data, error } = await supabase
        .from(table)
        .select("*")
        .order("id")
        .range(start, start + 99);
      if (error) throw Error("Gagal membaca " + table + ". Coba lagi.");
      rows.push(...data);
      if (data.length < 100) break;
    }
    add("data/" + table + ".json", strToU8(JSON.stringify(rows, null, 2)));
    if (table === "students")
      for (const row of rows) {
        const src = String(row.photo);
        const match = src.match(/^data:image\/(\w+);base64,/);
        if (match)
          add(
            "profil/" + row.id + "." + match[1],
            Uint8Array.from(atob(src.slice(match[0].length)), (c) =>
              c.charCodeAt(0),
            ),
          );
      }
  }
  for (const name of ["background.jpeg", "LAST-BELL.mp3"]) {
    try {
      const r = await fetch("/" + name);
      if (!r.ok) throw Error();
      add(name, new Uint8Array(await r.arrayBuffer()));
    } catch {
      missing.push(name);
    }
  }
  const folders = [
    ["gallery", ""],
    ["music", "voices"],
    ["projects", ""],
    ["games", ""],
  ];
  while (folders.length) {
    const [bucket, path] = folders.shift()!;
    const storage = supabase.storage.from(bucket);
    for (let offset = 0; ; offset += 100) {
      const list = await storage.list(path, {
        limit: 100,
        offset,
        sortBy: { column: "name", order: "asc" },
      });
      if (list.error) {
        missing.push(bucket + "/" + path + "/*");
        break;
      }
      for (const obj of list.data) {
        if (/[/\\:]/.test(obj.name) || [".", ".."].includes(obj.name)) continue;
        const key = path ? path + "/" + obj.name : obj.name;
        if (!obj.id) {
          folders.push([bucket, key]);
          continue;
        }
        const filename = bucket + "/" + key;
        progress("Menyalin " + filename);
        try {
          const { data, error } = await storage.download(key);
          if (error) throw error;
          add(filename, new Uint8Array(await data.arrayBuffer()));
        } catch {
          missing.push(filename);
        }
      }
      if (list.data.length < 100) break;
    }
  }
  add(
    "laporan.txt",
    strToU8(
      [
        "Nexuz Unity",
        new Date().toISOString(),
        "Data JSON dan berkas asli. Musik di luar Last Bell disimpan sebagai tautan di songs.json.",
        missing.length ? "Gagal disalin:" : "Selesai.",
        ...missing,
      ].join("\n"),
    ),
  );
  zip.end();
  const url = URL.createObjectURL(
    new Blob(chunks, { type: "application/zip" }),
  );
  const a = document.createElement("a");
  a.href = url;
  a.download = "Nexuz-" + new Date().toISOString().slice(0, 10) + ".zip";
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
  return missing.length;
}
