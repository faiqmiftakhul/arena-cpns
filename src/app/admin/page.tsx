import { and, avg, count, eq, gte, inArray, sql, sum } from "drizzle-orm";
import type { Metadata } from "next";
import { db, schema } from "@/db";
import { rupiah } from "@/lib/payment";

export const metadata: Metadata = { title: "Admin" };

export default async function AdminDashboard() {
  const monthStart = new Date();
  monthStart.setDate(1);
  monthStart.setHours(0, 0, 0, 0);

  const [[users], [approved], [started], [finished], [scores], [income], hardest] = await Promise.all([
    db.select({ n: count() }).from(schema.users),
    db.select({ n: count() }).from(schema.users).where(eq(schema.users.status, "approved")),
    db.select({ n: count() }).from(schema.attempts),
    db.select({ n: count() }).from(schema.attempts).where(inArray(schema.attempts.status, ["submitted", "expired"])),
    db
      .select({ twk: avg(schema.attempts.scoreTwk), tiu: avg(schema.attempts.scoreTiu), tkp: avg(schema.attempts.scoreTkp), total: avg(schema.attempts.total) })
      .from(schema.attempts)
      .where(inArray(schema.attempts.status, ["submitted", "expired"])),
    db
      .select({ n: count(), total: sum(schema.payments.totalDue) })
      .from(schema.payments)
      .where(and(eq(schema.payments.status, "verified"), gte(schema.payments.verifiedAt, monthStart))),
    db.execute<{ number: number; subtest: string; answered: number; correct: number }>(sql`
      select q.number, q.subtest, count(a.option_id)::int as answered,
             count(*) filter (where o.is_correct)::int as correct
      from answers a
      join questions q on q.id = a.question_id
      join options o on o.id = a.option_id
      join attempts t on t.id = a.attempt_id and t.status in ('submitted','expired')
      where q.subtest <> 'TKP'
      group by q.number, q.subtest
      having count(a.option_id) >= 3
      order by (count(*) filter (where o.is_correct))::float / count(a.option_id) asc
      limit 10`),
  ]);

  const r = (v: string | null) => (v === null ? "–" : Number(v).toFixed(1));
  const cards = [
    { label: "Pengguna", value: users.n, sub: `${approved.n} aktif` },
    { label: "Percobaan", value: started.n, sub: `${finished.n} selesai` },
    { label: "Tingkat penyelesaian", value: started.n ? `${Math.round((finished.n / started.n) * 100)}%` : "–", sub: "selesai ÷ dimulai" },
    { label: "Pemasukan bulan ini", value: rupiah(Number(income.total ?? 0)), sub: `${income.n} pembayaran terverifikasi` },
  ];

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Dasbor</h1>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((c) => (
          <div key={c.label} className="card p-4">
            <p className="text-sm text-grey">{c.label}</p>
            <p className="tabular mt-1 font-mono text-2xl font-semibold">{c.value}</p>
            <p className="text-xs text-slate">{c.sub}</p>
          </div>
        ))}
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <section className="card p-4">
          <h2 className="font-semibold">Rata-rata skor</h2>
          <dl className="tabular mt-3 grid grid-cols-4 gap-2 text-center">
            {[
              ["TWK", scores.twk],
              ["TIU", scores.tiu],
              ["TKP", scores.tkp],
              ["Total", scores.total],
            ].map(([k, v]) => (
              <div key={k} className="rounded-md bg-bg p-2">
                <dt className="text-xs text-grey">{k}</dt>
                <dd className="font-mono text-lg">{r(v)}</dd>
              </div>
            ))}
          </dl>
        </section>
        <section className="card p-4">
          <h2 className="font-semibold">Soal dengan tingkat benar terendah</h2>
          {hardest.rows.length ? (
            <ul className="tabular mt-3 space-y-1 text-sm">
              {hardest.rows.map((h) => (
                <li key={h.number} className="flex justify-between">
                  <span>
                    No. {h.number} <span className="text-slate">({h.subtest})</span>
                  </span>
                  <span>
                    {h.correct}/{h.answered} benar ({Math.round((h.correct / h.answered) * 100)}%)
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-3 text-sm text-slate">Belum cukup data (minimal 3 jawaban per soal).</p>
          )}
        </section>
      </div>
    </div>
  );
}
