import { desc, eq, inArray } from "drizzle-orm";
import type { Metadata } from "next";
import Link from "next/link";
import { db, schema } from "@/db";
import { rupiah } from "@/lib/payment";
import { verifyPaymentAction } from "../actions";
import { RejectPaymentForm } from "../forms";

export const metadata: Metadata = { title: "Pembayaran" };

const fmt = (d: Date | null) =>
  d ? d.toLocaleString("id-ID", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Jakarta" }) : "–";

export default async function PaymentsPage({ searchParams }: PageProps<"/admin/pembayaran">) {
  const sp = await searchParams;
  const tab = sp.tab === "riwayat" ? "riwayat" : "masuk";
  const rows = await db
    .select({ p: schema.payments, name: schema.users.name, email: schema.users.email })
    .from(schema.payments)
    .innerJoin(schema.users, eq(schema.payments.userId, schema.users.id))
    .where(
      tab === "masuk"
        ? eq(schema.payments.status, "submitted")
        : inArray(schema.payments.status, ["verified", "rejected"]),
    )
    .orderBy(desc(tab === "masuk" ? schema.payments.submittedAt : schema.payments.verifiedAt))
    .limit(200);

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-bold">Pembayaran</h1>
      <p className="text-sm text-grey">
        Cocokkan nominal (termasuk kode unik) dengan mutasi rekening sebelum memverifikasi. Jangan memverifikasi hanya dari foto bukti.
      </p>
      <div className="flex gap-1 border-b border-line">
        {[
          { key: "masuk", label: "Perlu verifikasi" },
          { key: "riwayat", label: "Riwayat" },
        ].map((t) => (
          <Link
            key={t.key}
            href={`/admin/pembayaran?tab=${t.key}`}
            className={`-mb-px border-b-2 px-3 py-2 text-sm font-medium ${
              tab === t.key ? "border-brand text-brand" : "border-transparent text-grey hover:text-ink"
            }`}
          >
            {t.label}
          </Link>
        ))}
      </div>

      <ul className="space-y-3">
        {rows.map(({ p, name, email }) => (
          <li key={p.id} className="card flex flex-col gap-4 p-4 sm:flex-row">
            {p.proofPath ? (
              <a href={`/api/admin/payments/${p.id}/proof`} target="_blank" rel="noopener" className="shrink-0">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`/api/admin/payments/${p.id}/proof`} alt={`Bukti transfer ${email}`} className="h-40 w-32 rounded-md border border-line object-cover" />
              </a>
            ) : (
              <div className="grid h-40 w-32 shrink-0 place-items-center rounded-md bg-bg text-xs text-slate">Tanpa bukti</div>
            )}
            <div className="min-w-0 flex-1 text-sm">
              <p className="tabular font-mono text-xl font-semibold text-brand">{rupiah(p.totalDue)}</p>
              <p className="text-xs text-slate">
                Harga {rupiah(p.amount)} + kode {p.uniqueCode} · #{p.id}
              </p>
              <dl className="mt-2 grid grid-cols-[8rem_1fr] gap-x-2 gap-y-0.5">
                <dt className="text-grey">Akun</dt>
                <dd>
                  {name} <span className="text-slate">({email})</span>
                </dd>
                <dt className="text-grey">Pengirim</dt>
                <dd>
                  {p.senderName} · {p.senderBank}
                </dd>
                <dt className="text-grey">Tanggal transfer</dt>
                <dd>{p.transferDate}</dd>
                <dt className="text-grey">Dikirim</dt>
                <dd>{fmt(p.submittedAt)}</dd>
                {p.status !== "submitted" && (
                  <>
                    <dt className="text-grey">Status</dt>
                    <dd className={p.status === "verified" ? "text-green" : "text-danger"}>
                      {p.status === "verified" ? "Terverifikasi" : `Ditolak: ${p.rejectReason}`} · {fmt(p.verifiedAt)}
                    </dd>
                  </>
                )}
              </dl>
              {p.status === "submitted" && (
                <div className="mt-3 flex flex-wrap gap-2">
                  <form action={verifyPaymentAction}>
                    <input type="hidden" name="id" value={p.id} />
                    <button type="submit" className="btn-primary">
                      Verifikasi &amp; aktifkan
                    </button>
                  </form>
                  <RejectPaymentForm id={p.id} />
                </div>
              )}
            </div>
          </li>
        ))}
        {rows.length === 0 && (
          <li className="card p-6 text-center text-sm text-slate">
            {tab === "masuk" ? "Tidak ada konfirmasi yang menunggu." : "Belum ada riwayat."}
          </li>
        )}
      </ul>
    </div>
  );
}
