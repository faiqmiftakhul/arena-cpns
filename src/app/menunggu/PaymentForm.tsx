"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";

export function PaymentForm() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const today = new Date().toLocaleDateString("sv-SE", { timeZone: "Asia/Jakarta" });

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    const form = new FormData(e.currentTarget);
    const file = form.get("proof");
    if (file instanceof File && file.size > 2 * 1024 * 1024) {
      setError("Ukuran file maksimal 2 MB.");
      return;
    }
    setBusy(true);
    const res = await fetch("/api/payment/confirm", { method: "POST", body: form }).catch(() => null);
    const data = res ? await res.json().catch(() => ({})) : {};
    if (!res || !res.ok) {
      setError(data.error ?? "Gagal mengirim. Periksa koneksi lalu coba lagi.");
      setBusy(false);
      return;
    }
    router.refresh();
  }

  return (
    <form onSubmit={onSubmit} className="mt-4 grid gap-4 sm:grid-cols-2">
      <div>
        <label htmlFor="senderName" className="label">
          Nama pemilik rekening pengirim
        </label>
        <input id="senderName" name="senderName" required minLength={2} maxLength={100} className="input" autoComplete="name" />
      </div>
      <div>
        <label htmlFor="senderBank" className="label">
          Bank / e-wallet asal
        </label>
        <input id="senderBank" name="senderBank" required minLength={2} maxLength={60} placeholder="mis. BCA, DANA" className="input" />
      </div>
      <div>
        <label htmlFor="transferDate" className="label">
          Tanggal transfer
        </label>
        <input id="transferDate" name="transferDate" type="date" required max={today} defaultValue={today} className="input" />
      </div>
      <div>
        <label htmlFor="proof" className="label">
          Bukti transfer (JPG/PNG/WebP, maks. 2 MB)
        </label>
        <input
          id="proof"
          name="proof"
          type="file"
          required
          accept="image/jpeg,image/png,image/webp"
          className="block w-full text-sm file:mr-3 file:rounded-sm file:border-0 file:bg-brand-tint file:px-3 file:py-2 file:font-semibold file:text-brand"
        />
      </div>
      {error && (
        <p role="alert" className="text-sm text-danger sm:col-span-2">
          {error}
        </p>
      )}
      <div className="sm:col-span-2">
        <button type="submit" className="btn-primary" disabled={busy}>
          {busy ? "Mengirim…" : "Kirim konfirmasi"}
        </button>
      </div>
    </form>
  );
}
