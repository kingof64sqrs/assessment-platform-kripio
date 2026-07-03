import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { EmptyState } from "@/components/ui";

export const dynamic = "force-dynamic";

export default async function TestResultsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const test = await prisma.test.findUnique({
    where: { id },
    include: {
      attempts: {
        orderBy: { submittedAt: "desc" },
        include: { student: { include: { department: true, batch: { include: { college: true } } } } },
      },
    },
  });
  if (!test) notFound();

  const scored = test.attempts.filter((a) => a.percent !== null);
  const avg = scored.length
    ? +(scored.reduce((s, a) => s + (a.percent ?? 0), 0) / scored.length).toFixed(1)
    : null;

  return (
    <div>
      <Link href={`/admin/tests/${test.id}`} className="text-[13px] text-ink-faint hover:text-ink underline underline-offset-4">
        ← {test.title}
      </Link>
      <div className="flex flex-wrap items-end justify-between gap-3 mt-3 mb-5">
        <div>
          <p className="kicker">Test Results</p>
          <h1 className="font-display text-[24px] sm:text-[30px] leading-tight mt-1">{test.title}</h1>
          <p className="text-[12.5px] text-ink-faint mt-1">
            {test.attempts.length} submissions{avg !== null ? ` · average score ${avg}%` : ""}
          </p>
        </div>
      </div>

      {test.attempts.length === 0 ? (
        <EmptyState title="No submissions yet" hint="Issue a test link for this test and share it with a batch." />
      ) : (
        <div className="card overflow-x-auto">
          <table className="table-base min-w-[820px]">
            <thead>
              <tr>
                <th>Student</th>
                <th>Dept / Batch</th>
                <th>Score</th>
                <th>%</th>
                <th>Duration</th>
                <th>Integrity</th>
                <th>Submitted</th>
                <th>Answers</th>
              </tr>
            </thead>
            <tbody>
              {test.attempts.map((a) => {
                const violations = a.fullscreenExits + a.tabSwitches;
                return (
                  <tr key={a.id}>
                    <td>
                      <p className="font-semibold">{a.student.fullName}</p>
                      <p className="text-[12px] text-ink-faint">{a.student.regNo ?? a.student.email}</p>
                    </td>
                    <td className="text-ink-soft text-[12.5px]">
                      {a.student.department.name}
                      <br />
                      <span className="text-ink-faint">{a.student.batch.college.code} · {a.student.batch.name}</span>
                    </td>
                    <td className="font-mono text-[13px] font-bold">
                      {a.possible > 0 ? `${a.earned} / ${a.possible}` : "—"}
                    </td>
                    <td>
                      {a.percent !== null ? (
                        <span
                          className="font-mono font-bold text-[13px]"
                          style={{ color: a.percent >= 70 ? "#2f7d5c" : a.percent >= 40 ? "#b7791f" : "#b3372b" }}
                        >
                          {a.percent}%
                        </span>
                      ) : (
                        <span className="text-ink-faint text-[12px]">manual review</span>
                      )}
                    </td>
                    <td className="font-mono text-[12px] text-ink-soft">
                      {Math.floor(a.durationSec / 60)}m {a.durationSec % 60}s
                    </td>
                    <td>
                      {a.autoSubmitted ? (
                        <span className="badge" style={{ color: "#b3372b", background: "#f9e9e7", borderColor: "#dda49d" }}>Auto-submitted</span>
                      ) : violations > 0 ? (
                        <span className="badge" style={{ color: "#b7791f", background: "#f8f0e0", borderColor: "#d9bc85" }}>{violations} violation{violations > 1 ? "s" : ""}</span>
                      ) : (
                        <span className="text-[12px] text-green font-semibold">Clean</span>
                      )}
                    </td>
                    <td className="text-ink-faint text-[12.5px]">
                      {a.submittedAt.toLocaleDateString("en-IN", { day: "numeric", month: "short" })}
                    </td>
                    <td>
                      <Link href={`/admin/tests/attempt/${a.id}`} className="text-[12.5px] font-semibold text-accent hover:underline">
                        Review →
                      </Link>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
