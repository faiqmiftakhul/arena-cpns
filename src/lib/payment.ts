import "server-only";
import { randomBytes } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { and, desc, eq, inArray } from "drizzle-orm";
import { db, schema } from "@/db";
import type { Payment, User } from "@/db/schema";
import { getSettings } from "./settings";

export const UPLOAD_DIR = process.env.UPLOAD_DIR ?? path.join(process.cwd(), "data", "uploads");
export const MAX_PROOF_BYTES = 2 * 1024 * 1024;
/** Tentukan jenis gambar dari isi file (bukan dari MIME kiriman browser yang bisa dipalsukan). */
function sniffImageExt(b: Buffer): ".jpg" | ".png" | ".webp" | null {
  if (b.length >= 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return ".jpg";
  if (b.length >= 8 && b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return ".png";
  if (b.length >= 12 && b.toString("latin1", 0, 4) === "RIFF" && b.toString("latin1", 8, 12) === "WEBP") return ".webp";
  return null;
}

export async function latestPayment(userId: string) {
  const [p] = await db
    .select()
    .from(schema.payments)
    .where(eq(schema.payments.userId, userId))
    .orderBy(desc(schema.payments.createdAt))
    .limit(1);
  return p ?? null;
}

async function pickUniqueCode(amount: number) {
  const open = await db
    .select({ totalDue: schema.payments.totalDue })
    .from(schema.payments)
    .where(inArray(schema.payments.status, ["awaiting", "submitted"]));
  const taken = new Set(open.map((p) => p.totalDue));
  for (let i = 0; i < 50; i++) {
    const code = 1 + Math.floor(Math.random() * 999);
    if (!taken.has(amount + code)) return code;
  }
  return 1 + Math.floor(Math.random() * 999);
}

/**
 * Tagihan aktif peserta. Dibuat bila belum ada, dan kode unik diperbarui bila
 * tagihan lama lewat batas waktu bayar. Mengembalikan null bila harga belum diatur.
 */
export async function getOrCreateInvoice(user: User): Promise<Payment | null> {
  const s = await getSettings();
  if (!s.price || s.price <= 0) return null;
  const last = await latestPayment(user.id);

  if (last && (last.status === "submitted" || last.status === "rejected")) return last;

  if (last && last.status === "awaiting") {
    const ageH = (Date.now() - last.createdAt.getTime()) / 3_600_000;
    if (ageH <= s.paymentDeadlineHours && last.amount === s.price) return last;
    const code = await pickUniqueCode(s.price);
    const [renewed] = await db
      .update(schema.payments)
      .set({ amount: s.price, uniqueCode: code, totalDue: s.price + code, createdAt: new Date(), updatedAt: new Date() })
      .where(eq(schema.payments.id, last.id))
      .returning();
    return renewed;
  }

  // Belum pernah bayar, atau pembayaran terakhir sudah terverifikasi (perpanjangan akses).
  const code = await pickUniqueCode(s.price);
  const [created] = await db
    .insert(schema.payments)
    .values({ userId: user.id, amount: s.price, uniqueCode: code, totalDue: s.price + code })
    .returning();
  return created;
}

export type ConfirmInput = { senderName: string; senderBank: string; transferDate: string; file: File };

export async function confirmPayment(user: User, input: ConfirmInput) {
  const inv = await getOrCreateInvoice(user);
  if (!inv) return { ok: false as const, error: "Instruksi pembayaran belum tersedia. Hubungi admin." };
  if (input.file.size > MAX_PROOF_BYTES) return { ok: false as const, error: "Ukuran file maksimal 2 MB." };
  const bytes = Buffer.from(await input.file.arrayBuffer());
  const ext = sniffImageExt(bytes);
  if (!ext) return { ok: false as const, error: "Bukti transfer harus berupa JPG, PNG, atau WebP." };

  await mkdir(UPLOAD_DIR, { recursive: true });
  const name = `${inv.id}-${randomBytes(8).toString("hex")}${ext}`;
  await writeFile(path.join(UPLOAD_DIR, name), bytes);

  await db
    .update(schema.payments)
    .set({
      status: "submitted",
      senderName: input.senderName,
      senderBank: input.senderBank,
      transferDate: input.transferDate,
      proofPath: name,
      rejectReason: null,
      submittedAt: new Date(),
      updatedAt: new Date(),
    })
    .where(eq(schema.payments.id, inv.id));
  return { ok: true as const };
}

export async function verifyPayment(adminId: string, paymentId: number) {
  const s = await getSettings();
  return db.transaction(async (tx) => {
    const [p] = await tx
      .select()
      .from(schema.payments)
      .where(and(eq(schema.payments.id, paymentId), eq(schema.payments.status, "submitted")));
    if (!p) return false;
    const [u] = await tx.select().from(schema.users).where(eq(schema.users.id, p.userId));
    // Perpanjangan dihitung dari masa akses yang masih berjalan, bila ada.
    const base = u?.accessExpiresAt && u.accessExpiresAt.getTime() > Date.now() ? u.accessExpiresAt.getTime() : Date.now();
    const expires = s.accessDays > 0 ? new Date(base + s.accessDays * 86_400_000) : null;
    await tx
      .update(schema.payments)
      .set({ status: "verified", verifiedBy: adminId, verifiedAt: new Date(), updatedAt: new Date() })
      .where(eq(schema.payments.id, p.id));
    await tx
      .update(schema.users)
      .set({ status: "approved", accessExpiresAt: expires, approvedBy: adminId, approvedAt: new Date() })
      .where(eq(schema.users.id, p.userId));
    await tx.insert(schema.accessLogs).values({
      adminId,
      userId: p.userId,
      action: "verify_payment",
      detail: `pembayaran #${p.id} Rp${p.totalDue}`,
    });
    return true;
  });
}

export async function rejectPayment(adminId: string, paymentId: number, reason: string) {
  const [p] = await db
    .update(schema.payments)
    .set({ status: "rejected", rejectReason: reason, verifiedBy: adminId, verifiedAt: new Date(), updatedAt: new Date() })
    .where(and(eq(schema.payments.id, paymentId), eq(schema.payments.status, "submitted")))
    .returning();
  if (p) {
    await db.insert(schema.accessLogs).values({
      adminId,
      userId: p.userId,
      action: "reject_payment",
      detail: `pembayaran #${p.id}: ${reason}`,
    });
  }
  return !!p;
}

export function rupiah(n: number) {
  return "Rp" + n.toLocaleString("id-ID");
}
