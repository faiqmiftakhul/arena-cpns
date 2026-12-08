"use client";
import { useState } from "react";

type Q = {
  id: number;
  number: number;
  subtest: "TWK" | "TIU" | "TKP";
  body: string;
  image: string | null;
  explanation: string;
  source: string | null;
  flagged: boolean;
  chosenLabel: string | null;
  points: number;
  options: { label: string; body: string; image: string | null; isCorrect: boolean; score: number | null }[];
};

const FILTERS = [
  { key: "all", label: "Semua" },
  { key: "wrong", label: "Salah" },
  { key: "empty", label: "Kosong" },
  { key: "flagged", label: "Ragu-ragu" },
] as const;

export function Review({ questions, slug }: { questions: Q[]; slug: string }) {
  const [filter, setFilter] = useState<(typeof FILTERS)[number]["key"]>("wrong");
  const [open, setOpen] = useState(false);
  const isWrong = (q: Q) => q.chosenLabel !== null && (q.subtest === "TKP" ? q.points < 5 : q.points === 0);
  const list = questions.filter((q) =>
    filter === "all" ? true : filter === "wrong" ? isWrong(q) : filter === "empty" ? !q.chosenLabel : q.flagged,
  );
  const img = (p: string | null) => (p ? `/api/img/${slug}/${p}` : null);

  return (
    <section className="card mt-4">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="flex w-full items-center justify-between p-5 text-left"
        aria-expanded={open}
      >
        <h2 className="font-semibold">Pembahasan dan kunci jawaban</h2>
        <span className="text-sm text-brand">{open ? "Sembunyikan ▲" : "Tampilkan ▼"}</span>
      </button>
      {open && (
        <div className="border-t border-line p-5">
          <div className="mb-4 flex flex-wrap gap-2" role="tablist">
            {FILTERS.map((f) => {
              const n = questions.filter((q) =>
                f.key === "all" ? true : f.key === "wrong" ? isWrong(q) : f.key === "empty" ? !q.chosenLabel : q.flagged,
              ).length;
              return (
                <button
                  key={f.key}
                  type="button"
                  role="tab"
                  aria-selected={filter === f.key}
                  onClick={() => setFilter(f.key)}
                  className={`rounded-full px-3 py-1.5 text-sm font-medium ${
                    filter === f.key ? "bg-brand text-white" : "bg-bg text-grey hover:bg-hover"
                  }`}
                >
                  {f.label} <span className="tabular">({n})</span>
                </button>
              );
            })}
          </div>
          {filter === "wrong" && (
            <p className="mb-3 text-xs text-slate">Untuk TKP, “salah” berarti jawaban bernilai di bawah 5.</p>
          )}
          <ol className="space-y-5">
            {list.map((q) => (
              <li key={q.id} className="rounded-md border border-line p-4">
                <div className="mb-2 flex flex-wrap items-center gap-2 text-sm">
                  <b className="tabular">No. {q.number}</b>
                  <span className="chip bg-brand-tint text-brand">{q.subtest}</span>
                  <span className={`chip ${q.points === 5 ? "bg-greens text-green" : q.chosenLabel ? "bg-danger-bg text-danger" : "bg-bg text-slate"}`}>
                    {q.chosenLabel ? `Jawabanmu ${q.chosenLabel} · ${q.points} poin` : "Tidak dijawab · 0 poin"}
                  </span>
                  {q.flagged && <span className="chip bg-diamati-bg text-diamati">★ Ragu-ragu</span>}
                </div>
                <p className="whitespace-pre-line">{q.body}</p>
                {q.image && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={img(q.image)!} alt="" className="mt-3 max-h-60 rounded-md border border-line bg-white p-2" />
                )}
                <ul className="mt-3 space-y-1.5 text-sm">
                  {q.options.map((o) => {
                    const key = q.subtest === "TKP" ? o.score === 5 : o.isCorrect;
                    const mine = q.chosenLabel === o.label;
                    return (
                      <li
                        key={o.label}
                        className={`flex items-start gap-2 rounded-sm px-2 py-1.5 ${key ? "bg-greens" : mine ? "bg-danger-bg" : ""}`}
                      >
                        <b className="w-5 shrink-0">{o.label}.</b>
                        <span className="min-w-0 flex-1">
                          {o.body}
                          {o.image && (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={img(o.image)!} alt="" className="mt-1 size-16 rounded-sm border border-line bg-white p-1" />
                          )}
                        </span>
                        {q.subtest === "TKP" && <span className="tabular shrink-0 text-xs font-semibold text-grey">{o.score}</span>}
                        {key && q.subtest !== "TKP" && <span className="shrink-0 text-xs font-semibold text-green">Kunci</span>}
                      </li>
                    );
                  })}
                </ul>
                {q.explanation && <p className="mt-3 whitespace-pre-line rounded-sm bg-bg p-3 text-sm text-grey">{q.explanation}</p>}
                {q.source && <p className="mt-1 text-xs text-slate">Rujukan: {q.source}</p>}
              </li>
            ))}
            {list.length === 0 && <p className="text-sm text-slate">Tidak ada soal pada kategori ini.</p>}
          </ol>
        </div>
      )}
    </section>
  );
}
