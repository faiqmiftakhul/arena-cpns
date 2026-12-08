// Gabungkan content/<slug>/{twk,tiu,tkp}.json menjadi content/<slug>/package.json dan validasi.
// Pemakaian: npm run content:build -- skd-1 "SKD Paket 1"
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { validatePackage } from "../src/lib/content";

const slug = process.argv[2] ?? "skd-1";
const title = process.argv[3] ?? "SKD Paket 1";
const dir = path.join(process.cwd(), "content", slug);

const questions = ["twk.json", "tiu.json", "tkp.json"].flatMap((f) =>
  JSON.parse(readFileSync(path.join(dir, f), "utf8")),
);
questions.sort((a: { number: number }, b: { number: number }) => a.number - b.number);

const data = { package: { slug, title, durationMin: 100 }, questions };
const v = validatePackage(data);
if (!v.ok) {
  console.error("Validasi gagal:\n- " + v.errors.join("\n- "));
  process.exit(1);
}

const missing: string[] = [];
for (const q of questions) {
  for (const img of [q.image, ...q.options.map((o: { image?: string | null }) => o.image)]) {
    if (img && !existsSync(path.join(dir, img))) missing.push(`Soal ${q.number}: ${img}`);
  }
}
if (missing.length) {
  console.error("Gambar tidak ditemukan:\n- " + missing.join("\n- "));
  process.exit(1);
}

writeFileSync(path.join(dir, "package.json"), JSON.stringify(data, null, 2) + "\n");
console.log(`OK: ${questions.length} soal ditulis ke content/${slug}/package.json`);
