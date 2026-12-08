import { readFile } from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";
import { apiUsable, canAccessPackage, noPackageAccess } from "@/lib/access";
import { getPackageBySlug } from "@/lib/exam";
import { CONTENT_DIR } from "@/lib/import";

const TYPES: Record<string, string> = {
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
};

// Gambar soal hanya untuk peserta yang berhak atas paketnya (paket gratis: semua akun yang tidak diblokir).
export async function GET(_req: Request, { params }: { params: Promise<{ slug: string; file: string[] }> }) {
  const { user, error } = await apiUsable();
  if (error) return error;
  const { slug, file } = await params;
  if (!/^[a-z0-9-]+$/.test(slug) || file.some((p) => !/^[\w.-]+$/.test(p) || p.startsWith("."))) {
    return NextResponse.json({ error: "Tidak valid" }, { status: 400 });
  }
  const pkg = await getPackageBySlug(slug);
  if (!pkg) return NextResponse.json({ error: "Tidak ditemukan" }, { status: 404 });
  if (!canAccessPackage(user, pkg)) return noPackageAccess();
  const full = path.join(CONTENT_DIR, slug, ...file);
  if (!full.startsWith(path.join(CONTENT_DIR, slug) + path.sep)) {
    return NextResponse.json({ error: "Tidak valid" }, { status: 400 });
  }
  const type = TYPES[path.extname(full).toLowerCase()];
  if (!type) return NextResponse.json({ error: "Tidak valid" }, { status: 400 });
  try {
    const data = await readFile(full);
    return new NextResponse(data, {
      headers: {
        "Content-Type": type,
        "Cache-Control": "private, max-age=86400",
        "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'",
      },
    });
  } catch {
    return NextResponse.json({ error: "Tidak ditemukan" }, { status: 404 });
  }
}
