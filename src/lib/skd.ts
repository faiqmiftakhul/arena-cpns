// Ketentuan SKD sesuai KepmenPANRB Nomor 674 Tahun 2026 (Lampiran I huruf F dan Lampiran II).

export type Subtest = "TWK" | "TIU" | "TKP";

export const SUBTESTS: Subtest[] = ["TWK", "TIU", "TKP"];

export const SKD_RULES = {
  durationMin: 100,
  totalQuestions: 110,
  maxTotal: 550,
  subtests: {
    TWK: { name: "Tes Wawasan Kebangsaan", count: 30, max: 150, threshold: 65 },
    TIU: { name: "Tes Intelegensia Umum", count: 35, max: 175, threshold: 80 },
    TKP: { name: "Tes Karakteristik Pribadi", count: 45, max: 225, threshold: 166 },
  },
} as const;

export const SPECIAL_THRESHOLDS = [
  { label: "Lulusan cum laude dan diaspora", total: 311, tiu: 85 },
  { label: "Penyandang disabilitas dan putra/putri Papua", total: 286, tiu: 60 },
] as const;

export const SUBTOPICS: Record<string, { subtest: Subtest; label: string; count: number }> = {
  nasionalisme: { subtest: "TWK", label: "Nasionalisme", count: 6 },
  integritas: { subtest: "TWK", label: "Integritas", count: 6 },
  bela_negara: { subtest: "TWK", label: "Bela negara", count: 6 },
  empat_konsensus: { subtest: "TWK", label: "Empat konsensus kebangsaan", count: 6 },
  bahasa_indonesia: { subtest: "TWK", label: "Bahasa Indonesia", count: 6 },
  silogisme: { subtest: "TIU", label: "Silogisme", count: 4 },
  penalaran_induktif: { subtest: "TIU", label: "Penalaran induktif", count: 4 },
  analitis: { subtest: "TIU", label: "Analitis", count: 4 },
  berhitung: { subtest: "TIU", label: "Berhitung", count: 4 },
  deret_angka: { subtest: "TIU", label: "Deret angka", count: 4 },
  perbandingan_kuantitatif: { subtest: "TIU", label: "Perbandingan kuantitatif", count: 3 },
  soal_cerita: { subtest: "TIU", label: "Soal cerita", count: 3 },
  serial: { subtest: "TIU", label: "Figural: serial", count: 3 },
  analogi: { subtest: "TIU", label: "Figural: analogi", count: 3 },
  penalaran_matriks: { subtest: "TIU", label: "Figural: penalaran matriks", count: 3 },
  pelayanan_publik: { subtest: "TKP", label: "Pelayanan publik", count: 8 },
  jejaring_kerja: { subtest: "TKP", label: "Jejaring kerja", count: 7 },
  sosial_budaya: { subtest: "TKP", label: "Sosial budaya", count: 7 },
  adaptasi_tik: { subtest: "TKP", label: "Adaptasi TIK", count: 8 },
  profesionalisme: { subtest: "TKP", label: "Profesionalisme", count: 8 },
  anti_radikalisme: { subtest: "TKP", label: "Anti radikalisme", count: 7 },
};

export function isPassed(s: { TWK: number; TIU: number; TKP: number }) {
  return (
    s.TWK >= SKD_RULES.subtests.TWK.threshold &&
    s.TIU >= SKD_RULES.subtests.TIU.threshold &&
    s.TKP >= SKD_RULES.subtests.TKP.threshold
  );
}
