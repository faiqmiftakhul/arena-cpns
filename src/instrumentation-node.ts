// Tugas awal server (khusus runtime Node.js): migrasi, impor paket soal, dan job penutup sesi.
import path from "node:path";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { db } from "@/db";
import { finalizeExpiredAttempts } from "@/lib/exam";
import { seedPackagesFromContent } from "@/lib/import";

export async function startup() {
  if (!process.env.DATABASE_URL) {
    console.warn("[startup] DATABASE_URL kosong, migrasi dilewati");
    return;
  }

  await migrate(db, { migrationsFolder: path.join(process.cwd(), "drizzle") });
  console.log("[startup] migrasi database selesai");

  await seedPackagesFromContent((process.env.SEED_PACKAGES ?? "skd-1,skd-2,skd-3,mini-1").split(",").filter(Boolean));

  // Kumpulkan otomatis sesi yang lewat batas waktu, tiap menit.
  const g = globalThis as unknown as { __arenaJob?: NodeJS.Timeout };
  if (!g.__arenaJob) {
    g.__arenaJob = setInterval(() => {
      finalizeExpiredAttempts()
        .then((n) => n && console.log(`[job] ${n} sesi kedaluwarsa dikumpulkan`))
        .catch((e) => console.error("[job] gagal:", e));
    }, 60_000);
  }
}
