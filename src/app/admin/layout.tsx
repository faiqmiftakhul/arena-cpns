import { count, eq } from "drizzle-orm";
import Link from "next/link";
import { SiteHeader } from "@/components/SiteHeader";
import { db, schema } from "@/db";
import { requireAdmin } from "@/lib/access";

export default async function AdminLayout({ children }: LayoutProps<"/admin">) {
  const user = await requireAdmin();
  const [[pendingUsers], [pendingPays]] = await Promise.all([
    db.select({ n: count() }).from(schema.users).where(eq(schema.users.status, "pending")),
    db.select({ n: count() }).from(schema.payments).where(eq(schema.payments.status, "submitted")),
  ]);
  const links = [
    { href: "/admin", label: "Dasbor" },
    { href: "/admin/pengguna", label: "Pengguna", badge: pendingUsers.n },
    { href: "/admin/pembayaran", label: "Pembayaran", badge: pendingPays.n },
    { href: "/admin/soal", label: "Soal" },
    { href: "/admin/pengaturan", label: "Pengaturan" },
  ];
  return (
    <>
      <SiteHeader user={user} />
      <div className="border-b border-line bg-card">
        <nav className="mx-auto flex max-w-6xl gap-1 overflow-x-auto px-4" aria-label="Menu admin">
          {links.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className="flex shrink-0 items-center gap-2 border-b-2 border-transparent px-3 py-3 text-sm font-medium text-grey hover:text-ink"
            >
              {l.label}
              {!!l.badge && (
                <span className="tabular rounded-full bg-danger px-1.5 text-xs font-semibold text-white">{l.badge}</span>
              )}
            </Link>
          ))}
        </nav>
      </div>
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6">{children}</main>
    </>
  );
}
