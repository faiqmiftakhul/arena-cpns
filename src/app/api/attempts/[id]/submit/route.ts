import { NextResponse } from "next/server";
import { apiApproved } from "@/lib/access";
import { finalizeAttempt, getAttemptForUser } from "@/lib/exam";

export async function POST(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { user, error } = await apiApproved();
  if (error) return error;
  const { id } = await params;
  const attempt = await getAttemptForUser(id, user.id);
  if (!attempt) return NextResponse.json({ error: "Sesi tidak ditemukan" }, { status: 404 });
  const expired = attempt.deadlineAt.getTime() < Date.now() - 5_000;
  const done = await finalizeAttempt(id, expired ? "expired" : "submitted");
  return NextResponse.json({ ok: true, status: done?.status });
}
