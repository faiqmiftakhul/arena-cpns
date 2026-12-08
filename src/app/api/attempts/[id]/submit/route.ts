import { NextResponse } from "next/server";
import { apiUsable, canAccessPackage, noPackageAccess } from "@/lib/access";
import { finalizeAttempt, getAttemptWithPackage } from "@/lib/exam";

export async function POST(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { user, error } = await apiUsable();
  if (error) return error;
  const { id } = await params;
  const found = await getAttemptWithPackage(id, user.id);
  if (!found) return NextResponse.json({ error: "Sesi tidak ditemukan" }, { status: 404 });
  if (!canAccessPackage(user, found.pkg)) return noPackageAccess();
  const { attempt } = found;
  const expired = attempt.deadlineAt.getTime() < Date.now() - 5_000;
  const done = await finalizeAttempt(id, expired ? "expired" : "submitted");
  return NextResponse.json({ ok: true, status: done?.status });
}
