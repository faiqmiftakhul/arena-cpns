import { readFile } from "node:fs/promises";
import path from "node:path";
import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db, schema } from "@/db";
import { apiAdmin } from "@/lib/access";
import { UPLOAD_DIR } from "@/lib/payment";

const TYPES: Record<string, string> = { ".jpg": "image/jpeg", ".png": "image/png", ".webp": "image/webp" };

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { error } = await apiAdmin();
  if (error) return error;
  const id = Number((await params).id);
  if (!Number.isInteger(id)) return NextResponse.json({ error: "Tidak valid" }, { status: 400 });
  const [p] = await db.select().from(schema.payments).where(eq(schema.payments.id, id));
  if (!p?.proofPath) return NextResponse.json({ error: "Tidak ditemukan" }, { status: 404 });
  const file = path.join(UPLOAD_DIR, path.basename(p.proofPath));
  try {
    const data = await readFile(file);
    return new NextResponse(data, {
      headers: {
        "Content-Type": TYPES[path.extname(file)] ?? "application/octet-stream",
        "Cache-Control": "private, no-store",
      },
    });
  } catch {
    return NextResponse.json({ error: "File tidak ditemukan" }, { status: 404 });
  }
}
