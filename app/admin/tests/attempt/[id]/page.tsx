import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { LIKERT_OPTIONS } from "@/lib/questions";
import { PrintButton } from "@/components/print-button";
import { resolveBand, Band, SectionScores } from "@/lib/bands";

export const dynamic = "force-dynamic";

export default async function AttemptDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const attempt = await prisma.testAttempt.findUnique({
    where: { id },
    include: {
      test: { include: { questions: { orderBy: { order: "asc" } } } },
      student: { include: { department: true, batch: { include: { college: true } } } },
    },
  });
  if (!attempt) notFound();

  const answers = attempt.answers as Record<string, number | string>;
  const violations = attempt.fullscreenExits + attempt.tabSwitches;
  const sectionScores = attempt.sectionScores as SectionScores | null;
  const { band, dominantSection } = resolveBand(
    attempt.test.bands as Band[] | null,
    attempt.earned,
    sectionScores
  );

  return (
    <div>
      <div className="flex items-center justify-between mb-4 no-print">
        <Link href={`/admin/tests/${attempt.testId}/results`} className="text-[13px] text-ink-faint hover:text-ink underline underline-offset-4">
          ← All results
        </Link>
        <PrintButton />
      </div>

      <article className="card print-page max-w-[820px] mx-auto overflow-hidden">
        <header className="px-5 sm:px-8 pt-6 pb-5 border-b-2 border-ink">
          <p className="kicker">{attempt.test.title}</p>
          <h1 className="font-display text-[26px] leading-tight mt-1">Answer Sheet Review</h1>
          <dl className="grid grid-cols-2 md:grid-cols-4 gap-x-6 gap-y-3 mt-5 text-[13px]">
            <div>
              <dt className="kicker !text-[10px]">Student</dt>
              <dd className="font-semibold mt-0.5">{attempt.student.fullName}</dd>
            </div>
            <div>
              <dt className="kicker !text-[10px]">Dept / Batch</dt>
              <dd className="mt-0.5">{attempt.student.department.name} · {attempt.student.batch.name}</dd>
            </div>
            <div>
              <dt className="kicker !text-[10px]">Score</dt>
              <dd className="font-mono font-bold mt-0.5">
                {attempt.possible > 0 ? `${attempt.earned} / ${attempt.possible} (${attempt.percent}%)` : "Manual review"}
              </dd>
            </div>
            <div>
              <dt className="kicker !text-[10px]">Integrity</dt>
              <dd className="mt-0.5">
                {attempt.autoSubmitted ? (
                  <b className="text-red">Auto-submitted</b>
                ) : violations > 0 ? (
                  <b className="text-amber">{violations} violation{violations > 1 ? "s" : ""}</b>
                ) : (
                  <b className="text-green">Clean</b>
                )}
                <span className="text-ink-faint"> · {Math.floor(attempt.durationSec / 60)}m {attempt.durationSec % 60}s</span>
              </dd>
            </div>
          </dl>

          {(band || (sectionScores && Object.keys(sectionScores).length > 0)) && (
            <div className="mt-4 grid sm:grid-cols-2 gap-3">
              {band && (
                <div className="bg-paper border border-line rounded-lg px-4 py-3">
                  <p className="kicker !text-[10px] mb-1">Interpretation</p>
                  <p className="font-display text-[17px] text-accent">{band.label}</p>
                  <p className="text-[12.5px] text-ink-soft leading-relaxed mt-1 whitespace-pre-line">{band.text}</p>
                </div>
              )}
              {sectionScores && Object.keys(sectionScores).length > 0 && (
                <div className="bg-paper border border-line rounded-lg px-4 py-3">
                  <p className="kicker !text-[10px] mb-2">Section Scores</p>
                  <div className="space-y-1">
                    {Object.entries(sectionScores).map(([name, s]) => (
                      <p key={name} className="flex justify-between text-[12.5px]">
                        <span className={name === dominantSection ? "font-bold" : ""}>
                          {name} {name === dominantSection ? "●" : ""}
                        </span>
                        <span className="font-mono font-bold">{s.earned} / {s.possible}</span>
                      </p>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </header>

        <div className="divide-y divide-line">
          {attempt.test.questions.map((q) => {
            const raw = answers[q.id];
            const opts = (q.options as string[] | null) ?? [];
            return (
              <div key={q.id} className="px-5 sm:px-8 py-5">
                <div className="flex items-baseline gap-3">
                  <span className="font-mono text-[12px] font-bold text-ink-faint shrink-0">Q{q.order}</span>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-[14px]">{q.text}</p>

                    {q.type === "MCQ" && (
                      <div className="mt-2 space-y-1">
                        {opts.map((o, i) => {
                          const isAnswer = Number(raw) === i && raw !== "" && raw !== undefined;
                          const isCorrect = q.correctIndex === i;
                          const isScale = q.correctIndex === null; // scored via optionScores or unscored
                          return (
                            <p
                              key={i}
                              className={`text-[13px] rounded px-2 py-1 inline-block mr-2 ${
                                isAnswer && isScale
                                  ? "bg-[#e6f0f0] text-teal font-bold"
                                  : isAnswer && isCorrect
                                    ? "bg-[#e8f2ec] text-green font-bold"
                                    : isAnswer
                                      ? "bg-[#f9e9e7] text-red font-bold"
                                      : isCorrect
                                        ? "text-green font-semibold"
                                        : "text-ink-soft"
                              }`}
                            >
                              {String.fromCharCode(65 + i)}. {o}
                              {isAnswer ? " ← chosen" : isCorrect && q.correctIndex !== null ? " ✓" : ""}
                            </p>
                          );
                        })}
                        {raw === undefined || raw === "" ? (
                          <p className="text-[12.5px] text-ink-faint italic">Not answered</p>
                        ) : null}
                      </div>
                    )}

                    {q.type === "TEXT" && (
                      <div className="mt-2 bg-paper border border-line rounded-md px-3.5 py-2.5">
                        {raw ? (
                          <p className="text-[13.5px] whitespace-pre-wrap">{String(raw)}</p>
                        ) : (
                          <p className="text-[12.5px] text-ink-faint italic">Not answered</p>
                        )}
                      </div>
                    )}

                    {q.type === "LIKERT" && (
                      <p className="text-[13px] mt-1.5">
                        {typeof raw === "number" && raw >= 1 && raw <= 5 ? (
                          <span className="font-semibold text-teal">
                            {raw} — {LIKERT_OPTIONS.find((o) => o.value === raw)?.label}
                          </span>
                        ) : (
                          <span className="text-ink-faint italic">Not answered</span>
                        )}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </article>
    </div>
  );
}
