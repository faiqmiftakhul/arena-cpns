import "server-only";
import { eq } from "drizzle-orm";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { NextResponse } from "next/server";
import { db, schema } from "@/db";
import type { User } from "@/db/schema";
import { auth, isAdminEmail } from "./auth";

export type AccessState = "approved" | "pending" | "blocked" | "expired";

/** Status akses efektif. Selalu dibaca dari database agar pencabutan langsung berlaku. */
export function accessState(user: User): AccessState {
  if (user.role === "admin" || isAdminEmail(user.email)) return "approved";
  if (user.status === "blocked") return "blocked";
  if (user.status !== "approved") return "pending";
  if (user.accessExpiresAt && user.accessExpiresAt.getTime() < Date.now()) return "expired";
  return "approved";
}

/** Paket gratis: semua akun yang tidak diblokir. Paket berbayar: hanya akses aktif. */
export function canAccessPackage(user: User, pkg: { free: boolean }) {
  const state = accessState(user);
  return pkg.free ? state !== "blocked" : state === "approved";
}

export function isAdmin(user: User) {
  return user.role === "admin" || isAdminEmail(user.email);
}

/** Pengguna yang sedang login (dibaca ulang dari DB), atau null. */
export async function getViewer(): Promise<User | null> {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return null;
  const [user] = await db.select().from(schema.users).where(eq(schema.users.id, session.user.id));
  return user ?? null;
}

/** Untuk halaman: wajib login dan akses aktif. */
export async function requireApproved(): Promise<User> {
  const user = await getViewer();
  if (!user) redirect("/?masuk=1");
  if (accessState(user) !== "approved") redirect("/menunggu");
  return user;
}

/** Untuk halaman: wajib login dan tidak diblokir (akses ke paket diperiksa per paket). */
export async function requireUsable(): Promise<User> {
  const user = await getViewer();
  if (!user) redirect("/?masuk=1");
  if (accessState(user) === "blocked") redirect("/menunggu");
  return user;
}

export async function requireLogin(): Promise<User> {
  const user = await getViewer();
  if (!user) redirect("/?masuk=1");
  return user;
}

export async function requireAdmin(): Promise<User> {
  const user = await getViewer();
  if (!user) redirect("/?masuk=1");
  if (!isAdmin(user)) redirect("/");
  return user;
}

type ApiResult = { user: User; error?: never } | { user?: never; error: NextResponse };

/** Untuk API: kembalikan pengguna atau respons error 401/403. */
export async function apiApproved(): Promise<ApiResult> {
  const user = await getViewer();
  if (!user) return { error: NextResponse.json({ error: "Belum masuk" }, { status: 401 }) };
  if (accessState(user) !== "approved") {
    return { error: NextResponse.json({ error: "Akses belum aktif" }, { status: 403 }) };
  }
  return { user };
}

/** Untuk API: wajib login dan tidak diblokir. Akses ke paket diperiksa terpisah dengan canAccessPackage. */
export async function apiUsable(): Promise<ApiResult> {
  const user = await getViewer();
  if (!user) return { error: NextResponse.json({ error: "Belum masuk" }, { status: 401 }) };
  if (accessState(user) === "blocked") {
    return { error: NextResponse.json({ error: "Akses akun ini diblokir" }, { status: 403 }) };
  }
  return { user };
}

export const noPackageAccess = () =>
  NextResponse.json({ error: "Paket ini membutuhkan akses berbayar yang aktif" }, { status: 403 });

export async function apiLogin(): Promise<ApiResult> {
  const user = await getViewer();
  if (!user) return { error: NextResponse.json({ error: "Belum masuk" }, { status: 401 }) };
  return { user };
}

export async function apiAdmin(): Promise<ApiResult> {
  const user = await getViewer();
  if (!user) return { error: NextResponse.json({ error: "Belum masuk" }, { status: 401 }) };
  if (!isAdmin(user)) return { error: NextResponse.json({ error: "Khusus admin" }, { status: 403 }) };
  return { user };
}
