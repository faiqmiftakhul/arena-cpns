"use client";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

type Option = { id: number; label: string; body: string; image: string | null };
type Question = { id: number; number: number; subtest: "TWK" | "TIU" | "TKP"; body: string; image: string | null; options: Option[] };
type Answer = { optionId: number | null; flagged: boolean };
type SaveState = "saved" | "saving" | "offline";

type Props = {
  attemptId: string;
  packageSlug: string;
  packageTitle: string;
  deadlineAt: number;
  serverNow: number;
  questions: Question[];
  saved: { questionId: number; optionId: number | null; flagged: boolean }[];
};

const SUBTEST_RANGES = [
  { st: "TWK", label: "TWK" },
  { st: "TIU", label: "TIU" },
  { st: "TKP", label: "TKP" },
] as const;

function fmt(ms: number) {
  const s = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  const mm = String(m).padStart(2, "0");
  const ss = String(sec).padStart(2, "0");
  return h > 0 ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
}

export function ExamClient(props: Props) {
  const { attemptId, questions } = props;
  const router = useRouter();
  const storageKey = `arena:pending:${attemptId}`;

  const [answers, setAnswers] = useState<Record<number, Answer>>(() => {
    const m: Record<number, Answer> = {};
    for (const s of props.saved) m[s.questionId] = { optionId: s.optionId, flagged: s.flagged };
    return m;
  });
  const [index, setIndex] = useState(0);
  const [saveState, setSaveState] = useState<SaveState>("saved");
  const [drawer, setDrawer] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [now, setNow] = useState(() => Date.now());

  const offset = useRef(props.serverNow - Date.now());
  const dirty = useRef<Set<number>>(new Set());
  const answersRef = useRef(answers);
  answersRef.current = answers;
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const flushing = useRef(false);
  const finished = useRef(false);

  const remaining = props.deadlineAt - (now + offset.current);

  // Pulihkan perubahan yang belum sempat terkirim (mis. tab tertutup saat offline).
  useEffect(() => {
    try {
      const raw = localStorage.getItem(storageKey);
      if (!raw) return;
      const pending = JSON.parse(raw) as Record<number, Answer>;
      // Sinkronisasi dari localStorage hanya bisa setelah mount (tidak ada di server).
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setAnswers((a) => ({ ...a, ...pending }));
      for (const k of Object.keys(pending)) dirty.current.add(Number(k));
      scheduleFlush(0);
    } catch {
      /* abaikan */
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const persistPending = useCallback(() => {
    const pending: Record<number, Answer> = {};
    for (const q of dirty.current) pending[q] = answersRef.current[q] ?? { optionId: null, flagged: false };
    try {
      if (dirty.current.size) localStorage.setItem(storageKey, JSON.stringify(pending));
      else localStorage.removeItem(storageKey);
    } catch {
      /* penyimpanan penuh atau diblokir */
    }
  }, [storageKey]);

  const goToResult = useCallback(() => {
    finished.current = true;
    try {
      localStorage.removeItem(storageKey);
    } catch {}
    router.replace(`/hasil/${attemptId}`);
    router.refresh();
  }, [attemptId, router, storageKey]);

  const flush = useCallback(async (): Promise<boolean> => {
    if (flushing.current) return false;
    if (!dirty.current.size) {
      setSaveState("saved");
      return true;
    }
    flushing.current = true;
    const ids = [...dirty.current];
    const payload = ids.map((qid) => ({ questionId: qid, ...(answersRef.current[qid] ?? { optionId: null, flagged: false }) }));
    setSaveState("saving");
    try {
      const res = await fetch(`/api/attempts/${attemptId}/answers`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ answers: payload }),
        keepalive: true,
      });
      if (res.status === 409) {
        goToResult();
        return false;
      }
      if (!res.ok) throw new Error(String(res.status));
      const data = await res.json();
      if (typeof data.serverNow === "number") offset.current = data.serverNow - Date.now();
      // Hapus hanya yang tidak berubah lagi selama pengiriman.
      for (const p of payload) {
        const cur = answersRef.current[p.questionId];
        if (cur && cur.optionId === p.optionId && cur.flagged === p.flagged) dirty.current.delete(p.questionId);
      }
      persistPending();
      setSaveState(dirty.current.size ? "saving" : "saved");
      return true;
    } catch {
      persistPending();
      setSaveState("offline");
      return false;
    } finally {
      flushing.current = false;
      if (dirty.current.size && !finished.current) scheduleFlush(navigator.onLine ? 3000 : 5000);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [attemptId, goToResult, persistPending]);

  function scheduleFlush(delay = 500) {
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => void flush(), delay);
  }

  function update(qid: number, patch: Partial<Answer>) {
    if (finished.current) return;
    setAnswers((a) => {
      const next = { ...a, [qid]: { ...(a[qid] ?? { optionId: null, flagged: false }), ...patch } };
      answersRef.current = next;
      return next;
    });
    dirty.current.add(qid);
    persistPending();
    setSaveState("saving");
    scheduleFlush();
  }

  const submit = useCallback(async () => {
    if (finished.current) return;
    setSubmitting(true);
    await flush();
    const res = await fetch(`/api/attempts/${attemptId}/submit`, { method: "POST" }).catch(() => null);
    if (res && (res.ok || res.status === 409)) goToResult();
    else {
      setSubmitting(false);
      setSaveState("offline");
      alert("Gagal mengumpulkan karena koneksi. Jawabanmu tetap tersimpan, coba lagi.");
    }
  }, [attemptId, flush, goToResult]);

  // Timer dan kumpul otomatis.
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  useEffect(() => {
    if (remaining <= 0 && !finished.current && !submitting) void submit();
  }, [remaining, submit, submitting]);

  // Kirim ulang saat koneksi kembali; kirim sisa saat tab disembunyikan.
  useEffect(() => {
    const online = () => scheduleFlush(0);
    const hidden = () => {
      if (document.visibilityState === "hidden") void flush();
    };
    window.addEventListener("online", online);
    document.addEventListener("visibilitychange", hidden);
    return () => {
      window.removeEventListener("online", online);
      document.removeEventListener("visibilitychange", hidden);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [flush]);

  const q = questions[index];
  const current = answers[q.id] ?? { optionId: null, flagged: false };
  const answeredCount = useMemo(() => questions.filter((x) => answers[x.id]?.optionId).length, [answers, questions]);
  const flaggedCount = useMemo(() => questions.filter((x) => answers[x.id]?.flagged).length, [answers, questions]);

  // Pintasan keyboard: A–E memilih, panah kiri/kanan berpindah soal.
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (confirm || e.ctrlKey || e.metaKey || e.altKey) return;
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA") return;
      const k = e.key.toUpperCase();
      const opt = q.options.find((o) => o.label === k);
      if (opt) update(q.id, { optionId: opt.id });
      else if (e.key === "ArrowRight") setIndex((i) => Math.min(questions.length - 1, i + 1));
      else if (e.key === "ArrowLeft") setIndex((i) => Math.max(0, i - 1));
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q, confirm, questions.length]);

  const img = (path: string | null) => (path ? `/api/img/${props.packageSlug}/${path}` : null);
  const timerClass =
    remaining < 60_000
      ? "bg-danger text-white animate-pulse"
      : remaining < 5 * 60_000
        ? "bg-diamati-bg text-diamati animate-pulse"
        : "bg-white/15 text-white";

  const grid = (
    <QuestionGrid
      questions={questions}
      answers={answers}
      index={index}
      onPick={(i) => {
        setIndex(i);
        setDrawer(false);
      }}
    />
  );

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="sticky top-0 z-30 bg-brand text-white shadow-md">
        <div className="mx-auto flex h-14 max-w-6xl items-center gap-3 px-3 sm:px-4">
          <button
            type="button"
            onClick={() => setDrawer(true)}
            className="rounded-sm bg-white/15 px-3 py-2 text-sm font-semibold hover:bg-white/25 lg:hidden"
          >
            ☰ Soal
          </button>
          <span className="hidden truncate font-semibold sm:block">{props.packageTitle}</span>
          <span className="tabular ml-auto text-sm">
            Terjawab <b>{answeredCount}</b>/{questions.length}
          </span>
          <SaveBadge state={saveState} />
          <span
            className={`tabular rounded-sm px-3 py-1.5 font-mono text-lg font-semibold ${timerClass}`}
            title="Sisa waktu"
            aria-label={`Sisa waktu ${fmt(remaining)}`}
          >
            {fmt(remaining)}
          </span>
        </div>
      </header>

      <div className="mx-auto flex w-full max-w-6xl flex-1 gap-5 px-3 py-4 sm:px-4 lg:py-6">
        <main className="min-w-0 flex-1 pb-24 lg:pb-0">
          <article className="card p-4 sm:p-6">
            <div className="mb-4 flex items-center gap-2">
              <span className="tabular text-lg font-bold">Soal {q.number}</span>
              <span className="chip bg-brand-tint text-brand">{q.subtest}</span>
              {current.flagged && <span className="chip bg-diamati-bg text-diamati">★ Ragu-ragu</span>}
            </div>
            <p className="whitespace-pre-line text-base leading-relaxed">{q.body}</p>
            {q.image && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={img(q.image)!} alt={`Gambar soal ${q.number}`} className="mt-4 max-h-72 w-auto max-w-full rounded-md border border-line bg-white p-2" />
            )}
            <fieldset className="mt-5 space-y-2.5">
              <legend className="sr-only">Pilihan jawaban</legend>
              {q.options.map((o) => {
                const selected = current.optionId === o.id;
                return (
                  <label
                    key={o.id}
                    className={`flex cursor-pointer items-start gap-3 rounded-md border px-3 py-3 transition-colors ${
                      selected ? "border-brand bg-brand-tint" : "border-line hover:bg-hover"
                    }`}
                  >
                    <input
                      type="radio"
                      name={`q-${q.id}`}
                      className="sr-only"
                      checked={selected}
                      onChange={() => update(q.id, { optionId: o.id })}
                    />
                    <span
                      className={`grid size-8 shrink-0 place-items-center rounded-full border text-sm font-semibold ${
                        selected ? "border-brand bg-brand text-white" : "border-line text-grey"
                      }`}
                    >
                      {o.label}
                    </span>
                    <span className="min-w-0 pt-1 text-base">
                      {o.body && <span className="whitespace-pre-line">{o.body}</span>}
                      {o.image && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={img(o.image)!} alt={`Opsi ${o.label}`} className="mt-1 size-24 rounded-sm border border-line bg-white p-1" />
                      )}
                    </span>
                  </label>
                );
              })}
            </fieldset>
            {current.optionId && (
              <button type="button" onClick={() => update(q.id, { optionId: null })} className="mt-3 text-sm text-slate underline hover:text-ink">
                Hapus jawaban
              </button>
            )}
          </article>

          <nav className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-card p-3 lg:static lg:mt-4 lg:border-0 lg:bg-transparent lg:p-0">
            <div className="mx-auto flex max-w-6xl gap-2">
              <button type="button" className="btn-secondary flex-1 sm:flex-none" disabled={index === 0} onClick={() => setIndex(index - 1)}>
                ‹ Sebelumnya
              </button>
              <button
                type="button"
                className={`btn flex-1 sm:flex-none ${current.flagged ? "bg-diamati text-white" : "border border-diamati/40 bg-diamati-bg text-diamati"}`}
                onClick={() => update(q.id, { flagged: !current.flagged })}
              >
                ★ Ragu-ragu
              </button>
              {index < questions.length - 1 ? (
                <button type="button" className="btn-primary flex-1 sm:ml-auto sm:flex-none" onClick={() => setIndex(index + 1)}>
                  Berikutnya ›
                </button>
              ) : (
                <button type="button" className="btn-primary flex-1 sm:ml-auto sm:flex-none" onClick={() => setConfirm(true)}>
                  Selesai &amp; Kumpulkan
                </button>
              )}
            </div>
          </nav>
        </main>

        <aside className="hidden w-72 shrink-0 lg:block">
          <div className="card sticky top-20 p-4">
            {grid}
            <button type="button" className="btn-primary mt-4 w-full" onClick={() => setConfirm(true)}>
              Selesai &amp; Kumpulkan
            </button>
          </div>
        </aside>
      </div>

      {drawer && (
        <div className="fixed inset-0 z-40 lg:hidden" role="dialog" aria-modal="true" aria-label="Daftar soal">
          <button type="button" aria-label="Tutup daftar soal" className="absolute inset-0 bg-ink/40" onClick={() => setDrawer(false)} />
          <div className="absolute inset-x-0 bottom-0 max-h-[85dvh] overflow-y-auto rounded-t-lg bg-card p-4 shadow-md">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="font-semibold">Daftar Soal</h2>
              <button type="button" className="btn-secondary min-h-9 px-3" onClick={() => setDrawer(false)}>
                Tutup
              </button>
            </div>
            {grid}
            <button
              type="button"
              className="btn-primary mt-4 w-full"
              onClick={() => {
                setDrawer(false);
                setConfirm(true);
              }}
            >
              Selesai &amp; Kumpulkan
            </button>
          </div>
        </div>
      )}

      {confirm && (
        <div className="fixed inset-0 z-50 grid place-items-center p-4" role="dialog" aria-modal="true" aria-labelledby="confirm-title">
          <div className="absolute inset-0 bg-ink/50" />
          <div className="card relative w-full max-w-md p-5">
            <h2 id="confirm-title" className="text-lg font-semibold">
              Kumpulkan jawaban?
            </h2>
            <ul className="tabular mt-3 space-y-1 text-sm text-grey">
              <li>
                Terjawab: <b className="text-ink">{answeredCount}</b> dari {questions.length}
              </li>
              <li>
                Belum dijawab: <b className={questions.length - answeredCount ? "text-danger" : "text-ink"}>{questions.length - answeredCount}</b>
              </li>
              <li>
                Ragu-ragu: <b className={flaggedCount ? "text-diamati" : "text-ink"}>{flaggedCount}</b>
              </li>
              <li>Sisa waktu: {fmt(remaining)}</li>
            </ul>
            <p className="mt-3 text-sm text-grey">Setelah dikumpulkan, jawaban tidak bisa diubah.</p>
            <div className="mt-5 flex justify-end gap-2">
              <button type="button" className="btn-secondary" onClick={() => setConfirm(false)} disabled={submitting}>
                Kembali
              </button>
              <button type="button" className="btn-primary" onClick={submit} disabled={submitting}>
                {submitting ? "Mengumpulkan…" : "Ya, kumpulkan"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function SaveBadge({ state }: { state: SaveState }) {
  const map = {
    saved: { text: "Tersimpan", cls: "bg-white/15" },
    saving: { text: "Menyimpan…", cls: "bg-white/15" },
    offline: { text: "Offline", cls: "bg-danger" },
  } as const;
  const s = map[state];
  return (
    <span className={`hidden rounded-full px-2.5 py-1 text-xs font-medium sm:inline ${s.cls}`} aria-live="polite">
      {s.text}
    </span>
  );
}

function QuestionGrid({
  questions,
  answers,
  index,
  onPick,
}: {
  questions: Question[];
  answers: Record<number, Answer>;
  index: number;
  onPick: (i: number) => void;
}) {
  return (
    <div>
      <div className="mb-3 grid grid-cols-2 gap-x-3 gap-y-1 text-xs text-grey">
        <Legend cls="border border-line bg-card" text="Belum dijawab" />
        <Legend cls="bg-green text-white" text="Terjawab" />
        <Legend cls="bg-diamati-bg text-diamati ring-1 ring-diamati" text="★ Ragu-ragu" />
        <Legend cls="ring-2 ring-brand ring-offset-1" text="Sedang dibuka" />
      </div>
      {SUBTEST_RANGES.map(({ st, label }) => (
        <div key={st} className="mb-3">
          <h3 className="mb-1.5 text-xs font-semibold text-grey">{label}</h3>
          <div className="grid grid-cols-8 gap-1.5 lg:grid-cols-6">
            {questions.map((q, i) => {
              if (q.subtest !== st) return null;
              const a = answers[q.id];
              const answered = !!a?.optionId;
              const flagged = !!a?.flagged;
              const cls = flagged
                ? "bg-diamati-bg text-diamati ring-1 ring-diamati"
                : answered
                  ? "bg-green text-white"
                  : "border border-line bg-card text-ink";
              return (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => onPick(i)}
                  aria-label={`Soal ${q.number}${answered ? ", terjawab" : ""}${flagged ? ", ragu-ragu" : ""}`}
                  aria-current={i === index ? "true" : undefined}
                  className={`tabular relative h-9 rounded-sm text-xs font-semibold ${cls} ${i === index ? "ring-2 ring-brand ring-offset-1" : ""}`}
                >
                  {q.number}
                  {flagged && <span className="absolute -top-1 -right-1 text-[10px]">★</span>}
                </button>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}

function Legend({ cls, text }: { cls: string; text: string }) {
  return (
    <span className="flex items-center gap-1.5">
      <i className={`inline-block size-3.5 rounded-sm ${cls}`} />
      {text}
    </span>
  );
}
