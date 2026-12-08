import { z } from "zod";
import { firstNumbers, rulesFor, SUBTESTS, SUBTOPICS } from "./skd";

const LABELS = ["A", "B", "C", "D", "E"] as const;

const optionSchema = z.object({
  label: z.enum(LABELS),
  body: z.string(),
  image: z.string().nullable().optional(),
  correct: z.boolean().optional(),
  score: z.number().int().min(1).max(5).optional(),
});

export const questionSchema = z.object({
  number: z.number().int().min(1),
  subtest: z.enum(["TWK", "TIU", "TKP"]),
  subtopic: z.string(),
  difficulty: z.enum(["mudah", "sedang", "sulit"]).nullable().optional(),
  body: z.string().min(1),
  image: z.string().nullable().optional(),
  options: z.array(optionSchema).length(5),
  explanation: z.string().default(""),
  source: z.string().nullable().optional(),
});

export const packageFileSchema = z.object({
  package: z.object({
    slug: z.string().regex(/^[a-z0-9-]+$/),
    title: z.string().min(1),
    type: z.enum(["SKD", "MINI"]).default("SKD"),
    free: z.boolean().default(false),
    durationMin: z.number().int().positive(),
  }),
  questions: z.array(questionSchema),
});

export type QuestionInput = z.infer<typeof questionSchema>;
export type PackageFile = z.infer<typeof packageFileSchema>;

/** Validasi aturan paket (SKD 110 soal atau mini 30 soal). Mengembalikan daftar kesalahan (kosong berarti valid). */
export function validatePackage(data: unknown): { ok: true; pkg: PackageFile } | { ok: false; errors: string[] } {
  const parsed = packageFileSchema.safeParse(data);
  if (!parsed.success) {
    return {
      ok: false,
      errors: parsed.error.issues.slice(0, 50).map((i) => `${i.path.join(".")}: ${i.message}`),
    };
  }
  const pkg = parsed.data;
  const errors: string[] = [];
  const qs = [...pkg.questions].sort((a, b) => a.number - b.number);
  const rules = rulesFor(pkg.package.type);
  const first = firstNumbers(rules);

  if (qs.length !== rules.totalQuestions) {
    errors.push(`Jumlah soal ${qs.length}, seharusnya ${rules.totalQuestions}.`);
  }
  for (const st of SUBTESTS) {
    const n = qs.filter((q) => q.subtest === st).length;
    if (n !== rules.subtests[st].count) {
      errors.push(`Jumlah soal ${st} ${n}, seharusnya ${rules.subtests[st].count}.`);
    }
  }
  qs.forEach((q, i) => {
    const tag = `Soal ${q.number}`;
    if (q.number !== i + 1) errors.push(`${tag}: nomor tidak berurutan (diharapkan ${i + 1}).`);
    const expected = q.number >= first.TKP ? "TKP" : q.number >= first.TIU ? "TIU" : "TWK";
    if (q.subtest !== expected) errors.push(`${tag}: materi ${q.subtest}, seharusnya ${expected}.`);
    const sub = SUBTOPICS[q.subtopic];
    if (!sub) errors.push(`${tag}: sub-materi "${q.subtopic}" tidak dikenal.`);
    else if (sub.subtest !== q.subtest) errors.push(`${tag}: sub-materi "${q.subtopic}" bukan milik ${q.subtest}.`);
    const labels = q.options.map((o) => o.label).join("");
    if (labels !== "ABCDE") errors.push(`${tag}: label opsi harus A–E berurutan.`);
    if (q.subtest === "TKP") {
      const scores = q.options.map((o) => o.score).sort();
      if (scores.join(",") !== "1,2,3,4,5") errors.push(`${tag}: bobot TKP harus 1–5 dan berbeda semua.`);
    } else {
      const correct = q.options.filter((o) => o.correct === true).length;
      if (correct !== 1) errors.push(`${tag}: harus tepat satu kunci jawaban (ditemukan ${correct}).`);
    }
  });

  return errors.length ? { ok: false, errors } : { ok: true, pkg };
}
