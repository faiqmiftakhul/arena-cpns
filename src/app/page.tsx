import Link from "next/link";
import { redirect } from "next/navigation";
import { GoogleSignInButton } from "@/components/AuthButtons";
import { SiteFooter, SiteHeader } from "@/components/SiteHeader";
import { accessState, canAccessPackage, getViewer } from "@/lib/access";
import { getActiveAttempt, listPublishedPackages } from "@/lib/exam";
import { rulesFor, SUBTESTS } from "@/lib/skd";

export default async function Home({ searchParams }: PageProps<"/">) {
  const sp = await searchParams;
  const user = await getViewer();
  const state = user ? accessState(user) : null;
  if (state === "blocked") redirect("/menunggu");

  const [packages, active] = user
    ? await Promise.all([listPublishedPackages(), getActiveAttempt(user.id)])
    : [await listPublishedPackages(), null];

  return (
    <>
      <SiteHeader user={user} />
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-10">
        {sp.error && (
          <p
            role="alert"
            className="mb-6 rounded-md border border-danger-line bg-danger-bg px-4 py-3 text-sm text-danger"
          >
            Login gagal atau pendaftaran akun baru sedang ditutup. Hubungi admin bila kamu sudah membayar.
          </p>
        )}

        <section className="mb-10 max-w-2xl">
          <h1 className="text-2xl font-bold leading-tight sm:text-3xl">Latihan SKD CPNS dengan aturan 2026</h1>
          <p className="mt-3 text-grey">
            110 soal, 100 menit, dinilai dengan bobot dan nilai ambang batas KepmenPANRB 674/2026. Skor TWK, TIU, TKP
            dan pembahasan tiap soal langsung keluar setelah kamu mengumpulkan.
          </p>
          <p className="mt-2 text-grey">Belum yakin? Coba dulu mini try out 30 soal, gratis.</p>
          {!user && (
            <div className="mt-6">
              <GoogleSignInButton label="Masuk dengan Google dan coba gratis" />
              {sp.masuk && <p className="mt-2 text-sm text-slate">Masuk dulu untuk melanjutkan.</p>}
            </div>
          )}
        </section>

        {user && state !== "approved" && (
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-brand/30 bg-brand-tint px-4 py-3">
            <p className="text-sm text-ink">
              {state === "expired" ? "Masa akses SKD lengkap kamu sudah habis." : "Akses SKD lengkap belum aktif."} Mini
              try out tetap bisa dikerjakan gratis.
            </p>
            <Link href="/menunggu" className="btn-secondary">
              {state === "expired" ? "Perpanjang akses" : "Aktifkan akses"}
            </Link>
          </div>
        )}

        {active && (
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-diamati/30 bg-diamati-bg px-4 py-3">
            <p className="text-sm font-medium text-ink">Kamu punya sesi try out yang belum selesai.</p>
            <Link href={`/ujian/${active.id}`} className="btn-primary">
              Lanjutkan Sesi
            </Link>
          </div>
        )}

        <h2 className="mb-3 text-lg font-semibold">Paket tersedia</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          {packages.map((p) => {
            const rules = rulesFor(p.type);
            const allowed = user ? canAccessPackage(user, p) : false;
            return (
              <article key={p.id} className="card p-5">
                <div className="flex items-start justify-between gap-3">
                  <h3 className="text-lg font-semibold">{p.title}</h3>
                  {p.free ? (
                    <span className="chip bg-greens text-green">Gratis</span>
                  ) : (
                    <span className="chip bg-brand-tint text-brand">{p.type}</span>
                  )}
                </div>
                <p className="mt-1 text-sm text-slate">
                  {rules.totalQuestions} soal · {p.durationMin} menit · skor maks. {rules.maxTotal}
                </p>
                <dl className="mt-4 grid grid-cols-3 gap-2 text-center">
                  {SUBTESTS.map((st) => (
                    <div key={st} className="rounded-md bg-bg px-2 py-2">
                      <dt className="text-xs font-semibold text-grey">{st}</dt>
                      <dd className="tabular text-sm">
                        {rules.subtests[st].count} soal
                        <span className="block text-xs text-slate">ambang {rules.subtests[st].threshold}</span>
                      </dd>
                    </div>
                  ))}
                </dl>
                <div className="mt-5">
                  {allowed ? (
                    <Link href={`/paket/${p.slug}`} className="btn-primary w-full">
                      {p.free ? "Kerjakan gratis" : "Lihat paket"}
                    </Link>
                  ) : user ? (
                    <Link href="/menunggu" className="btn-secondary w-full">
                      Aktifkan akses untuk paket ini
                    </Link>
                  ) : (
                    <p className="text-sm text-slate">
                      {p.free ? "Masuk dengan Google untuk mencoba gratis." : "Masuk dengan Google untuk mengerjakan."}
                    </p>
                  )}
                </div>
              </article>
            );
          })}
          {packages.length === 0 && <p className="text-sm text-slate">Belum ada paket yang terbit.</p>}
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
