import { NextResponse } from "next/server";
import { z } from "zod";
import { apiUsable, canAccessPackage, noPackageAccess } from "@/lib/access";
import { getAttemptWithPackage, saveAnswers } from "@/lib/exam";

const body = z.object({
  answers: z
    .array(
      z.object({
        questionId: z.number().int().positive(),
        optionId: z.number().int().positive().nullable(),
        flagged: z.boolean(),
      }),
    )
    .max(110),
});

export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { user, error } = await apiUsable();
  if (error) return error;
  const { id } = await params;
  const found = await getAttemptWithPackage(id, user.id);
  if (!found) return NextResponse.json({ error: "Sesi tidak ditemukan" }, { status: 404 });
  if (!canAccessPackage(user, found.pkg)) return noPackageAccess();
  const parsed = body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Permintaan tidak valid" }, { status: 400 });
  const res = await saveAnswers(id, user.id, parsed.data.answers);
  if (!res.ok) return NextResponse.json({ error: res.error, closed: res.closed ?? false }, { status: res.status });
  return NextResponse.json({ ok: true, serverNow: Date.now() });
}
