import type { Metadata } from "next";
import { getSettings } from "@/lib/settings";
import { SettingsForm } from "../forms";

export const metadata: Metadata = { title: "Pengaturan" };

export default async function SettingsPage() {
  const s = await getSettings();
  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-bold">Pengaturan pembayaran</h1>
      <div className="card p-5">
        <SettingsForm
          values={{
            price: s.price,
            bankAccounts: s.bankAccounts.map((b) => `${b.bank} | ${b.number} | ${b.holder}`).join("\n"),
            adminWhatsapp: s.adminWhatsapp,
            accessDays: s.accessDays,
            paymentDeadlineHours: s.paymentDeadlineHours,
          }}
        />
      </div>
    </div>
  );
}
