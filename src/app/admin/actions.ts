"use server";
import { eq, inArray } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db, schema } from "@/db";
import { requireAdmin } from "@/lib/access";
import { isAdminEmail } from "@/lib/auth";
import { cancelActiveAttempts } from "@/lib/exam";
import { importPackage } from "@/lib/import";
import { rejectPayment, verifyPayment } from "@/lib/payment";
import { saveSettings, type BankAccount } from "@/lib/settings";

export type ActionState = { ok?: boolean; message?: string; errors?: string[] } | null;

const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function parseDate(v: FormDataEntryValue | null): Date | null {
  if (!v || typeof v !== "string" || !v) return null;
  // Tanggal dari input diartikan sebagai akhir hari WIB.
  const d = new Date(`${v}T23:59:59+07:00`);
  return Number.isNaN(d.getTime()) ? null : d;
}

async function log(adminId: string, userId: string | null, action: string, detail?: string) {
  await db.insert(schema.accessLogs).values({ adminId, userId, action, detail });
}

/* ---------- Pengguna ---------- */

export async function addAllowedEmails(_prev: ActionState, form: FormData): Promise<ActionState> {
  const admin = await requireAdmin();
  const raw = String(form.get("emails") ?? "");
  const expires = parseDate(form.get("expires"));
  const emails = [...new Set(raw.split(/[\s,;]+/).map((e) => e.trim().toLowerCase()).filter(Boolean))];
  const invalid = emails.filter((e) => !emailRe.test(e));
  const valid = emails.filter((e) => emailRe.test(e));
  if (!valid.length) return { ok: false, message: "Tidak ada email valid.", errors: invalid };

  const existing = await db.select().from(schema.users).where(inArray(schema.users.email, valid));
  const existingSet = new Set(existing.map((u) => u.email));
  if (existing.length) {
    await db
      .update(schema.users)
      .set({ status: "approved", accessExpiresAt: expires, approvedBy: admin.id, approvedAt: new Date() })
      .where(inArray(schema.users.id, existing.map((u) => u.id)));
    for (const u of existing) await log(admin.id, u.id, "approve", "lewat tambah email");
  }
  const fresh = valid.filter((e) => !existingSet.has(e));
  if (fresh.length) {
    await db
      .insert(schema.allowedEmails)
      .values(fresh.map((email) => ({ email, accessExpiresAt: expires, addedBy: admin.id })))
      .onConflictDoUpdate({ target: schema.allowedEmails.email, set: { accessExpiresAt: expires, addedBy: admin.id } });
  }
  revalidatePath("/admin/pengguna");
  return {
    ok: true,
    message: `${existing.length} akun langsung disetujui, ${fresh.length} email masuk daftar izin.`,
    errors: invalid.length ? [`Dilewati (format salah): ${invalid.join(", ")}`] : undefined,
  };
}

export async function removeAllowedEmail(form: FormData) {
  await requireAdmin();
  const email = String(form.get("email") ?? "");
  await db.delete(schema.allowedEmails).where(eq(schema.allowedEmails.email, email));
  revalidatePath("/admin/pengguna");
}

const userAction = z.object({
  ids: z.array(z.string().min(1)).min(1),
  action: z.enum(["approve", "block", "pending"]),
});

export async function updateUsers(form: FormData) {
  const admin = await requireAdmin();
  const parsed = userAction.safeParse({ ids: form.getAll("ids").map(String), action: form.get("action") });
  if (!parsed.success) return;
  const { ids, action } = parsed.data;
  const targets = await db.select().from(schema.users).where(inArray(schema.users.id, ids));
  for (const u of targets) {
    if (isAdminEmail(u.email)) continue; // admin tidak bisa diblokir dari panel
    if (action === "approve") {
      await db
        .update(schema.users)
        .set({ status: "approved", approvedBy: admin.id, approvedAt: new Date() })
        .where(eq(schema.users.id, u.id));
    } else {
      await db.update(schema.users).set({ status: action === "block" ? "blocked" : "pending" }).where(eq(schema.users.id, u.id));
      await cancelActiveAttempts(u.id);
    }
    await log(admin.id, u.id, action);
  }
  revalidatePath("/admin/pengguna");
  revalidatePath("/admin");
}

export async function setUserExpiry(form: FormData) {
  const admin = await requireAdmin();
  const id = String(form.get("id") ?? "");
  const expires = parseDate(form.get("expires"));
  await db.update(schema.users).set({ accessExpiresAt: expires }).where(eq(schema.users.id, id));
  await log(admin.id, id, "set_expiry", expires?.toISOString() ?? "tanpa batas");
  revalidatePath("/admin/pengguna");
}

export async function toggleSignups(form: FormData) {
  await requireAdmin();
  await saveSettings({ acceptNewSignups: form.get("value") === "on" });
  revalidatePath("/admin/pengguna");
}

/* ---------- Pembayaran ---------- */

export async function verifyPaymentAction(form: FormData) {
  const admin = await requireAdmin();
  const id = Number(form.get("id"));
  if (Number.isInteger(id)) await verifyPayment(admin.id, id);
  revalidatePath("/admin/pembayaran");
  revalidatePath("/admin");
}

export async function rejectPaymentAction(_prev: ActionState, form: FormData): Promise<ActionState> {
  const admin = await requireAdmin();
  const id = Number(form.get("id"));
  const reason = String(form.get("reason") ?? "").trim();
  if (reason.length < 3) return { ok: false, message: "Alasan penolakan wajib diisi." };
  await rejectPayment(admin.id, id, reason);
  revalidatePath("/admin/pembayaran");
  return { ok: true };
}

/* ---------- Pengaturan ---------- */

export async function saveSettingsAction(_prev: ActionState, form: FormData): Promise<ActionState> {
  await requireAdmin();
  const price = Number(String(form.get("price") ?? "0").replace(/\D/g, ""));
  const accessDays = Number(form.get("accessDays"));
  const paymentDeadlineHours = Number(form.get("paymentDeadlineHours"));
  const adminWhatsapp = String(form.get("adminWhatsapp") ?? "").trim();
  const errors: string[] = [];
  const bankAccounts: BankAccount[] = [];
  String(form.get("bankAccounts") ?? "")
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean)
    .forEach((line, i) => {
      const [bank, number, holder] = line.split("|").map((s) => s.trim());
      if (!bank || !number || !holder) errors.push(`Baris rekening ${i + 1} harus berformat: Bank | Nomor | Atas nama`);
      else bankAccounts.push({ bank, number, holder });
    });
  if (!Number.isInteger(accessDays) || accessDays < 0 || accessDays > 3650) errors.push("Masa akses harus 0–3650 hari.");
  if (!Number.isInteger(paymentDeadlineHours) || paymentDeadlineHours < 1 || paymentDeadlineHours > 720) {
    errors.push("Batas waktu bayar harus 1–720 jam.");
  }
  if (adminWhatsapp && !/^\+?[0-9\s-]{8,20}$/.test(adminWhatsapp)) errors.push("Nomor WhatsApp tidak valid.");
  if (errors.length) return { ok: false, message: "Periksa kembali isian.", errors };
  await saveSettings({ price, accessDays, paymentDeadlineHours, adminWhatsapp, bankAccounts });
  revalidatePath("/admin/pengaturan");
  return { ok: true, message: "Pengaturan disimpan." };
}

/* ---------- Soal ---------- */

export async function importPackageAction(_prev: ActionState, form: FormData): Promise<ActionState> {
  await requireAdmin();
  const file = form.get("file");
  if (!(file instanceof File) || file.size === 0) return { ok: false, message: "Pilih file JSON paket." };
  if (file.size > 5 * 1024 * 1024) return { ok: false, message: "File terlalu besar (maks. 5 MB)." };
  let data: unknown;
  try {
    data = JSON.parse(await file.text());
  } catch {
    return { ok: false, message: "File bukan JSON yang valid." };
  }
  const res = await importPackage(data, { publish: form.get("publish") === "on" });
  revalidatePath("/admin/soal");
  if (!res.ok) return { ok: false, message: "Impor gagal.", errors: res.errors };
  return { ok: true, message: `Paket "${res.slug}" diimpor: ${res.questions} soal.` };
}

export async function setPackageStatus(form: FormData) {
  await requireAdmin();
  const id = Number(form.get("id"));
  const status = form.get("status") === "published" ? "published" : "draft";
  await db.update(schema.packages).set({ status, updatedAt: new Date() }).where(eq(schema.packages.id, id));
  revalidatePath("/admin/soal");
  revalidatePath("/");
}
