import { eq } from "drizzle-orm";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { db, schema } from "@/db";
import { accessState } from "@/lib/access";
import { listAttempts } from "@/lib/exam";
import { fmtDate, STATUS_LABEL } from "../status";

export const metadata: Metadata = { title: "Riwayat pengguna" };

const fmtDateTime = (d: Date) =>
  d.toLocaleString("id-ID", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Jakarta" });

const minutesBetween = (a: Date, b: Date | null) => (b ? Math.round((b.getTime() - a.getTime()) / 60_000) : null);

export default async function UserHistoryPage({ params }: PageProps<"/admin/pengguna/[id]">) {
  const { id } = await params;
  const [user] = await db.select().from(schema.users).where(eq(schema.users.id, id));
  if (!user) notFound();
  const rows = await listAttempts(user.id);

  const done = rows.filter((r) => r.status === "submitted" || r.status === "expired");
  const doneSkd = done.filter((r) => r.packageType === "SKD");
  const best = doneSkd.reduce<number | null>((m, r) => (r.total !== null && (m === null || r.total > m) ? r.total : m), null);
  const st = STATUS_LABEL[accessState(user)];

  const summary = [
    { label: "Percobaan", value: rows.length },
    { label: "Selesai", value: done.length },
    { label: "Memenuhi ambang batas", value: done.filter((r) => r.passed).length },
    { label: "Skor SKD tertinggi", value: best ?? "–" },
  ];

  return (
    <div className="space-y-6">
      <Link href="/admin/pengguna?tab=semua" className="text-sm text-grey hover:text-ink">
        ‹ Semua pengguna
      </Link>

      <div className="flex flex-wrap items-center gap-3">
        {user.image && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={user.image} alt="" className="size-12 rounded-full" referrerPolicy="no-referrer" />
        )}
        <div>
          <h1 className="text-2xl font-bold">
            {user.name}
            {user.role === "admin" && <span className="chip ml-2 align-middle bg-brand-tint text-brand">admin</span>}
          </h1>
          <p className="text-sm text-slate">
            {user.email} · <span className={`chip ${st.cls}`}>{st.text}</span> · Akses sampai{" "}
            {user.accessExpiresAt ? fmtDate(user.accessExpiresAt) : "tanpa batas"} · Terdaftar {fmtDate(user.createdAt)} ·
            Login terakhir {fmtDate(user.lastLoginAt)}
          </p>
        </div>
      </div>

      <section className="grid gap-3 sm:grid-cols-4">
        {summary.map((s) => (
          <div key={s.label} className="card p-4">
            <p className="text-sm text-grey">{s.label}</p>
            <p className="tabular mt-1 font-mono text-2xl font-semibold">{s.value}</p>
          </div>
        ))}
      </section>

      <div className="card overflow-x-auto">
        <table className="w-full min-w-[760px] text-sm">
          <thead className="bg-bg text-left text-grey">
            <tr>
              <th className="px-4 py-2.5">Mulai</th>
              <th className="px-4 py-2.5">Paket</th>
              <th className="px-4 py-2.5 text-right">Durasi</th>
              <th className="px-4 py-2.5 text-right">TWK</th>
              <th className="px-4 py-2.5 text-right">TIU</th>
              <th className="px-4 py-2.5 text-right">TKP</th>
              <th className="px-4 py-2.5 text-right">Total</th>
              <th className="px-4 py-2.5">Hasil</th>
            </tr>
          </thead>
          <tbody className="tabular">
            {rows.map((r) => {
              const finished = r.status === "submitted" || r.status === "expired";
              const dur = minutesBetween(r.startedAt, r.submittedAt);
              return (
                <tr key={r.id} className="border-t border-line">
                  <td className="px-4 py-2.5">{fmtDateTime(r.startedAt)}</td>
                  <td className="px-4 py-2.5">{r.packageTitle}</td>
                  <td className="px-4 py-2.5 text-right">{dur !== null ? `${dur} mnt` : "–"}</td>
                  <td className="px-4 py-2.5 text-right">{r.scoreTwk ?? "–"}</td>
                  <td className="px-4 py-2.5 text-right">{r.scoreTiu ?? "–"}</td>
                  <td className="px-4 py-2.5 text-right">{r.scoreTkp ?? "–"}</td>
                  <td className="px-4 py-2.5 text-right font-semibold">{r.total ?? "–"}</td>
                  <td className="px-4 py-2.5">
                    {finished ? (
                      <Link href={`/hasil/${r.id}`} className={`hover:underline ${r.passed ? "text-green" : "text-danger"}`}>
                        {r.passed ? "Lulus" : "Belum lulus"}
                        {r.status === "expired" && " (waktu habis)"} ›
                      </Link>
                    ) : r.status === "in_progress" ? (
                      <span className="text-diamati">Sedang dikerjakan</span>
                    ) : (
                      <span className="text-slate">Dibatalkan</span>
                    )}
                  </td>
                </tr>
              );
            })}
            {rows.length === 0 && (
              <tr>
                <td colSpan={8} className="px-4 py-6 text-center text-slate">
                  Pengguna ini belum pernah mengerjakan try out.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
