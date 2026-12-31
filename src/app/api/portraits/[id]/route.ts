import sharp from "sharp";
import { supabase } from "@/lib/supabase";

// Photos in the original roster are multi-megabyte data URLs. Only send
// the portrait being displayed, sized for a high-density profile view.
export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  if (!/^\d{1,16}$/.test(id)) return new Response(null, { status: 400 });
  const { data, error } = await supabase
    .from("students")
    .select("photo")
    .eq("id", id)
    .maybeSingle();
  if (error) return new Response(null, { status: 502 });
  const source: string = data?.photo || "";
  const comma = source.indexOf(",");
  if (
    !source.startsWith("data:image/") ||
    comma < 0 ||
    !source.slice(0, comma).endsWith(";base64")
  )
    return new Response(null, { status: 404 });
  try {
    const input = Buffer.from(source.slice(comma + 1), "base64");
    const credits = new URL(request.url).searchParams.get("view") === "credits";
    const photo = await sharp(input, { limitInputPixels: 40000000 })
      .rotate()
      .resize(credits ? 480 : 800, credits ? 560 : 960, {
        fit: "inside",
        withoutEnlargement: true,
      })
      .webp({ quality: credits ? 82 : 86 })
      .toBuffer();
    return new Response(new Uint8Array(photo), {
      headers: {
        "Content-Type": "image/webp",
        "Cache-Control":
          "public, max-age=300, s-maxage=600, stale-while-revalidate=120",
      },
    });
  } catch {
    return new Response(null, { status: 422 });
  }
}
