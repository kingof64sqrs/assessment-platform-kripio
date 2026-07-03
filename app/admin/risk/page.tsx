import Link from "next/link";
import {
  getAssessments,
  latestPerStudent,
  AssessmentWithStudent,
  getCollegeOptions,
  cohortWhere,
} from "@/lib/queries";
import { FLAG_META } from "@/lib/scoring";
import { SectionHeading, ScorePill, EmptyState } from "@/components/ui";
import { FilterBar } from "@/components/filter-bar";

export const dynamic = "force-dynamic";

const GROUPS: {
  key: keyof typeof FLAG_META;
  field: "flagHighPriority" | "flagAnxiety" | "flagComm" | "flagInterview";
  score: (a: AssessmentWithStudent) => number;
  color: string;
}[] = [
  { key: "highPriority", field: "flagHighPriority", score: (a) => a.finalScore, color: "#b3372b" },
  { key: "anxietySupport", field: "flagAnxiety", score: (a) => a.anxietyScore, color: "#8a4fa3" },
  { key: "communicationSupport", field: "flagComm", score: (a) => a.commScore, color: "#1d6a6a" },
  { key: "interviewBasics", field: "flagInterview", score: (a) => a.interviewScore, color: "#31567f" },
];

export default async function RiskPage({
  searchParams,
}: {
  searchParams: Promise<{ college?: string; department?: string; batch?: string }>;
}) {
  const sp = await searchParams;
  const [colleges, assessments] = await Promise.all([
    getCollegeOptions(),
    getAssessments(cohortWhere(sp)),
  ]);
  const latest = latestPerStudent(assessments);
  const anyFlag = latest.filter(
    (a) => a.flagAnxiety || a.flagComm || a.flagInterview || a.flagHighPriority
  );

  return (
    <div>
      <SectionHeading
        kicker="Risk & Support Segmentation"
        title={`${anyFlag.length} students need support`}
      />
      <p className="text-[13.5px] text-ink-soft -mt-2 mb-6 max-w-2xl">
        Flags are assigned automatically by rule: a domain score below 50 raises
        the corresponding support flag, and a final score below 50 marks the
        student as high priority. Based on each student&apos;s most recent attempt.
      </p>

      <FilterBar colleges={colleges} basePath="/admin/risk" />

      {latest.length === 0 ? (
        <EmptyState title="No assessments yet" />
      ) : (
        <div className="grid lg:grid-cols-2 gap-4">
          {GROUPS.map((g) => {
            const meta = FLAG_META[g.key];
            const members = latest
              .filter((a) => a[g.field])
              .sort((a, b) => g.score(a) - g.score(b));
            return (
              <div key={g.key} className="card overflow-hidden">
                <div className="px-5 py-4 border-b border-line" style={{ borderTop: `3px solid ${g.color}` }}>
                  <div className="flex items-baseline justify-between">
                    <h2 className="font-display text-[20px]">{meta.label}</h2>
                    <span className="font-mono font-bold text-[18px]" style={{ color: g.color }}>
                      {members.length}
                    </span>
                  </div>
                  <p className="text-[12px] text-ink-faint mt-0.5">
                    Rule: {meta.rule} · {meta.action}
                  </p>
                </div>
                <div className="max-h-[320px] overflow-y-auto">
                  {members.length === 0 ? (
                    <p className="text-[13px] text-ink-faint italic px-5 py-6">No students flagged. 🎉</p>
                  ) : (
                    <table className="table-base">
                      <tbody>
                        {members.map((a) => (
                          <tr key={a.id}>
                            <td>
                              <Link href={`/admin/reports/student/${a.id}`} className="font-semibold hover:text-accent text-[13px]">
                                {a.student.fullName}
                              </Link>
                              <p className="text-[11.5px] text-ink-faint">
                                {a.student.department.name} · {a.student.batch.name}
                              </p>
                            </td>
                            <td className="text-right">
                              <ScorePill score={g.score(a)} />
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
