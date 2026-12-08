"use client";
import { useActionState, useState } from "react";
import {
  addAllowedEmails,
  importPackageAction,
  rejectPaymentAction,
  saveSettingsAction,
  type ActionState,
} from "./actions";

function Feedback({ state }: { state: ActionState }) {
  if (!state) return null;
  return (
    <div
      role="status"
      className={`rounded-md px-3 py-2 text-sm ${state.ok ? "bg-greens text-green" : "bg-danger-bg text-danger"}`}
    >
      {state.message}
      {state.errors && state.errors.length > 0 && (
        <ul className="mt-1 list-disc pl-5 text-xs">
          {state.errors.slice(0, 30).map((e) => (
            <li key={e}>{e}</li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function AddEmailsForm() {
  const [state, action, pending] = useActionState(addAllowedEmails, null);
  return (
    <form action={action} className="space-y-3">
      <div>
        <label htmlFor="emails" className="label">
          Email Google (satu per baris atau dipisah koma)
        </label>
        <textarea id="emails" name="emails" rows={4} required className="input py-2" placeholder={"teman1@gmail.com\nteman2@gmail.com"} />
      </div>
      <div className="flex flex-wrap items-end gap-3">
        <div>
          <label htmlFor="expires" className="label">
            Akses sampai (opsional)
          </label>
          <input id="expires" name="expires" type="date" className="input" />
        </div>
        <button type="submit" className="btn-primary" disabled={pending}>
          {pending ? "Menyimpan…" : "Tambahkan & setujui"}
        </button>
      </div>
      <Feedback state={state} />
    </form>
  );
}

export function RejectPaymentForm({ id }: { id: number }) {
  const [open, setOpen] = useState(false);
  const [state, action, pending] = useActionState(rejectPaymentAction, null);
  if (!open)
    return (
      <button type="button" className="btn-secondary text-danger" onClick={() => setOpen(true)}>
        Tolak
      </button>
    );
  return (
    <form action={action} className="flex w-full flex-wrap gap-2">
      <input type="hidden" name="id" value={id} />
      <input name="reason" required minLength={3} placeholder="Alasan, mis. nominal tidak cocok" className="input min-w-0 flex-1" />
      <button type="submit" className="btn-danger" disabled={pending}>
        Kirim penolakan
      </button>
      <button type="button" className="btn-secondary" onClick={() => setOpen(false)}>
        Batal
      </button>
      {state && !state.ok && <Feedback state={state} />}
    </form>
  );
}

type SettingsValues = {
  price: number;
  bankAccounts: string;
  adminWhatsapp: string;
  accessDays: number;
  paymentDeadlineHours: number;
};

export function SettingsForm({ values }: { values: SettingsValues }) {
  const [state, action, pending] = useActionState(saveSettingsAction, null);
  return (
    <form action={action} className="grid max-w-2xl gap-4">
      <div>
        <label htmlFor="price" className="label">
          Harga paket (Rp)
        </label>
        <input id="price" name="price" inputMode="numeric" defaultValue={values.price || ""} placeholder="mis. 50000" className="input" />
        <p className="mt-1 text-xs text-slate">Kosongkan atau 0 untuk menyembunyikan instruksi pembayaran.</p>
      </div>
      <div>
        <label htmlFor="bankAccounts" className="label">
          Rekening / e-wallet tujuan (satu per baris: Bank | Nomor | Atas nama)
        </label>
        <textarea
          id="bankAccounts"
          name="bankAccounts"
          rows={3}
          defaultValue={values.bankAccounts}
          placeholder="BCA | 1234567890 | Nama Pemilik"
          className="input py-2 font-mono"
        />
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        <div>
          <label htmlFor="adminWhatsapp" className="label">
            WhatsApp admin
          </label>
          <input id="adminWhatsapp" name="adminWhatsapp" defaultValue={values.adminWhatsapp} placeholder="0812xxxx" className="input" />
        </div>
        <div>
          <label htmlFor="accessDays" className="label">
            Masa akses (hari)
          </label>
          <input id="accessDays" name="accessDays" type="number" min={0} defaultValue={values.accessDays} className="input" />
          <p className="mt-1 text-xs text-slate">0 = tanpa batas</p>
        </div>
        <div>
          <label htmlFor="paymentDeadlineHours" className="label">
            Batas waktu bayar (jam)
          </label>
          <input
            id="paymentDeadlineHours"
            name="paymentDeadlineHours"
            type="number"
            min={1}
            defaultValue={values.paymentDeadlineHours}
            className="input"
          />
        </div>
      </div>
      <div>
        <button type="submit" className="btn-primary" disabled={pending}>
          {pending ? "Menyimpan…" : "Simpan pengaturan"}
        </button>
      </div>
      <Feedback state={state} />
    </form>
  );
}

export function ImportForm() {
  const [state, action, pending] = useActionState(importPackageAction, null);
  return (
    <form action={action} className="space-y-3">
      <input
        name="file"
        type="file"
        accept="application/json,.json"
        required
        className="block w-full text-sm file:mr-3 file:rounded-sm file:border-0 file:bg-brand-tint file:px-3 file:py-2 file:font-semibold file:text-brand"
      />
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" name="publish" className="size-4 accent-brand" /> Langsung terbitkan
      </label>
      <button type="submit" className="btn-primary" disabled={pending}>
        {pending ? "Memvalidasi…" : "Impor paket"}
      </button>
      <Feedback state={state} />
    </form>
  );
}
