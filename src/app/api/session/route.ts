import { cookies } from "next/headers";
import {
  adminSecret,
  isAdmin,
  lifetime,
  same,
  sessionName,
  sign,
} from "@/lib/adminSession";

export async function POST(request: Request) {
  const secret = adminSecret();
  const body = await request.json().catch(() => null);
  if (
    !secret ||
    typeof body?.password !== "string" ||
    !same(body.password, secret)
  )
    return new Response(null, { status: 401 });
  const expiry = String(Date.now() + lifetime * 1000);
  (await cookies()).set(sessionName, expiry + "." + sign(expiry), {
    httpOnly: true,
    sameSite: "strict",
    secure: new URL(request.url).protocol === "https:",
    path: "/",
    maxAge: lifetime,
  });
  return new Response(null, { status: 204 });
}
export async function GET() {
  return new Response(null, {
    status: (await isAdmin()) ? 204 : 401,
    headers: { "Cache-Control": "no-store" },
  });
}
export async function DELETE() {
  (await cookies()).delete(sessionName);
  return new Response(null, { status: 204 });
}
