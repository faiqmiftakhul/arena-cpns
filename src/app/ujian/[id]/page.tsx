import { eq } from "drizzle-orm";
import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { db, schema } from "@/db";
import { requireApproved } from "@/lib/access";
import { finalizeAttempt, getAttemptForUser, getExamQuestions, getSavedAnswers } from "@/lib/exam";
import { nowMs } from "@/lib/time";
import { ExamClient } from "./ExamClient";

export const metadata: Metadata = { title: "Ruang ujian" };

export default async function ExamPage({ params }: PageProps<"/ujian/[id]">) {
  const user = await requireApproved();
  const { id } = await params;
  const attempt = await getAttemptForUser(id, user.id);
  if (!attempt) notFound();
  if (attempt.status !== "in_progress") redirect(`/hasil/${attempt.id}`);
  if (attempt.deadlineAt.getTime() + 5_000 < nowMs()) {
    await finalizeAttempt(attempt.id, "expired");
    redirect(`/hasil/${attempt.id}`);
  }

  const [pkg] = await db.select().from(schema.packages).where(eq(schema.packages.id, attempt.packageId));
  const [questions, saved] = await Promise.all([getExamQuestions(attempt.packageId), getSavedAnswers(attempt.id)]);

  return (
    <ExamClient
      attemptId={attempt.id}
      packageSlug={pkg.slug}
      packageTitle={pkg.title}
      deadlineAt={attempt.deadlineAt.getTime()}
      serverNow={nowMs()}
      questions={questions}
      saved={saved}
    />
  );
}
