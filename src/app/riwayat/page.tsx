import type { Metadata } from "next";
import Link from "next/link";
import { SiteFooter, SiteHeader } from "@/components/SiteHeader";
import { requireApproved } from "@/lib/access";
import { listAttempts } from "@/lib/exam";

export const metadata: Metadata = { title: "Riwayat" };

export default async function HistoryPage() {
  const user = await requireApproved();
  const rows = await listAttempts(user.id);

  return (
    <>
      <SiteHeader user={user} />
      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-8">
        <h1 className="text-2xl font-bold">Riwayat try out</h1>
        <div className="card mt-5 overflow-x-auto">
          <table className="w-full min-w-[560px] text-sm">
            <thead className="bg-bg text-left text-grey">
              <tr>
                <th className="px-4 py-3 font-semibold">Tanggal</th>
                <th className="px-4 py-3 font-semibold">Paket</th>
                <th className="px-4 py-3 text-right font-semibold">TWK</th>
                <th className="px-4 py-3 text-right font-semibold">TIU</th>
                <th className="px-4 py-3 text-right font-semibold">TKP</th>
                <th className="px-4 py-3 text-right font-semibold">Total</th>
                <th className="px-4 py-3 font-semibold">Status</th>
              </tr>
            </thead>
            <tbody className="tabular">
              {rows.map((r) => {
                const done = r.status === "submitted" || r.status === "expired";
                return (
                  <tr key={r.id} className="border-t border-line">
                    <td className="px-4 py-3">
                      {r.startedAt.toLocaleString("id-ID", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Jakarta" })}
                    </td>
                    <td className="px-4 py-3">{r.packageTitle}</td>
                    <td className="px-4 py-3 text-right">{r.scoreTwk ?? "–"}</td>
                    <td className="px-4 py-3 text-right">{r.scoreTiu ?? "–"}</td>
                    <td className="px-4 py-3 text-right">{r.scoreTkp ?? "–"}</td>
                    <td className="px-4 py-3 text-right font-semibold">{r.total ?? "–"}</td>
                    <td className="px-4 py-3">
                      {r.status === "in_progress" ? (
                        <Link href={`/ujian/${r.id}`} className="text-brand hover:underline">
                          Lanjutkan
                        </Link>
                      ) : r.status === "cancelled" ? (
                        <span className="text-slate">Dibatalkan</span>
                      ) : done ? (
                        <Link href={`/hasil/${r.id}`} className={`hover:underline ${r.passed ? "text-green" : "text-danger"}`}>
                          {r.passed ? "Lulus" : "Belum lulus"} ›
                        </Link>
                      ) : null}
                    </td>
                  </tr>
                );
              })}
              {rows.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-4 py-6 text-center text-slate">
                    Belum ada percobaan. <Link href="/" className="text-brand hover:underline">Mulai try out</Link>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
