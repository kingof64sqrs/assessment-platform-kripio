import Link from "next/link";
import { prisma } from "@/lib/db";
import { getAssessments, latestPerStudent, averages, categoryCounts, AssessmentWithStudent } from "@/lib/queries";
import { DOMAIN_META } from "@/lib/questions";
import { SectionHeading, CategoryBadge, ScorePill, EmptyState } from "@/components/ui";
import { CategoryDonut, DomainBars } from "@/components/charts";
import { PrintButton } from "@/components/print-button";
import { ReportPicker } from "@/components/report-picker";

export const dynamic = "force-dynamic";

interface Search {
  scope?: "batch" | "department" | "college";
  id?: string;
}

export default async function ReportsPage({
  searchParams,
}: {
  searchParams: Promise<Search>;
}) {
  const sp = await searchParams;
  const colleges = await prisma.college.findMany({
    orderBy: { name: "asc" },
    include: { batches: { orderBy: { name: "asc" } }, departments: { orderBy: { name: "asc" } } },
  });

  const scope = sp.scope ?? "batch";
  let title = "";
  let subtitle = "";
  let assessments: AssessmentWithStudent[] = [];
  let collegeMode = false;

  if (sp.id) {
    if (scope === "batch") {
      const batch = colleges.flatMap((c) => c.batches.map((b) => ({ ...b, college: c }))).find((b) => b.id === sp.id);
      if (batch) {
        title = `${batch.name} (${batch.year})`;
        subtitle = `Batch report · ${batch.college.name}`;
        assessments = await getAssessments({ student: { batchId: batch.id } });
      }
    } else if (scope === "department") {
      const dept = colleges.flatMap((c) => c.departments.map((d) => ({ ...d, college: c }))).find((d) => d.id === sp.id);
      if (dept) {
        title = dept.name;
        subtitle = `Department report · ${dept.college.name}`;
        assessments = await getAssessments({ student: { departmentId: dept.id } });
      }
    } else {
      const college = colleges.find((c) => c.id === sp.id);
      if (college) {
        title = college.name;
        subtitle = "College summary — batch-level aggregates only";
        collegeMode = true;
        assessments = await getAssessments({ student: { batch: { collegeId: college.id } } });
      }
    }
  }

  const latest = latestPerStudent(assessments);
  const avg = averages(latest);
  const cats = categoryCounts(latest);
  const flagged = latest.filter((a) => a.flagHighPriority || a.flagAnxiety || a.flagComm || a.flagInterview);
  const ranked = [...latest].sort((a, b) => b.finalScore - a.finalScore);
  const top = ranked.slice(0, 5);
  const bottom = ranked.slice(-5).reverse();

  const domainData = [
    { name: "Communication", score: avg.comm, color: DOMAIN_META.COMMUNICATION.color },
    { name: "Anxiety Control", score: avg.anxiety, color: DOMAIN_META.ANXIETY.color },
    { name: "Thought Org.", score: avg.thought, color: DOMAIN_META.THOUGHT.color },
    { name: "Interview", score: avg.interview, color: DOMAIN_META.INTERVIEW.color },
  ];

  // College mode: aggregate per batch (individual data restricted)
  const batchAgg = collegeMode
    ? [...new Map(latest.map((a) => [a.student.batch.id, a.student.batch])).values()].map((b) => {
        const members = latest.filter((a) => a.student.batch.id === b.id);
        const bAvg = averages(members);
        return {
          id: b.id,
          name: `${b.name} (${b.year})`,
          n: members.length,
          avg: bAvg.final,
          ready: members.filter((m) => m.category === "Placement Ready").length,
          highPriority: members.filter((m) => m.flagHighPriority).length,
        };
      })
    : [];

  return (
    <div>
      <SectionHeading kicker="Reporting & Output" title="Cohort reports" />

      <ReportPicker
        colleges={colleges.map((c) => ({
          id: c.id,
          name: c.name,
          code: c.code,
          departments: c.departments.map((d) => ({ id: d.id, name: d.name })),
          batches: c.batches.map((b) => ({ id: b.id, name: b.name, year: b.year })),
        }))}
        scope={scope}
        id={sp.id ?? ""}
      />

      {!sp.id || !title ? (
        <EmptyState title="Select a report scope" hint="Choose a batch, department or college above and press Generate." />
      ) : latest.length === 0 ? (
        <EmptyState title="No assessment data in this scope yet" />
      ) : (
        <div className="card print-page overflow-hidden">
          <header className="px-7 pt-7 pb-5 border-b-2 border-ink flex items-start justify-between gap-4">
            <div>
              <p className="kicker">{subtitle}</p>
              <h2 className="font-display text-[28px] mt-1">{title}</h2>
              <p className="text-[12px] text-ink-faint mt-1">
                Generated {new Date().toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" })} ·
                based on each student&apos;s most recent attempt
              </p>
            </div>
            <PrintButton />
          </header>

          <div className="grid grid-cols-2 md:grid-cols-4 divide-x divide-line border-b border-line text-center">
            {[
              { label: "Students Assessed", value: String(latest.length) },
              { label: "Avg. Readiness", value: avg.final.toFixed(1) },
              { label: "Placement Ready", value: `${cats.find((c) => c.name === "Placement Ready")?.value ?? 0}` },
              { label: "Flagged for Support", value: String(flagged.length) },
            ].map((s) => (
              <div key={s.label} className="py-5 px-2">
                <p className="font-display text-[30px] tabular-nums">{s.value}</p>
                <p className="kicker !text-[10px] mt-1">{s.label}</p>
              </div>
            ))}
          </div>

          <div className="grid md:grid-cols-2 gap-4 p-6 border-b border-line">
            <div>
              <p className="kicker mb-2">Category Distribution</p>
              <CategoryDonut data={cats} />
            </div>
            <div>
              <p className="kicker mb-2">Average Domain Scores</p>
              <DomainBars data={domainData} />
            </div>
          </div>

          {collegeMode ? (
            <div className="p-6">
              <p className="kicker mb-3">Batch-Level Summary</p>
              <p className="text-[12px] text-ink-faint mb-3">
                In line with the data-governance policy, college-level reporting is
                restricted to batch aggregates; individual student data is not shown.
              </p>
              <div className="overflow-x-auto">
              <table className="table-base min-w-[560px]">
                <thead>
                  <tr>
                    <th>Batch</th><th>Assessed</th><th>Avg Score</th><th>Placement Ready</th><th>High Priority</th>
                  </tr>
                </thead>
                <tbody>
                  {batchAgg.map((b) => (
                    <tr key={b.id}>
                      <td className="font-semibold">{b.name}</td>
                      <td>{b.n}</td>
                      <td><ScorePill score={b.avg} /></td>
                      <td>{b.ready}</td>
                      <td className={b.highPriority > 0 ? "text-red font-bold" : ""}>{b.highPriority}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              </div>
            </div>
          ) : (
            <>
              <div className="grid md:grid-cols-2 divide-x divide-line border-b border-line">
                <div className="p-6">
                  <p className="kicker mb-3">Top Performers</p>
                  <RankTable rows={top} />
                </div>
                <div className="p-6">
                  <p className="kicker mb-3">Needs Most Attention</p>
                  <RankTable rows={bottom} />
                </div>
              </div>
              <div className="p-6">
                <p className="kicker mb-3">Students Flagged for Support ({flagged.length})</p>
                {flagged.length === 0 ? (
                  <p className="text-[13px] text-green font-semibold">No students flagged in this cohort.</p>
                ) : (
                  <div className="overflow-x-auto">
                  <table className="table-base min-w-[560px]">
                    <thead>
                      <tr><th>Student</th><th>Final</th><th>Category</th><th>Flags</th></tr>
                    </thead>
                    <tbody>
                      {flagged.map((a) => (
                        <tr key={a.id}>
                          <td>
                            <Link href={`/admin/reports/student/${a.id}`} className="font-semibold hover:text-accent">
                              {a.student.fullName}
                            </Link>
                            <span className="text-ink-faint text-[12px]"> · {a.student.department.name}</span>
                          </td>
                          <td><ScorePill score={a.finalScore} /></td>
                          <td><CategoryBadge category={a.category} /></td>
                          <td className="text-[12px] text-red font-semibold">
                            {[
                              a.flagHighPriority && "High Priority",
                              a.flagAnxiety && "Anxiety",
                              a.flagComm && "Communication",
                              a.flagInterview && "Interview",
                            ].filter(Boolean).join(", ")}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}

function RankTable({ rows }: { rows: AssessmentWithStudent[] }) {
  return (
    <table className="table-base">
      <tbody>
        {rows.map((a, i) => (
          <tr key={a.id}>
            <td className="font-mono text-[12px] text-ink-faint w-8">{i + 1}</td>
            <td>
              <Link href={`/admin/reports/student/${a.id}`} className="font-semibold hover:text-accent text-[13px]">
                {a.student.fullName}
              </Link>
              <p className="text-[11.5px] text-ink-faint">{a.student.department.name}</p>
            </td>
            <td className="text-right"><ScorePill score={a.finalScore} /></td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
