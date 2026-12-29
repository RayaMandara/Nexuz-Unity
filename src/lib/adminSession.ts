import "server-only";
import { cookies } from "next/headers";
import { createHmac, timingSafeEqual } from "node:crypto";

export const sessionName = "nx-admin";
export const lifetime = 86400;
export function adminSecret() {
  // Existing deployments can migrate to ADMIN_PASSWORD without downtime.
  const env = process.env;
  return env.ADMIN_PASSWORD || env.NEXT_PUBLIC_ADMIN_PASSWORD;
}
export function sign(expiry: string) {
  return createHmac("sha256", adminSecret()!)
    .update("nx-session:" + expiry)
    .digest("hex");
}
export function same(a: string, b: string) {
  const x = Buffer.from(a),
    y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}
export async function isAdmin() {
  const [expiry, signature] = (
    (await cookies()).get(sessionName)?.value || ""
  ).split(".");
  return !!(
    adminSecret() &&
    signature &&
    Number(expiry) > Date.now() &&
    same(sign(expiry), signature)
  );
}
