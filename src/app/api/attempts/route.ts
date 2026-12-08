import { NextResponse } from "next/server";
import { z } from "zod";
import { apiApproved } from "@/lib/access";
import { getPublishedPackage, startAttempt } from "@/lib/exam";

const body = z.object({ slug: z.string() });

export async function POST(req: Request) {
  const { user, error } = await apiApproved();
  if (error) return error;
  const parsed = body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Permintaan tidak valid" }, { status: 400 });
  const pkg = await getPublishedPackage(parsed.data.slug);
  if (!pkg) return NextResponse.json({ error: "Paket tidak ditemukan" }, { status: 404 });
  const attempt = await startAttempt(user.id, pkg.id, pkg.durationMin);
  if (!attempt) return NextResponse.json({ error: "Gagal memulai sesi" }, { status: 500 });
  return NextResponse.json({ id: attempt.id, deadlineAt: attempt.deadlineAt });
}
