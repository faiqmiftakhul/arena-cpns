import { NextResponse } from "next/server";
import { z } from "zod";
import { accessState, apiLogin } from "@/lib/access";
import { confirmPayment } from "@/lib/payment";

const fields = z.object({
  senderName: z.string().trim().min(2).max(100),
  senderBank: z.string().trim().min(2).max(60),
  transferDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
});

export async function POST(req: Request) {
  const { user, error } = await apiLogin();
  if (error) return error;
  if (accessState(user) === "blocked") {
    return NextResponse.json({ error: "Akses akun ini diblokir. Hubungi admin." }, { status: 403 });
  }
  const form = await req.formData().catch(() => null);
  if (!form) return NextResponse.json({ error: "Permintaan tidak valid" }, { status: 400 });
  const parsed = fields.safeParse({
    senderName: form.get("senderName"),
    senderBank: form.get("senderBank"),
    transferDate: form.get("transferDate"),
  });
  const file = form.get("proof");
  if (!parsed.success || !(file instanceof File) || file.size === 0) {
    return NextResponse.json({ error: "Lengkapi semua isian dan unggah bukti transfer." }, { status: 400 });
  }
  const res = await confirmPayment(user, { ...parsed.data, file });
  if (!res.ok) return NextResponse.json({ error: res.error }, { status: 400 });
  return NextResponse.json({ ok: true });
}
