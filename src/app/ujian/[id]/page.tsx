import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { canAccessPackage, requireUsable } from "@/lib/access";
import { finalizeAttempt, getAttemptWithPackage, getExamQuestions, getSavedAnswers } from "@/lib/exam";
import { nowMs } from "@/lib/time";
import { ExamClient } from "./ExamClient";

export const metadata: Metadata = { title: "Ruang ujian" };

export default async function ExamPage({ params }: PageProps<"/ujian/[id]">) {
  const user = await requireUsable();
  const { id } = await params;
  const found = await getAttemptWithPackage(id, user.id);
  if (!found) notFound();
  const { attempt, pkg } = found;
  if (!canAccessPackage(user, pkg)) redirect("/menunggu");
  if (attempt.status !== "in_progress") redirect(`/hasil/${attempt.id}`);
  if (attempt.deadlineAt.getTime() + 5_000 < nowMs()) {
    await finalizeAttempt(attempt.id, "expired");
    redirect(`/hasil/${attempt.id}`);
  }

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
