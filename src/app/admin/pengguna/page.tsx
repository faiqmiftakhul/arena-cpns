import { and, count, desc, eq, ilike, or, type SQL } from "drizzle-orm";
import type { Metadata } from "next";
import Link from "next/link";
import { db, schema } from "@/db";
import { accessState } from "@/lib/access";
import { getSettings } from "@/lib/settings";
import { removeAllowedEmail, setUserExpiry, toggleSignups, updateUsers } from "../actions";
import { AddEmailsForm } from "../forms";
import { fmtDate, STATUS_LABEL } from "./status";

export const metadata: Metadata = { title: "Pengguna" };

const toInput = (d: Date | null) => (d ? d.toLocaleDateString("sv-SE", { timeZone: "Asia/Jakarta" }) : "");

export default async function UsersPage({ searchParams }: PageProps<"/admin/pengguna">) {
  const sp = await searchParams;
  const tab = sp.tab === "semua" ? "semua" : sp.tab === "izin" ? "izin" : "menunggu";
  const q = typeof sp.q === "string" ? sp.q.trim() : "";
  const status = typeof sp.status === "string" ? sp.status : "";

  const conds: SQL[] = [];
  if (tab === "menunggu") conds.push(eq(schema.users.status, "pending"));
  else if (status && ["approved", "pending", "blocked"].includes(status)) conds.push(eq(schema.users.status, status));
  if (q) conds.push(or(ilike(schema.users.email, `%${q}%`), ilike(schema.users.name, `%${q}%`))!);

  const [settings, users, allowed, [pendingCount]] = await Promise.all([
    getSettings(),
    db
      .select({
        user: schema.users,
        attempts: db.$count(schema.attempts, eq(schema.attempts.userId, schema.users.id)),
      })
      .from(schema.users)
      .where(conds.length ? and(...conds) : undefined)
      .orderBy(desc(schema.users.createdAt))
      .limit(300),
    db.select().from(schema.allowedEmails).orderBy(desc(schema.allowedEmails.createdAt)),
    db.select({ n: count() }).from(schema.users).where(eq(schema.users.status, "pending")),
  ]);

  const tabs = [
    { key: "menunggu", label: `Menunggu (${pendingCount.n})` },
    { key: "semua", label: "Semua pengguna" },
    { key: "izin", label: `Daftar izin (${allowed.length})` },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">Pengguna dan izin akses</h1>
        <form action={toggleSignups} className="flex items-center gap-2 text-sm">
          <input type="hidden" name="value" value={settings.acceptNewSignups ? "off" : "on"} />
          <span className="text-grey">
            Pendaftaran baru:{" "}
            <b className={settings.acceptNewSignups ? "text-green" : "text-danger"}>
              {settings.acceptNewSignups ? "Diterima" : "Ditutup"}
            </b>
          </span>
          <button type="submit" className="btn-secondary min-h-9 px-3">
            {settings.acceptNewSignups ? "Tutup" : "Buka"}
          </button>
        </form>
      </div>

      <section className="card p-4">
        <h2 className="mb-3 font-semibold">Tambah email (akses gratis)</h2>
        <AddEmailsForm />
      </section>

      <div className="flex gap-1 border-b border-line">
        {tabs.map((t) => (
          <Link
            key={t.key}
            href={`/admin/pengguna?tab=${t.key}`}
            className={`-mb-px border-b-2 px-3 py-2 text-sm font-medium ${
              tab === t.key ? "border-brand text-brand" : "border-transparent text-grey hover:text-ink"
            }`}
          >
            {t.label}
          </Link>
        ))}
      </div>

      {tab === "izin" ? (
        <div className="card overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-bg text-left text-grey">
              <tr>
                <th className="px-4 py-2.5">Email</th>
                <th className="px-4 py-2.5">Akses sampai</th>
                <th className="px-4 py-2.5">Ditambahkan</th>
                <th className="px-4 py-2.5" />
              </tr>
            </thead>
            <tbody>
              {allowed.map((a) => (
                <tr key={a.email} className="border-t border-line">
                  <td className="px-4 py-2.5">{a.email}</td>
                  <td className="px-4 py-2.5">{a.accessExpiresAt ? fmtDate(a.accessExpiresAt) : "Tanpa batas"}</td>
                  <td className="px-4 py-2.5">{fmtDate(a.createdAt)}</td>
                  <td className="px-4 py-2.5 text-right">
                    <form action={removeAllowedEmail}>
                      <input type="hidden" name="email" value={a.email} />
                      <button type="submit" className="text-danger hover:underline">
                        Hapus
                      </button>
                    </form>
                  </td>
                </tr>
              ))}
              {allowed.length === 0 && (
                <tr>
                  <td colSpan={4} className="px-4 py-6 text-center text-slate">
                    Semua email yang ditambahkan sudah login. Email yang belum pernah login muncul di sini.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      ) : (
        <>
          {tab === "semua" && (
            <form className="flex flex-wrap gap-2">
              <input type="hidden" name="tab" value="semua" />
              <input name="q" defaultValue={q} placeholder="Cari nama atau email" className="input max-w-xs" />
              <select name="status" defaultValue={status} className="input w-auto">
                <option value="">Semua status</option>
                <option value="approved">Disetujui</option>
                <option value="pending">Menunggu</option>
                <option value="blocked">Diblokir</option>
              </select>
              <button type="submit" className="btn-secondary">
                Cari
              </button>
            </form>
          )}
          <form action={updateUsers} id="bulk">
            <div className="mb-2 flex flex-wrap gap-2">
              <button type="submit" name="action" value="approve" className="btn-primary min-h-9">
                Setujui terpilih
              </button>
              <button type="submit" name="action" value="block" className="btn-secondary min-h-9 text-danger">
                Blokir terpilih
              </button>
            </div>
          </form>
          <div className="card overflow-x-auto">
            <table className="w-full min-w-[820px] text-sm">
              <thead className="bg-bg text-left text-grey">
                <tr>
                  <th className="w-10 px-4 py-2.5" />
                  <th className="px-4 py-2.5">Pengguna</th>
                  <th className="px-4 py-2.5">Status</th>
                  <th className="px-4 py-2.5">Akses sampai</th>
                  <th className="px-4 py-2.5 text-right">Percobaan</th>
                  <th className="px-4 py-2.5">Login terakhir</th>
                  <th className="px-4 py-2.5">Aksi</th>
                </tr>
              </thead>
              <tbody>
                {users.map(({ user: u, attempts }) => {
                  const st = STATUS_LABEL[accessState(u)];
                  const isAdmin = u.role === "admin";
                  return (
                    <tr key={u.id} className="border-t border-line align-top">
                      <td className="px-4 py-3">
                        {!isAdmin && <input type="checkbox" name="ids" value={u.id} form="bulk" aria-label={`Pilih ${u.email}`} className="size-4 accent-brand" />}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          {u.image && (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={u.image} alt="" className="size-8 rounded-full" referrerPolicy="no-referrer" />
                          )}
                          <span>
                            <Link href={`/admin/pengguna/${u.id}`} className="font-medium hover:text-brand hover:underline">
                              {u.name}
                            </Link>
                            {isAdmin && <span className="chip ml-1 bg-brand-tint text-brand">admin</span>}
                            <span className="block text-xs text-slate">{u.email}</span>
                          </span>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <span className={`chip ${st.cls}`}>{st.text}</span>
                      </td>
                      <td className="px-4 py-3">
                        {isAdmin ? (
                          "–"
                        ) : (
                          <form action={setUserExpiry} className="flex gap-1">
                            <input type="hidden" name="id" value={u.id} />
                            <input name="expires" type="date" defaultValue={toInput(u.accessExpiresAt)} className="input min-h-9 w-36 px-2" aria-label="Akses sampai" />
                            <button type="submit" className="btn-secondary min-h-9 px-2 text-xs">
                              Simpan
                            </button>
                          </form>
                        )}
                      </td>
                      <td className="tabular px-4 py-3 text-right">
                        {attempts > 0 ? (
                          <Link href={`/admin/pengguna/${u.id}`} className="text-brand hover:underline">
                            {attempts}
                          </Link>
                        ) : (
                          0
                        )}
                      </td>
                      <td className="px-4 py-3">{fmtDate(u.lastLoginAt)}</td>
                      <td className="px-4 py-3">
                        {!isAdmin && (
                          <form action={updateUsers} className="flex gap-1">
                            <input type="hidden" name="ids" value={u.id} />
                            {u.status !== "approved" && (
                              <button type="submit" name="action" value="approve" className="btn-primary min-h-9 px-3">
                                Setujui
                              </button>
                            )}
                            {u.status !== "blocked" && (
                              <button type="submit" name="action" value="block" className="btn-secondary min-h-9 px-3 text-danger">
                                {u.status === "pending" ? "Tolak" : "Blokir"}
                              </button>
                            )}
                          </form>
                        )}
                      </td>
                    </tr>
                  );
                })}
                {users.length === 0 && (
                  <tr>
                    <td colSpan={7} className="px-4 py-6 text-center text-slate">
                      {tab === "menunggu" ? "Tidak ada akun yang menunggu." : "Tidak ada pengguna."}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
