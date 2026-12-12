import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { SiteFooter, SiteHeader } from "@/components/SiteHeader";
import { eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { accessState, canAccessPackage, isAdmin, requireUsable } from "@/lib/access";
import { getAttemptForUser, getResult } from "@/lib/exam";
import { rulesFor, SPECIAL_THRESHOLDS, SUBTESTS, SUBTOPICS } from "@/lib/skd";
import { Review } from "./Review";

export const metadata: Metadata = { title: "Hasil try out" };

const fmtDate = (d: Date) =>
  d.toLocaleString("id-ID", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Jakarta" }) + " WIB";

export default async function ResultPage({ params }: PageProps<"/hasil/[id]">) {
  const user = await requireUsable();
  const { id } = await params;
  const admin = isAdmin(user);
  // Admin boleh membuka hasil milik pengguna mana pun (dari Admin → Pengguna).
  const data = await getResult(id, admin ? null : user.id);
  if (!data) {
    const a = await getAttemptForUser(id, user.id);
    if (a?.status === "in_progress") redirect(`/ujian/${id}`);
    notFound();
  }
  const { attempt, pkg, questions } = data;
  const owner =
    attempt.userId === user.id
      ? null
      : (await db.select().from(schema.users).where(eq(schema.users.id, attempt.userId)))[0];
  if (!owner && !canAccessPackage(user, pkg)) redirect("/menunggu");
  const rules = rulesFor(pkg.type);
  const isMini = pkg.type === "MINI";
  const hasFullAccess = accessState(user) === "approved";
  const scores = { TWK: attempt.scoreTwk ?? 0, TIU: attempt.scoreTiu ?? 0, TKP: attempt.scoreTkp ?? 0 };
  const total = attempt.total ?? 0;

  const stats = SUBTESTS.map((st) => {
    const qs = questions.filter((q) => q.subtest === st);
    const answered = qs.filter((q) => q.chosenLabel);
    const correct = qs.filter((q) => q.points === 5 && st !== "TKP").length;
    return {
      st,
      answered: answered.length,
      correct,
      wrong: st === "TKP" ? 0 : answered.length - correct,
      empty: qs.length - answered.length,
      avg: st === "TKP" && answered.length ? (scores.TKP / answered.length).toFixed(2) : null,
    };
  });

  const subtopics = Object.entries(SUBTOPICS)
    .map(([key, meta]) => {
      const qs = questions.filter((q) => q.subtopic === key);
      const got = qs.reduce((s, q) => s + q.points, 0);
      const max = qs.length * 5;
      return { key, ...meta, got, max, pct: max ? Math.round((got / max) * 100) : 0 };
    })
    .filter((t) => t.max > 0);

  const durationMin = attempt.submittedAt
    ? Math.round((attempt.submittedAt.getTime() - attempt.startedAt.getTime()) / 60_000)
    : null;

  return (
    <>
      <SiteHeader user={user} />
      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-8">
        {owner && (
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-brand/30 bg-brand-tint px-4 py-3 text-sm">
            <span>
              Tampilan admin: hasil milik <b>{owner.name}</b> ({owner.email})
            </span>
            <Link href={`/admin/pengguna/${owner.id}`} className="font-medium text-brand hover:underline">
              ‹ Riwayat pengguna
            </Link>
          </div>
        )}
        <p className="text-sm text-slate">
          {pkg.title} · {fmtDate(attempt.startedAt)}
          {durationMin !== null && ` · ${durationMin} menit`}
          {attempt.status === "expired" && " · dikumpulkan otomatis saat waktu habis"}
        </p>

        <section
          className={`mt-3 rounded-lg border p-5 ${attempt.passed ? "border-green/30 bg-greens" : "border-danger-line bg-danger-bg"}`}
        >
          <p className={`text-sm font-semibold ${attempt.passed ? "text-green" : "text-danger"}`}>
            {attempt.passed ? "Memenuhi Ambang Batas" : "Belum Memenuhi Ambang Batas"}
          </p>
          <p className="tabular mt-1 font-mono text-4xl font-semibold">
            {total}
            <span className="text-lg text-slate"> / {rules.maxTotal}</span>
          </p>
          {!attempt.passed && (
            <ul className="mt-2 text-sm text-ink">
              {SUBTESTS.filter((st) => scores[st] < rules.subtests[st].threshold).map((st) => (
                <li key={st}>
                  {st} kurang {rules.subtests[st].threshold - scores[st]} poin dari ambang{" "}
                  {rules.subtests[st].threshold}.
                </li>
              ))}
            </ul>
          )}
          {isMini && (
            <p className="mt-2 text-xs text-slate">
              Ambang batas mini try out disesuaikan secara proporsional dari ketentuan SKD, jadi hasil ini hanya
              perkiraan.
            </p>
          )}
        </section>

        {isMini && !hasFullAccess && !owner && (
          <section className="mt-4 flex flex-wrap items-center justify-between gap-4 rounded-lg border border-brand/30 bg-brand-tint p-5">
            <div className="max-w-xl">
              <h2 className="font-semibold text-brand">Siap mencoba SKD lengkap?</h2>
              <p className="mt-1 text-sm text-ink">
                110 soal, 100 menit, ambang batas resmi KepmenPANRB 674/2026, plus pembahasan setiap soal seperti di
                atas.
              </p>
            </div>
            <Link href="/menunggu" className="btn-primary">
              Aktifkan akses penuh
            </Link>
          </section>
        )}

        <section className="mt-4 grid gap-3 sm:grid-cols-3">
          {stats.map((s) => {
            const r = rules.subtests[s.st];
            const ok = scores[s.st] >= r.threshold;
            return (
              <div key={s.st} className="card p-4">
                <div className="flex items-center justify-between">
                  <h2 className="font-semibold">{s.st}</h2>
                  <span className={`chip ${ok ? "bg-greens text-green" : "bg-danger-bg text-danger"}`}>
                    {ok ? "Lulus" : "Belum"}
                  </span>
                </div>
                <p className="tabular mt-2 font-mono text-2xl font-semibold">
                  {scores[s.st]}
                  <span className="text-sm text-slate"> / {r.max}</span>
                </p>
                <p className="text-xs text-slate">Ambang batas {r.threshold}</p>
                <p className="tabular mt-3 text-sm text-grey">
                  {s.st === "TKP"
                    ? `Dijawab ${s.answered}, kosong ${s.empty}, rata-rata bobot ${s.avg ?? "–"}`
                    : `Benar ${s.correct}, salah ${s.wrong}, kosong ${s.empty}`}
                </p>
              </div>
            );
          })}
        </section>

        <section className="card mt-4 p-5">
          <h2 className="font-semibold">Skor per sub-materi</h2>
          <ul className="mt-4 space-y-3">
            {subtopics.map((t) => (
              <li key={t.key}>
                <div className="flex justify-between gap-3 text-sm">
                  <span>
                    <span className="mr-2 text-xs font-semibold text-slate">{t.subtest}</span>
                    {t.label}
                  </span>
                  <span className="tabular text-grey">
                    {t.got}/{t.max}
                  </span>
                </div>
                <div className="mt-1 h-2 rounded-full bg-line-soft" aria-hidden>
                  <div
                    className={`h-2 rounded-full ${t.pct >= 70 ? "bg-green" : t.pct >= 50 ? "bg-brand" : "bg-diamati"}`}
                    style={{ width: `${t.pct}%` }}
                  />
                </div>
              </li>
            ))}
          </ul>
        </section>

        <Review questions={questions} slug={pkg.slug} />

        {!isMini && (
          <section className="mt-4 rounded-lg border border-line bg-card p-4 text-sm text-grey">
            <h2 className="font-semibold text-ink">Catatan ambang batas kebutuhan khusus</h2>
            <ul className="mt-2 list-disc space-y-1 pl-5">
              {SPECIAL_THRESHOLDS.map((t) => (
                <li key={t.label}>
                  {t.label}: total SKD minimal {t.total} dan TIU minimal {t.tiu}
                  {total >= t.total && scores.TIU >= t.tiu ? " (terpenuhi)" : ""}.
                </li>
              ))}
              <li>Olahragawan berprestasi: nilai terendah pelamar pada formasi tersebut.</li>
            </ul>
          </section>
        )}

        <div className="mt-6 flex flex-wrap gap-2">
          {owner ? (
            <Link href={`/admin/pengguna/${owner.id}`} className="btn-secondary">
              Kembali ke riwayat pengguna
            </Link>
          ) : (
            <>
              <Link href={`/paket/${pkg.slug}`} className="btn-primary">
                Kerjakan lagi
              </Link>
              <Link href="/riwayat" className="btn-secondary">
                Riwayat
              </Link>
            </>
          )}
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
