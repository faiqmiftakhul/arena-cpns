# Format bank soal Arena CPNS

Satu paket = satu folder di `content/<slug>/`, berisi:

- `twk.json`, `tiu.json`, `tkp.json` — soal per materi (array JSON).
- `img/` — gambar SVG untuk soal figural.

Skrip `npm run content:build -- skd-1` menggabungkan ketiganya menjadi `content/skd-1/package.json`, memvalidasi, dan file itu yang diimpor lewat panel admin (atau `npm run db:seed`).

## Bentuk satu soal

```json
{
  "number": 31,
  "subtest": "TIU",
  "subtopic": "deret_angka",
  "difficulty": "sedang",
  "body": "Teks soal. Baris baru memakai \\n.",
  "image": null,
  "options": [
    { "label": "A", "body": "12", "image": null, "correct": false },
    { "label": "B", "body": "14", "image": null, "correct": true },
    { "label": "C", "body": "16", "image": null, "correct": false },
    { "label": "D", "body": "18", "image": null, "correct": false },
    { "label": "E", "body": "20", "image": null, "correct": false }
  ],
  "explanation": "Pembahasan: alasan kunci benar dan mengapa opsi lain salah.",
  "source": "Opsional. Rujukan fakta, mis. UUD 1945 Pasal 1 ayat (3)."
}
```

Aturan:

- `number`: TWK 1–30, TIU 31–65, TKP 66–110. Unik dan berurutan.
- `subtest`: `TWK` | `TIU` | `TKP`.
- `difficulty`: `mudah` | `sedang` | `sulit` (TKP boleh `sedang` semua).
- `options`: tepat 5, label `A`–`E` berurutan.
- TWK dan TIU: tepat satu opsi `"correct": true`, sisanya `false`. Jangan isi `score`.
- TKP: tiap opsi punya `"score"` 1–5, kelimanya berbeda (permutasi 1,2,3,4,5). Jangan isi `correct`. Sebar posisi opsi bernilai 5 secara merata di A–E.
- Posisi kunci TWK/TIU disebar merata di A–E (tiap huruf kira-kira 20%).
- `image` (soal atau opsi): path relatif `img/<nama>.svg` atau `null`.
- Teks dalam Bahasa Indonesia baku (EYD V). Tanpa HTML, tanpa Markdown.

## Sub-materi (slug dan jumlah untuk paket SKD 1)

| Materi | Slug | Jumlah |
| --- | --- | --- |
| TWK | `nasionalisme` | 6 |
| TWK | `integritas` | 6 |
| TWK | `bela_negara` | 6 |
| TWK | `empat_konsensus` | 6 |
| TWK | `bahasa_indonesia` | 6 |
| TIU | `silogisme` | 4 |
| TIU | `penalaran_induktif` | 4 |
| TIU | `analitis` | 4 |
| TIU | `berhitung` | 4 |
| TIU | `deret_angka` | 4 |
| TIU | `perbandingan_kuantitatif` | 3 |
| TIU | `soal_cerita` | 3 |
| TIU | `serial` | 3 |
| TIU | `analogi` | 3 |
| TIU | `penalaran_matriks` | 3 |
| TKP | `pelayanan_publik` | 8 |
| TKP | `jejaring_kerja` | 7 |
| TKP | `sosial_budaya` | 7 |
| TKP | `adaptasi_tik` | 8 |
| TKP | `profesionalisme` | 8 |
| TKP | `anti_radikalisme` | 7 |
