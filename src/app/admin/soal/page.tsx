import { asc, eq as eq_ } from "drizzle-orm";
import type { Metadata } from "next";
import { db, schema } from "@/db";
import { setPackageStatus } from "../actions";
import { ImportForm } from "../forms";

export const metadata: Metadata = { title: "Soal" };

export default async function QuestionsAdminPage() {
  const pkgs = await db
    .select({
      p: schema.packages,
      questions: db.$count(schema.questions, eq_(schema.questions.packageId, schema.packages.id)),
      attempts: db.$count(schema.attempts, eq_(schema.attempts.packageId, schema.packages.id)),
    })
    .from(schema.packages)
    .orderBy(asc(schema.packages.id));

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Paket soal</h1>
      <div className="card overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-bg text-left text-grey">
            <tr>
              <th className="px-4 py-2.5">Paket</th>
              <th className="px-4 py-2.5">Slug</th>
              <th className="px-4 py-2.5 text-right">Soal</th>
              <th className="px-4 py-2.5 text-right">Percobaan</th>
              <th className="px-4 py-2.5">Versi</th>
              <th className="px-4 py-2.5">Status</th>
            </tr>
          </thead>
          <tbody className="tabular">
            {pkgs.map(({ p, questions, attempts }) => (
              <tr key={p.id} className="border-t border-line">
                <td className="px-4 py-3 font-medium">
                  {p.title}
                  {p.free && <span className="chip ml-2 bg-greens text-green">Gratis</span>}
                </td>
                <td className="px-4 py-3 font-mono text-xs">{p.slug}</td>
                <td className="px-4 py-3 text-right">{questions}</td>
                <td className="px-4 py-3 text-right">{attempts}</td>
                <td className="px-4 py-3">v{p.version}</td>
                <td className="px-4 py-3">
                  <form action={setPackageStatus} className="flex items-center gap-2">
                    <input type="hidden" name="id" value={p.id} />
                    <input type="hidden" name="status" value={p.status === "published" ? "draft" : "published"} />
                    <span className={`chip ${p.status === "published" ? "bg-greens text-green" : "bg-bg text-slate"}`}>
                      {p.status === "published" ? "Terbit" : "Draft"}
                    </span>
                    <button type="submit" className="text-brand hover:underline">
                      {p.status === "published" ? "Jadikan draft" : "Terbitkan"}
                    </button>
                  </form>
                </td>
              </tr>
            ))}
            {pkgs.length === 0 && (
              <tr>
                <td colSpan={6} className="px-4 py-6 text-center text-slate">
                  Belum ada paket.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <section className="card max-w-2xl p-5">
        <h2 className="font-semibold">Impor paket dari JSON</h2>
        <p className="mt-1 mb-4 text-sm text-grey">
          Format mengikuti <code className="font-mono">content/FORMAT.md</code>. Sistem menolak paket yang tidak memenuhi
          aturan (SKD 30/35/45 soal, mini 10/10/10 soal, satu kunci TWK/TIU, bobot TKP 1–5). Paket bertipe MINI
          otomatis gratis untuk semua akun yang tidak diblokir. Paket yang sudah punya percobaan tidak bisa
          ditimpa: gunakan slug baru. Gambar soal dibaca dari folder <code className="font-mono">content/&lt;slug&gt;/img</code>.
        </p>
        <ImportForm />
      </section>
    </div>
  );
}

