import { supabase } from "@/lib/supabase";
import { isAdmin } from "@/lib/adminSession";

const bucket = supabase.storage.from("music");
const formats = [
  "audio/mpeg",
  "audio/mp4",
  "audio/x-m4a",
  "audio/wav",
  "audio/x-wav",
  "audio/ogg",
  "audio/webm",
  "audio/aac",
];
function student(request: Request) {
  const id = new URL(request.url).searchParams.get("student");
  return id && /^\d{1,16}$/.test(id) && Number.isSafeInteger(Number(id))
    ? id
    : null;
}
function fail(error: string, status = 400) {
  return Response.json({ error }, { status });
}
function source(id: string, version: string) {
  return (
    bucket.getPublicUrl("voices/" + id + ".audio").data.publicUrl +
    "?v=" +
    encodeURIComponent(version)
  );
}
export async function GET(request: Request) {
  const id = student(request);
  if (!id) return fail("ID tidak valid");
  const { data, error } = await bucket.list("voices", {
    search: id + ".audio",
  });
  if (error) return fail("Daftar rekaman tidak bisa dimuat.", 502);
  const file = data.find((f) => f.name === id + ".audio");
  return Response.json(
    { url: file ? source(id, file.updated_at ?? "1") : null },
    { headers: { "Cache-Control": "no-store" } },
  );
}
export async function PUT(request: Request) {
  if (!(await isAdmin())) return fail("Masuk kembali ke admin.", 401);
  const id = student(request);
  if (!id) return fail("ID tidak valid");
  const type = request.headers.get("content-type")?.split(";")[0] || "";
  if (!formats.includes(type))
    return fail("Gunakan MP3, M4A, WAV, OGG, AAC atau WebM.");
  const limit = 4 * 1024 * 1024;
  if (Number(request.headers.get("content-length")) > limit)
    return fail("Maksimal 4 MB.", 413);
  const bytes = await request.arrayBuffer();
  if (!bytes.byteLength || bytes.byteLength > limit)
    return fail("File kosong atau lebih dari 4 MB.");
  const { data: profile, error: lookup } = await supabase
    .from("students")
    .select("id")
    .eq("id", id)
    .maybeSingle();
  if (lookup || !profile) return fail("Profil tidak ditemukan.", 404);
  const { error } = await bucket.upload("voices/" + id + ".audio", bytes, {
    contentType: type,
    upsert: true,
    cacheControl: "0",
  });
  if (error)
    return fail(
      "Tidak dapat menyimpan rekaman. Periksa izin unggah dan ganti di bucket music.",
      502,
    );
  return Response.json({ url: source(id, String(Date.now())) });
}
export async function DELETE(request: Request) {
  if (!(await isAdmin())) return fail("Masuk kembali ke admin.", 401);
  const id = student(request);
  if (!id) return fail("ID tidak valid");
  const { data, error } = await bucket.remove(["voices/" + id + ".audio"]);
  if (error || !data?.length)
    return fail(
      "Rekaman belum terhapus. Periksa izin hapus di bucket music.",
      502,
    );
  return Response.json({ url: null });
}
