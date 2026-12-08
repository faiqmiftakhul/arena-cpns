"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";

export function StartExam({ slug }: { slug: string }) {
  const router = useRouter();
  const [agree, setAgree] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function start() {
    setBusy(true);
    setError(null);
    const res = await fetch("/api/attempts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ slug }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      setError(data.error ?? "Gagal memulai. Coba lagi.");
      setBusy(false);
      return;
    }
    router.push(`/ujian/${data.id}`);
  }

  return (
    <div className="space-y-3">
      <label className="flex items-start gap-3 text-sm">
        <input
          type="checkbox"
          checked={agree}
          onChange={(e) => setAgree(e.target.checked)}
          className="mt-0.5 size-5 accent-brand"
        />
        <span>Saya sudah membaca tata tertib dan siap mengerjakan selama 100 menit.</span>
      </label>
      {error && <p className="text-sm text-danger">{error}</p>}
      <button type="button" className="btn-primary" disabled={!agree || busy} onClick={start}>
        {busy ? "Menyiapkan soal…" : "Mulai Sekarang"}
      </button>
    </div>
  );
}
