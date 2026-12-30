import { isAdmin } from "@/lib/adminSession";
import { supabase } from "@/lib/supabase";
import sharp from "sharp";

const gallery = supabase.storage.from("gallery");
const directory = "last-bell";
function file(request: Request) {
  const name = new URL(request.url).searchParams.get("frame");
  return name === "first" || name === "last"
    ? directory + "/" + name + ".webp"
    : null;
}
function fail(error: string, status = 400) {
  return Response.json({ error }, { status });
}
export async function GET() {
  const { data, error } = await gallery.list(directory);
  if (error) return fail("Foto penutup belum bisa dimuat.", 502);
  const frames: Record<string, string> = {};
  for (const frame of ["first", "last"]) {
    const entry = data.find((f) => f.name === frame + ".webp");
    if (entry)
      frames[frame] =
        gallery.getPublicUrl(directory + "/" + entry.name).data.publicUrl +
        "?v=" +
        encodeURIComponent(entry.updated_at || entry.id || "1");
  }
  return Response.json(frames, { headers: { "Cache-Control": "no-store" } });
}
export async function PUT(request: Request) {
  if (!(await isAdmin())) return fail("Masuk kembali ke admin.", 401);
  const path = file(request);
  if (!path) return fail("Pilih foto awal atau akhir.");
  const max = 4 * 1024 * 1024;
  if (Number(request.headers.get("content-length")) > max)
    return fail("Foto maksimal 4 MB.", 413);
  const bytes = await request.arrayBuffer();
  if (!bytes.byteLength || bytes.byteLength > max)
    return fail("Foto kosong atau lebih dari 4 MB.", 413);
  let photo: Buffer;
  try {
    const img = sharp(Buffer.from(bytes), { limitInputPixels: 40000000 });
    const meta = await img.metadata();
    if (!["jpeg", "png", "webp"].includes(meta.format))
      return fail("Gunakan JPG, PNG, atau WebP.");
    photo = await img
      .rotate()
      .resize(2048, 2048, { fit: "inside", withoutEnlargement: true })
      .webp({ quality: 89 })
      .toBuffer();
  } catch {
    return fail("Foto tidak terbaca. Coba foto lain.");
  }
  const { error } = await gallery.upload(path, photo, {
    contentType: "image/webp",
    upsert: true,
    cacheControl: "0",
  });
  if (error)
    return fail(
      "Foto belum tersimpan. Periksa izin unggah dan ganti di bucket gallery.",
      502,
    );
  return GET();
}
export async function DELETE(request: Request) {
  if (!(await isAdmin())) return fail("Masuk kembali ke admin.", 401);
  const path = file(request);
  if (!path) return fail("Foto tidak valid.");
  const { error, data } = await gallery.remove([path]);
  if (error || !data?.length) return fail("Foto belum bisa dihapus.", 502);
  return GET();
}
