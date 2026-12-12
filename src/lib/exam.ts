import "server-only";
import { and, asc, eq, inArray, lt, sql } from "drizzle-orm";
import { db, schema } from "@/db";
import { isPassed, rulesFor, type Subtest } from "./skd";

const GRACE_MS = 5_000; // toleransi latensi jaringan saat menyimpan jawaban terakhir

export async function getPublishedPackage(slug: string) {
  const [pkg] = await db
    .select()
    .from(schema.packages)
    .where(and(eq(schema.packages.slug, slug), eq(schema.packages.status, "published")));
  return pkg ?? null;
}

/** Paket terbit; paket gratis ditampilkan lebih dulu. */
export async function listPublishedPackages() {
  return db
    .select()
    .from(schema.packages)
    .where(eq(schema.packages.status, "published"))
    .orderBy(sql`${schema.packages.free} desc`, asc(schema.packages.id));
}

export async function getActiveAttempt(userId: string, packageId?: number) {
  const conds = [eq(schema.attempts.userId, userId), eq(schema.attempts.status, "in_progress")];
  if (packageId) conds.push(eq(schema.attempts.packageId, packageId));
  const [a] = await db.select().from(schema.attempts).where(and(...conds));
  if (!a) return null;
  if (a.deadlineAt.getTime() + GRACE_MS < Date.now()) {
    await finalizeAttempt(a.id, "expired");
    return null;
  }
  return a;
}

/** Mulai sesi baru, atau kembalikan sesi yang masih berjalan. */
export async function startAttempt(userId: string, packageId: number, durationMin: number) {
  const existing = await getActiveAttempt(userId, packageId);
  if (existing) return existing;
  const deadlineAt = new Date(Date.now() + durationMin * 60_000);
  const [created] = await db
    .insert(schema.attempts)
    .values({ userId, packageId, deadlineAt })
    .onConflictDoNothing()
    .returning();
  // Bila dua tab menekan "Mulai" bersamaan, indeks unik mencegah sesi ganda.
  return created ?? (await getActiveAttempt(userId, packageId));
}

/** Sesi milik pengguna beserta paketnya (untuk memeriksa hak akses paket). */
export async function getAttemptWithPackage(attemptId: string, userId: string) {
  const attempt = await getAttemptForUser(attemptId, userId);
  if (!attempt) return null;
  const [pkg] = await db.select().from(schema.packages).where(eq(schema.packages.id, attempt.packageId));
  return { attempt, pkg };
}

export async function getPackageBySlug(slug: string) {
  const [pkg] = await db.select().from(schema.packages).where(eq(schema.packages.slug, slug));
  return pkg ?? null;
}

/** userId null: tanpa pemeriksaan pemilik. Hanya untuk admin. */
export async function getAttemptForUser(attemptId: string, userId: string | null) {
  if (!/^[0-9a-f-]{36}$/i.test(attemptId)) return null;
  const [a] = await db
    .select()
    .from(schema.attempts)
    .where(
      userId === null
        ? eq(schema.attempts.id, attemptId)
        : and(eq(schema.attempts.id, attemptId), eq(schema.attempts.userId, userId)),
    );
  return a ?? null;
}

/** Soal dan opsi TANPA kunci, bobot, maupun pembahasan. Aman dikirim ke browser. */
export async function getExamQuestions(packageId: number) {
  const qs = await db
    .select({
      id: schema.questions.id,
      number: schema.questions.number,
      subtest: schema.questions.subtest,
      body: schema.questions.body,
      image: schema.questions.image,
    })
    .from(schema.questions)
    .where(eq(schema.questions.packageId, packageId))
    .orderBy(asc(schema.questions.number));
  const ids = qs.map((q) => q.id);
  const opts = ids.length
    ? await db
        .select({
          id: schema.options.id,
          questionId: schema.options.questionId,
          label: schema.options.label,
          body: schema.options.body,
          image: schema.options.image,
        })
        .from(schema.options)
        .where(inArray(schema.options.questionId, ids))
        .orderBy(asc(schema.options.questionId), asc(schema.options.label))
    : [];
  return qs.map((q) => ({
    ...q,
    subtest: q.subtest as Subtest,
    options: opts
      .filter((o) => o.questionId === q.id)
      .map((o) => ({ id: o.id, label: o.label, body: o.body, image: o.image })),
  }));
}

export async function getSavedAnswers(attemptId: string) {
  return db
    .select({
      questionId: schema.answers.questionId,
      optionId: schema.answers.optionId,
      flagged: schema.answers.flagged,
    })
    .from(schema.answers)
    .where(eq(schema.answers.attemptId, attemptId));
}

export type AnswerInput = { questionId: number; optionId: number | null; flagged: boolean };

export type SaveResult =
  | { ok: true }
  | { ok: false; status: number; error: string; closed?: boolean };

export async function saveAnswers(attemptId: string, userId: string, items: AnswerInput[]): Promise<SaveResult> {
  const attempt = await getAttemptForUser(attemptId, userId);
  if (!attempt) return { ok: false, status: 404, error: "Sesi tidak ditemukan" };
  if (attempt.status !== "in_progress") return { ok: false, status: 409, error: "Sesi sudah selesai", closed: true };
  if (attempt.deadlineAt.getTime() + GRACE_MS < Date.now()) {
    await finalizeAttempt(attempt.id, "expired");
    return { ok: false, status: 409, error: "Waktu habis", closed: true };
  }
  if (!items.length) return { ok: true };

  // Pastikan setiap opsi memang milik soalnya dan soalnya milik paket sesi ini.
  const qIds = [...new Set(items.map((i) => i.questionId))];
  const validQs = await db
    .select({ id: schema.questions.id })
    .from(schema.questions)
    .where(and(inArray(schema.questions.id, qIds), eq(schema.questions.packageId, attempt.packageId)));
  const validQSet = new Set(validQs.map((q) => q.id));
  const optIds = items.map((i) => i.optionId).filter((x): x is number => x !== null);
  const validOpts = optIds.length
    ? await db
        .select({ id: schema.options.id, questionId: schema.options.questionId })
        .from(schema.options)
        .where(inArray(schema.options.id, optIds))
    : [];
  const optOwner = new Map(validOpts.map((o) => [o.id, o.questionId]));

  const rows = [];
  for (const i of items) {
    if (!validQSet.has(i.questionId)) return { ok: false, status: 400, error: `Soal ${i.questionId} tidak valid` };
    if (i.optionId !== null && optOwner.get(i.optionId) !== i.questionId) {
      return { ok: false, status: 400, error: `Opsi ${i.optionId} tidak valid` };
    }
    rows.push({ attemptId, questionId: i.questionId, optionId: i.optionId, flagged: i.flagged, updatedAt: new Date() });
  }
  await db
    .insert(schema.answers)
    .values(rows)
    .onConflictDoUpdate({
      target: [schema.answers.attemptId, schema.answers.questionId],
      set: {
        optionId: sql`excluded.option_id`,
        flagged: sql`excluded.flagged`,
        updatedAt: sql`excluded.updated_at`,
      },
    });
  return { ok: true };
}

/** Hitung skor dan tutup sesi. Aman dipanggil berulang (idempoten). */
export async function finalizeAttempt(attemptId: string, finalStatus: "submitted" | "expired") {
  return db.transaction(async (tx) => {
    const [a] = await tx
      .select()
      .from(schema.attempts)
      .where(eq(schema.attempts.id, attemptId))
      .for("update");
    if (!a || a.status !== "in_progress") return a;
    const [pkg] = await tx
      .select({ type: schema.packages.type })
      .from(schema.packages)
      .where(eq(schema.packages.id, a.packageId));

    const rows = await tx
      .select({
        subtest: schema.questions.subtest,
        isCorrect: schema.options.isCorrect,
        score: schema.options.score,
      })
      .from(schema.answers)
      .innerJoin(schema.questions, eq(schema.answers.questionId, schema.questions.id))
      .innerJoin(schema.options, eq(schema.answers.optionId, schema.options.id))
      .where(eq(schema.answers.attemptId, attemptId));

    const s = { TWK: 0, TIU: 0, TKP: 0 };
    for (const r of rows) {
      if (r.subtest === "TKP") s.TKP += r.score ?? 0;
      else if (r.isCorrect) s[r.subtest as "TWK" | "TIU"] += 5;
    }
    const [updated] = await tx
      .update(schema.attempts)
      .set({
        status: finalStatus,
        submittedAt: finalStatus === "submitted" ? new Date() : a.deadlineAt,
        scoreTwk: s.TWK,
        scoreTiu: s.TIU,
        scoreTkp: s.TKP,
        total: s.TWK + s.TIU + s.TKP,
        passed: isPassed(s, rulesFor(pkg?.type ?? "SKD")),
      })
      .where(eq(schema.attempts.id, attemptId))
      .returning();
    return updated;
  });
}

/** Dipanggil berkala: tutup semua sesi yang lewat batas waktu. */
export async function finalizeExpiredAttempts() {
  const expired = await db
    .select({ id: schema.attempts.id })
    .from(schema.attempts)
    .where(
      and(
        eq(schema.attempts.status, "in_progress"),
        lt(schema.attempts.deadlineAt, new Date(Date.now() - GRACE_MS)),
      ),
    );
  for (const e of expired) await finalizeAttempt(e.id, "expired");
  return expired.length;
}

/** Hentikan sesi berjalan milik pengguna yang aksesnya dicabut (tidak dinilai). */
export async function cancelActiveAttempts(userId: string) {
  await db
    .update(schema.attempts)
    .set({ status: "cancelled", submittedAt: new Date() })
    .where(and(eq(schema.attempts.userId, userId), eq(schema.attempts.status, "in_progress")));
}

/** Data lengkap untuk halaman hasil, termasuk kunci dan pembahasan. Hanya untuk sesi selesai. */
/** userId null: hasil milik siapa pun. Hanya untuk admin. */
export async function getResult(attemptId: string, userId: string | null) {
  const attempt = await getAttemptForUser(attemptId, userId);
  if (!attempt || (attempt.status !== "submitted" && attempt.status !== "expired")) return null;
  const [pkg] = await db.select().from(schema.packages).where(eq(schema.packages.id, attempt.packageId));
  const qs = await db
    .select()
    .from(schema.questions)
    .where(eq(schema.questions.packageId, attempt.packageId))
    .orderBy(asc(schema.questions.number));
  const opts = await db
    .select()
    .from(schema.options)
    .where(inArray(schema.options.questionId, qs.map((q) => q.id)))
    .orderBy(asc(schema.options.label));
  const ans = await getSavedAnswers(attemptId);
  const ansMap = new Map(ans.map((a) => [a.questionId, a]));
  return {
    attempt,
    pkg,
    questions: qs.map((q) => {
      const a = ansMap.get(q.id);
      const qOpts = opts.filter((o) => o.questionId === q.id);
      const chosen = qOpts.find((o) => o.id === a?.optionId) ?? null;
      const points =
        chosen === null ? 0 : q.subtest === "TKP" ? (chosen.score ?? 0) : chosen.isCorrect ? 5 : 0;
      return {
        id: q.id,
        number: q.number,
        subtest: q.subtest as Subtest,
        subtopic: q.subtopic,
        body: q.body,
        image: q.image,
        explanation: q.explanation,
        source: q.source,
        flagged: a?.flagged ?? false,
        chosenLabel: chosen?.label ?? null,
        points,
        options: qOpts.map((o) => ({
          label: o.label,
          body: o.body,
          image: o.image,
          isCorrect: o.isCorrect,
          score: o.score,
        })),
      };
    }),
  };
}

export async function listAttempts(userId: string) {
  return db
    .select({
      id: schema.attempts.id,
      status: schema.attempts.status,
      startedAt: schema.attempts.startedAt,
      submittedAt: schema.attempts.submittedAt,
      scoreTwk: schema.attempts.scoreTwk,
      scoreTiu: schema.attempts.scoreTiu,
      scoreTkp: schema.attempts.scoreTkp,
      total: schema.attempts.total,
      passed: schema.attempts.passed,
      packageTitle: schema.packages.title,
      packageType: schema.packages.type,
    })
    .from(schema.attempts)
    .innerJoin(schema.packages, eq(schema.attempts.packageId, schema.packages.id))
    .where(eq(schema.attempts.userId, userId))
    .orderBy(sql`${schema.attempts.startedAt} desc`);
}
