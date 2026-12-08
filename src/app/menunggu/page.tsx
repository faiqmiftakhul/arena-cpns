import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { SignOutButton } from "@/components/AuthButtons";
import { Logo, SiteFooter } from "@/components/SiteHeader";
import { accessState, requireLogin } from "@/lib/access";
import { listPublishedPackages } from "@/lib/exam";
import { getOrCreateInvoice, rupiah } from "@/lib/payment";
import { getSettings } from "@/lib/settings";
import { PaymentForm } from "./PaymentForm";

export const metadata: Metadata = { title: "Aktivasi akses" };

const fmtDate = (d: Date) =>
  d.toLocaleString("id-ID", { dateStyle: "long", timeStyle: "short", timeZone: "Asia/Jakarta" }) + " WIB";

export default async function WaitingPage() {
  const user = await requireLogin();
  const state = accessState(user);
  if (state === "approved") redirect("/");

  const [settings, packages] = await Promise.all([getSettings(), listPublishedPackages()]);
  const freePkg = state === "blocked" ? undefined : packages.find((p) => p.free);
  const invoice = state === "blocked" ? null : await getOrCreateInvoice(user);
  const deadline = invoice ? new Date(invoice.createdAt.getTime() + settings.paymentDeadlineHours * 3_600_000) : null;
  const wa = settings.adminWhatsapp.replace(/\D/g, "").replace(/^0/, "62");
  const waText = encodeURIComponent(
    `Halo admin Arena CPNS, saya sudah transfer${invoice ? ` ${rupiah(invoice.totalDue)}` : ""} untuk akun ${user.email}.`,
  );

  return (
    <>
      <header className="border-b border-line bg-card">
        <div className="mx-auto flex h-14 max-w-3xl items-center justify-between px-4">
          <Logo />
          <SignOutButton />
        </div>
      </header>
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-8">
        <p className="text-sm text-slate">
          Masuk sebagai <b className="text-ink">{user.email}</b>
        </p>

        {state === "blocked" ? (
          <section className="mt-4 rounded-lg border border-danger-line bg-danger-bg p-5">
            <h1 className="text-xl font-bold text-danger">Akses kamu tidak aktif</h1>
            <p className="mt-2 text-sm">Hubungi admin bila menurutmu ini keliru.</p>
          </section>
        ) : (
          <>
            <h1 className="mt-2 text-2xl font-bold">
              {state === "expired" ? "Masa akses kamu sudah habis" : "Aktifkan akses try out"}
            </h1>
            {state === "expired" && user.accessExpiresAt && (
              <p className="mt-1 text-sm text-grey">Berakhir pada {fmtDate(user.accessExpiresAt)}. Lakukan pembayaran untuk memperpanjang.</p>
            )}

            {freePkg && (
              <section className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-green/30 bg-greens p-4">
                <p className="text-sm text-ink">
                  <b>{freePkg.title}</b> bisa dikerjakan sekarang tanpa bayar, lengkap dengan skor dan pembahasan.
                </p>
                <Link href={`/paket/${freePkg.slug}`} className="btn-secondary">
                  Coba gratis
                </Link>
              </section>
            )}

            {!invoice ? (
              <section className="card mt-5 p-5">
                <p>Akunmu sedang menunggu persetujuan admin.</p>
                <p className="mt-2 text-sm text-grey">
                  Instruksi pembayaran belum tersedia. Hubungi admin untuk mendapatkan akses, lalu muat ulang halaman ini.
                </p>
              </section>
            ) : invoice.status === "submitted" ? (
              <section className="mt-5 rounded-lg border border-brand/30 bg-brand-tint p-5">
                <h2 className="font-semibold text-brand">Pembayaran sedang diverifikasi</h2>
                <p className="mt-2 text-sm">
                  Konfirmasi transfer {rupiah(invoice.totalDue)} sudah kami terima
                  {invoice.submittedAt ? ` pada ${fmtDate(invoice.submittedAt)}` : ""}. Verifikasi paling lama 1×24 jam.
                  Muat ulang halaman ini untuk melihat status terbaru.
                </p>
              </section>
            ) : (
              <>
                {invoice.status === "rejected" && (
                  <p role="alert" className="mt-4 rounded-md border border-danger-line bg-danger-bg px-4 py-3 text-sm text-danger">
                    Konfirmasi sebelumnya ditolak: {invoice.rejectReason}. Silakan kirim ulang.
                  </p>
                )}
                <section className="card mt-5 p-5">
                  <h2 className="font-semibold">1. Transfer sesuai nominal</h2>
                  <p className="tabular mt-3 font-mono text-3xl font-semibold text-brand">{rupiah(invoice.totalDue)}</p>
                  <p className="mt-1 text-sm text-grey">
                    Harga {rupiah(invoice.amount)} + kode unik {invoice.uniqueCode}. Transfer <b>tepat</b> sampai 3 digit terakhir
                    agar mudah dicocokkan.
                    {deadline && invoice.status === "awaiting" && <> Bayar sebelum {fmtDate(deadline)}.</>}
                  </p>
                  {settings.bankAccounts.length > 0 ? (
                    <ul className="mt-4 divide-y divide-line rounded-md border border-line">
                      {settings.bankAccounts.map((b) => (
                        <li key={b.bank + b.number} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
                          <span>
                            <b>{b.bank}</b>
                            <span className="block text-sm text-grey">a.n. {b.holder}</span>
                          </span>
                          <span className="tabular font-mono text-lg">{b.number}</span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="mt-4 text-sm text-danger">Rekening tujuan belum diatur admin.</p>
                  )}
                  <p className="mt-3 text-xs text-slate">
                    Masa akses {settings.accessDays} hari sejak pembayaran diverifikasi. Lihat Syarat &amp; Ketentuan.
                  </p>
                </section>

                <section className="card mt-4 p-5">
                  <h2 className="font-semibold">2. Kirim konfirmasi transfer</h2>
                  <PaymentForm />
                </section>
              </>
            )}

            {wa && (
              <a
                href={`https://wa.me/${wa}?text=${waText}`}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-secondary mt-4"
              >
                Hubungi admin via WhatsApp
              </a>
            )}
          </>
        )}
      </main>
      <SiteFooter />
    </>
  );
}
