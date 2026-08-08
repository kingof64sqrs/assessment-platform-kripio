"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";

interface QuestionT {
  id: string;
  order: number;
  type: "LIKERT" | "MCQ" | "TEXT";
  text: string;
  options: string[] | null;
  correctIndex: number | null;
  optionScores?: number[] | null;
  section?: string | null;
  marks: number;
}

const TYPE_META = {
  MCQ: { label: "MCQ", color: "#31567f", bg: "#e9eef5", border: "#a9bcd3" },
  TEXT: { label: "Text Answer", color: "#8a4fa3", bg: "#f2eaf6", border: "#c9aed8" },
  LIKERT: { label: "Likert 1–5", color: "#1d6a6a", bg: "#e6f0f0", border: "#94bebe" },
} as const;

export function QuestionManager({ testId, questions }: { testId: string; questions: QuestionT[] }) {
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // add-question form state
  const [type, setType] = useState<"MCQ" | "TEXT" | "LIKERT">("MCQ");
  const [text, setText] = useState("");
  const [options, setOptions] = useState(["", "", "", ""]);
  const [correctIndex, setCorrectIndex] = useState<number | "">(0);
  const [marks, setMarks] = useState(1);

  async function addQuestion(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setError(null); setNotice(null);
    const body =
      type === "MCQ"
        ? {
            type,
            text,
            options: options.map((o) => o.trim()).filter(Boolean),
            correctIndex: correctIndex === "" ? null : correctIndex,
            marks,
          }
        : { type, text };
    const res = await fetch(`/api/admin/tests/${testId}/questions`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    if (res.ok) {
      setText("");
      setOptions(["", "", "", ""]);
      router.refresh();
    } else {
      const d = await res.json().catch(() => ({}));
      setError(d.error ?? "Could not add question.");
    }
    setBusy(false);
  }

  async function importExcel(file: File) {
    setBusy(true); setError(null); setNotice(null);
    const fd = new FormData();
    fd.append("file", file);
    const res = await fetch(`/api/admin/tests/${testId}/import`, { method: "POST", body: fd });
    const d = await res.json().catch(() => ({}));
    if (res.ok) {
      setNotice(`Imported ${d.imported} questions from Excel.`);
      router.refresh();
    } else {
      setError(d.error ?? "Import failed.");
    }
    if (fileRef.current) fileRef.current.value = "";
    setBusy(false);
  }

  async function removeQuestion(q: QuestionT) {
    if (!window.confirm(`Delete Q${q.order}?`)) return;
    await fetch(`/api/admin/questions/${q.id}`, { method: "DELETE" });
    router.refresh();
  }

  return (
    <div className="space-y-5">
      {error && (
        <p className="text-[13px] text-red font-medium bg-[#f9e9e7] border border-[#dda49d] rounded-md px-3 py-2">{error}</p>
      )}
      {notice && (
        <p className="text-[13px] text-green font-medium bg-[#e8f2ec] border border-[#9cc5b0] rounded-md px-3 py-2">{notice}</p>
      )}

      {/* bulk import */}
      <div className="card p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="kicker">Bulk Import</p>
            <p className="text-[13px] text-ink-soft mt-1">
              Fill the Excel template (MCQ / TEXT / LIKERT rows) and upload it — questions are appended in order.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <a href="/api/admin/tests/template" className="btn btn-ghost btn-sm">⤓ Download Template</a>
            <button className="btn btn-primary btn-sm" disabled={busy} onClick={() => fileRef.current?.click()}>
              ⇧ Import from Excel
            </button>
            <input
              ref={fileRef}
              type="file"
              accept=".xlsx,.xls,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) importExcel(f);
              }}
            />
          </div>
        </div>
      </div>

      {/* manual add */}
      <div className="card p-4 sm:p-5">
        <p className="kicker mb-3">Add a Question</p>
        <form onSubmit={addQuestion} className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-[150px_1fr] gap-3">
            <div>
              <label className="label">Type</label>
              <select className="select" value={type} onChange={(e) => setType(e.target.value as typeof type)}>
                <option value="MCQ">MCQ (auto-scored)</option>
                <option value="TEXT">Text answer</option>
                <option value="LIKERT">Likert 1–5</option>
              </select>
            </div>
            <div>
              <label className="label">Question *</label>
              <textarea
                className="textarea"
                rows={2}
                required
                placeholder={
                  type === "MCQ"
                    ? "e.g. Which of the following is a NoSQL database?"
                    : type === "TEXT"
                      ? "e.g. Explain the difference between a process and a thread."
                      : "e.g. I feel confident attempting aptitude questions under time pressure."
                }
                value={text}
                onChange={(e) => setText(e.target.value)}
              />
            </div>
          </div>

          {type === "MCQ" && (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {options.map((opt, i) => (
                  <div key={i} className="flex items-center gap-2">
                    <span className="font-mono text-[12px] font-bold text-ink-faint w-5">{String.fromCharCode(65 + i)}</span>
                    <input
                      className="input"
                      placeholder={`Option ${String.fromCharCode(65 + i)}${i < 2 ? " *" : " (optional)"}`}
                      value={opt}
                      required={i < 2}
                      onChange={(e) => {
                        const next = [...options];
                        next[i] = e.target.value;
                        setOptions(next);
                      }}
                    />
                  </div>
                ))}
              </div>
              <div className="flex flex-wrap items-end gap-3">
                {options.length < 6 && (
                  <button type="button" className="btn btn-ghost btn-sm" onClick={() => setOptions([...options, ""])}>
                    + Option
                  </button>
                )}
                <div>
                  <label className="label">Correct option</label>
                  <select
                    className="select"
                    value={correctIndex}
                    onChange={(e) => setCorrectIndex(e.target.value === "" ? "" : +e.target.value)}
                  >
                    <option value="">Not scored</option>
                    {options.map((o, i) =>
                      o.trim() ? (
                        <option key={i} value={i}>{String.fromCharCode(65 + i)} — {o.slice(0, 30)}</option>
                      ) : null
                    )}
                  </select>
                </div>
                <div>
                  <label className="label">Marks</label>
                  <input className="input w-[90px]" type="number" min={0} max={100} step={0.5} value={marks} onChange={(e) => setMarks(+e.target.value)} />
                </div>
              </div>
            </>
          )}

          <button className="btn btn-primary" disabled={busy}>Add Question</button>
        </form>
      </div>

      {/* question list */}
      <div className="space-y-2.5">
        {questions.map((q) => {
          const meta = TYPE_META[q.type];
          return (
            <div key={q.id} className="card p-4 flex items-start gap-3">
              <span className="font-mono text-[12px] font-bold text-ink-faint pt-1 w-8 shrink-0">Q{q.order}</span>
              <div className="flex-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="badge" style={{ color: meta.color, background: meta.bg, borderColor: meta.border }}>
                    {meta.label}
                  </span>
                  {q.section && (
                    <span className="badge" style={{ color: "#4a5c6d", background: "#eef0f0", borderColor: "#c8ccc9" }}>
                      {q.section}
                    </span>
                  )}
                  {q.type === "MCQ" && (
                    <span className="text-[11.5px] text-ink-faint font-mono">
                      {q.optionScores
                        ? `scale · values ${q.optionScores.join("/")}`
                        : q.correctIndex !== null
                          ? `Answer: ${String.fromCharCode(65 + q.correctIndex)} · ${q.marks} mark${q.marks === 1 ? "" : "s"}`
                          : "not scored"}
                    </span>
                  )}
                </div>
                <p className="text-[14px] font-medium mt-1.5">{q.text}</p>
                {q.type === "MCQ" && q.options && (
                  <div className="flex flex-wrap gap-x-4 gap-y-1 mt-1.5">
                    {q.options.map((o, i) => (
                      <span
                        key={i}
                        className={`text-[12.5px] ${i === q.correctIndex ? "text-green font-bold" : "text-ink-soft"}`}
                      >
                        {String.fromCharCode(65 + i)}. {o} {i === q.correctIndex ? "✓" : ""}
                      </span>
                    ))}
                  </div>
                )}
              </div>
              <button className="text-red text-[12px] hover:underline shrink-0 pt-1" onClick={() => removeQuestion(q)}>
                delete
              </button>
            </div>
          );
        })}
        {questions.length === 0 && (
          <p className="text-[13.5px] text-ink-faint text-center py-6">
            No questions yet — add one above or import from Excel.
          </p>
        )}
      </div>
    </div>
  );
}
