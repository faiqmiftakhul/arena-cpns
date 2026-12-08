import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { SiteFooter, SiteHeader } from "@/components/SiteHeader";
import { canAccessPackage, requireUsable } from "@/lib/access";
import { getActiveAttempt, getPublishedPackage } from "@/lib/exam";
import { firstNumbers, rulesFor, SUBTESTS } from "@/lib/skd";
import { StartExam } from "./StartExam";

export default async function PackagePage({ params }: PageProps<"/paket/[slug]">) {
  const user = await requireUsable();
  const { slug } = await params;
  const pkg = await getPublishedPackage(slug);
  if (!pkg) notFound();
  if (!canAccessPackage(user, pkg)) redirect("/menunggu");
  const rules = rulesFor(pkg.type);
  const first = firstNumbers(rules);
  const active = await getActiveAttempt(user.id, pkg.id);

  return (
    <>
      <SiteHeader user={user} />
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-8">
        <Link href="/" className="text-sm text-brand hover:underline">
          ‹ Beranda
        </Link>
        <h1 className="mt-2 text-2xl font-bold">{pkg.title}</h1>
        <p className="mt-1 text-grey">
          {rules.totalQuestions} soal dalam satu sesi, {pkg.durationMin} menit.
          {pkg.free && " Gratis, boleh diulang kapan saja."}
        </p>

        <section className="card mt-6 overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-bg text-left text-grey">
              <tr>
                <th className="px-4 py-3 font-semibold">Materi</th>
                <th className="px-4 py-3 font-semibold">Nomor</th>
                <th className="px-4 py-3 font-semibold">Penilaian</th>
                <th className="px-4 py-3 text-right font-semibold">Maks.</th>
                <th className="px-4 py-3 text-right font-semibold">Ambang</th>
              </tr>
            </thead>
            <tbody className="tabular">
              {SUBTESTS.map((st) => {
                const r = rules.subtests[st];
                const from = first[st];
                return (
                  <tr key={st} className="border-t border-line">
                    <td className="px-4 py-3">
                      <span className="font-semibold">{st}</span>
                      <span className="block text-xs text-slate">{r.name}</span>
                    </td>
                    <td className="px-4 py-3">
                      {from}–{from + r.count - 1}
                    </td>
                    <td className="px-4 py-3 text-grey">
                      {st === "TKP" ? "Tiap opsi bernilai 1–5" : "Benar 5, salah/kosong 0"}
                    </td>
                    <td className="px-4 py-3 text-right">{r.max}</td>
                    <td className="px-4 py-3 text-right font-semibold">{r.threshold}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </section>
        <p className="mt-2 text-xs text-slate">
          Lulus ambang batas bila ketiga materi memenuhi nilai minimalnya. Sumber: KepmenPANRB Nomor 674 Tahun 2026.
          {pkg.type === "MINI" &&
            " Untuk mini try out, ambang batas disesuaikan secara proporsional dengan jumlah soal, jadi hanya perkiraan."}
        </p>

        <section className="card mt-6 p-5">
          <h2 className="font-semibold">Tata tertib</h2>
          <ul className="mt-3 list-disc space-y-1.5 pl-5 text-sm text-grey">
            <li>Waktu berjalan sejak kamu menekan Mulai dan tidak berhenti walau halaman ditutup.</li>
            <li>Jawaban tersimpan otomatis. Kamu bisa melanjutkan dari perangkat lain selama waktu masih ada.</li>
            <li>Saat waktu habis, jawaban dikumpulkan otomatis.</li>
            <li>Tandai soal yang masih ragu, lalu kembali lewat Daftar Soal.</li>
            <li>Soal dan pembahasan hanya untuk penggunaan pribadi. Dilarang menyebarkan ulang.</li>
          </ul>
          <div className="mt-5">
            {active ? (
              <Link href={`/ujian/${active.id}`} className="btn-primary">
                Lanjutkan Sesi
              </Link>
            ) : (
              <StartExam slug={pkg.slug} />
            )}
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
