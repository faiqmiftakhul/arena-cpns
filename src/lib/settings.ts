import "server-only";
import { eq } from "drizzle-orm";
import { db, schema } from "@/db";

export type BankAccount = { bank: string; number: string; holder: string };

export type AppSettings = {
  acceptNewSignups: boolean;
  price: number;
  bankAccounts: BankAccount[];
  adminWhatsapp: string;
  accessDays: number;
  paymentDeadlineHours: number;
};

export const DEFAULT_SETTINGS: AppSettings = {
  acceptNewSignups: true,
  price: 0,
  bankAccounts: [],
  adminWhatsapp: "",
  accessDays: 30,
  paymentDeadlineHours: 24,
};

export async function getSettings(): Promise<AppSettings> {
  const rows = await db.select().from(schema.settings);
  const merged: Record<string, unknown> = { ...DEFAULT_SETTINGS };
  for (const r of rows) merged[r.key] = r.value;
  return merged as AppSettings;
}

export async function saveSettings(patch: Partial<AppSettings>) {
  for (const [key, value] of Object.entries(patch)) {
    if (value === undefined) continue;
    await db
      .insert(schema.settings)
      .values({ key, value })
      .onConflictDoUpdate({ target: schema.settings.key, set: { value, updatedAt: new Date() } });
  }
}

export async function getSetting<K extends keyof AppSettings>(key: K): Promise<AppSettings[K]> {
  const [row] = await db.select().from(schema.settings).where(eq(schema.settings.key, key));
  return (row?.value as AppSettings[K]) ?? DEFAULT_SETTINGS[key];
}
