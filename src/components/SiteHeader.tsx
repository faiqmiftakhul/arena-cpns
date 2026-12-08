import Link from "next/link";
import type { User } from "@/db/schema";
import { isAdmin } from "@/lib/access";
import { SignOutButton } from "./AuthButtons";

export function Logo() {
  return (
    <Link href="/" className="flex items-center gap-2 font-semibold text-ink">
      <span aria-hidden className="grid size-8 place-items-center rounded-sm bg-brand text-sm font-bold text-white">
        AC
      </span>
      <span>Arena CPNS</span>
    </Link>
  );
}

export function SiteHeader({ user }: { user: User | null }) {
  return (
    <header className="border-b border-line bg-card">
      <div className="mx-auto flex h-14 max-w-5xl items-center justify-between gap-4 px-4">
        <Logo />
        {user && (
          <nav className="flex items-center gap-1 text-sm">
            <Link href="/riwayat" className="rounded-sm px-3 py-2 text-grey hover:bg-hover hover:text-ink">
              Riwayat
            </Link>
            {isAdmin(user) && (
              <Link href="/admin" className="rounded-sm px-3 py-2 text-grey hover:bg-hover hover:text-ink">
                Admin
              </Link>
            )}
            <SignOutButton />
          </nav>
        )}
      </div>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="mt-auto border-t border-line bg-card">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-5 text-sm text-slate">
        <span>© 2026 Arena CPNS. Bukan situs resmi BKN.</span>
        <span className="flex gap-4">
          <Link href="/syarat" className="hover:text-ink">
            Syarat &amp; Ketentuan
          </Link>
          <Link href="/privasi" className="hover:text-ink">
            Kebijakan Privasi
          </Link>
        </span>
      </div>
    </footer>
  );
}
