import "server-only";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { eq, sql } from "drizzle-orm";
import { db, schema } from "@/db";
import { validatePackage } from "./content";

export const CONTENT_DIR = path.join(process.cwd(), "content");

export type ImportResult = { ok: true; slug: string; questions: number } | { ok: false; errors: string[] };

/**
 * Impor paket ke database. Paket yang sudah punya percobaan tidak bisa ditimpa
 * (kunci tidak boleh berubah diam-diam); buat paket dengan slug baru.
 */
export async function importPackage(data: unknown, opts: { publish?: boolean } = {}): Promise<ImportResult> {
  const v = validatePackage(data);
  if (!v.ok) return v;
  const { pkg } = v;

  return db.transaction(async (tx) => {
    const [existing] = await tx.select().from(schema.packages).where(eq(schema.packages.slug, pkg.package.slug));
    let packageId: number;
    if (existing) {
      const [{ n }] = await tx
        .select({ n: sql<number>`count(*)::int` })
        .from(schema.attempts)
        .where(eq(schema.attempts.packageId, existing.id));
      if (n > 0) {
        return {
          ok: false as const,
          errors: [`Paket "${pkg.package.slug}" sudah punya ${n} percobaan. Impor sebagai slug baru (mis. ${pkg.package.slug}-v2).`],
        };
      }
      await tx.delete(schema.questions).where(eq(schema.questions.packageId, existing.id));
      await tx
        .update(schema.packages)
        .set({
          title: pkg.package.title,
          type: pkg.package.type,
          free: pkg.package.free,
          durationMin: pkg.package.durationMin,
          version: existing.version + 1,
          status: opts.publish ? "published" : existing.status,
          updatedAt: new Date(),
        })
        .where(eq(schema.packages.id, existing.id));
      packageId = existing.id;
    } else {
      const [created] = await tx
        .insert(schema.packages)
        .values({
          slug: pkg.package.slug,
          title: pkg.package.title,
          type: pkg.package.type,
          free: pkg.package.free,
          durationMin: pkg.package.durationMin,
          status: opts.publish ? "published" : "draft",
        })
        .returning();
      packageId = created.id;
    }

    for (const q of pkg.questions) {
      const [row] = await tx
        .insert(schema.questions)
        .values({
          packageId,
          number: q.number,
          subtest: q.subtest,
          subtopic: q.subtopic,
          difficulty: q.difficulty ?? null,
          body: q.body,
          image: q.image ?? null,
          explanation: q.explanation,
          source: q.source ?? null,
        })
        .returning({ id: schema.questions.id });
      await tx.insert(schema.options).values(
        q.options.map((o) => ({
          questionId: row.id,
          label: o.label,
          body: o.body,
          image: o.image ?? null,
          isCorrect: q.subtest === "TKP" ? false : o.correct === true,
          score: q.subtest === "TKP" ? (o.score ?? null) : null,
        })),
      );
    }
    return { ok: true as const, slug: pkg.package.slug, questions: pkg.questions.length };
  });
}

/** Saat server pertama kali jalan: impor paket dari content/ bila belum ada di database. */
export async function seedPackagesFromContent(slugs: string[]) {
  for (const slug of slugs) {
    const [exists] = await db.select({ id: schema.packages.id }).from(schema.packages).where(eq(schema.packages.slug, slug));
    if (exists) continue;
    try {
      const raw = await readFile(path.join(CONTENT_DIR, slug, "package.json"), "utf8");
      const res = await importPackage(JSON.parse(raw), { publish: true });
      console.log(`[seed] ${slug}:`, res.ok ? `${res.questions} soal diimpor` : res.errors.join("; "));
    } catch (e) {
      console.warn(`[seed] ${slug} dilewati:`, (e as Error).message);
    }
  }
}
