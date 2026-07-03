import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { PrintButton } from "@/components/print-button";

export const dynamic = "force-dynamic";

/** Student-facing result for a custom test, via unguessable token. */
export default async function MyResultPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const attempt = await prisma.testAttempt.findUnique({
    where: { reportToken: token },
    include: {
      test: { include: { questions: true } },
      student: { include: { department: true, batch: { include: { college: true } } } },
    },
  });
  if (!attempt) notFound();

  const hasScore = attempt.possible > 0;

  return (
    <main className="flex-1 px-4 py-8 grid place-items-center">
      <div className="w-full max-w-[640px]">
        <div className="flex items-center justify-between mb-4 no-print">
          <p className="text-[13px] text-ink-faint">Confidential — this result is personal to you.</p>
          <PrintButton />
        </div>
        <article className="card print-page overflow-hidden">
          <header className="px-6 sm:px-8 pt-7 pb-5 border-b-2 border-ink">
            <p className="kicker">Test Result</p>
            <h1 className="font-display text-[26px] leading-tight mt-1">{attempt.test.title}</h1>
            <p className="text-[12px] text-ink-faint mt-1">
              Submitted {attempt.submittedAt.toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" })}
            </p>
          </header>
          <div className="px-6 sm:px-8 py-6">
            <dl className="grid grid-cols-2 gap-x-6 gap-y-3 text-[13px]">
              <div>
                <dt className="kicker !text-[10px]">Student</dt>
                <dd className="font-semibold mt-0.5">{attempt.student.fullName}</dd>
              </div>
              <div>
                <dt className="kicker !text-[10px]">Reg. No</dt>
                <dd className="font-mono mt-0.5">{attempt.student.regNo ?? "—"}</dd>
              </div>
              <div>
                <dt className="kicker !text-[10px]">Department</dt>
                <dd className="mt-0.5">{attempt.student.department.name}</dd>
              </div>
              <div>
                <dt className="kicker !text-[10px]">Batch</dt>
                <dd className="mt-0.5">{attempt.student.batch.name} · {attempt.student.batch.college.name}</dd>
              </div>
            </dl>

            <div className="bg-paper border border-line rounded-lg p-5 mt-6 text-center">
              {hasScore ? (
                <>
                  <p className="kicker">Your Score</p>
                  <p className="font-display text-[48px] tabular-nums mt-1">
                    {attempt.earned}<span className="text-[22px] text-ink-faint"> / {attempt.possible}</span>
                  </p>
                  {attempt.percent !== null && (
                    <p className="text-[14px] font-semibold text-ink-soft">{attempt.percent}%</p>
                  )}
                </>
              ) : (
                <>
                  <p className="kicker">Status</p>
                  <p className="font-display text-[26px] mt-2">Responses recorded ✓</p>
                  <p className="text-[13px] text-ink-soft mt-1">
                    This test is reviewed by your trainer — results will be shared with you.
                  </p>
                </>
              )}
            </div>

            {attempt.autoSubmitted && (
              <p className="text-[12.5px] text-red font-medium bg-[#f9e9e7] border border-[#dda49d] rounded-md px-3.5 py-2.5 mt-4">
                ⚠ This test was auto-submitted after repeated proctoring violations.
              </p>
            )}
          </div>
          <footer className="px-6 sm:px-8 py-4 bg-paper-deep/50 border-t border-line">
            <p className="text-[11px] text-ink-faint leading-relaxed">
              This result is confidential and intended solely for the named student and
              authorised placement training staff.
            </p>
          </footer>
        </article>
      </div>
    </main>
  );
}
