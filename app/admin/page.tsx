import Link from "next/link";
import {
  getAssessments,
  latestPerStudent,
  averages,
  categoryCounts,
  getCollegeOptions,
  cohortWhere,
} from "@/lib/queries";
import { DOMAIN_META } from "@/lib/questions";
import { StatCard, SectionHeading, CategoryBadge, ScorePill, EmptyState } from "@/components/ui";
import { CategoryDonut, DomainBars, GroupedBars } from "@/components/charts";
import { FilterBar } from "@/components/filter-bar";

export const dynamic = "force-dynamic";

interface Search {
  college?: string;
  department?: string;
  batch?: string;
}

export default async function AdminOverview({
  searchParams,
}: {
  searchParams: Promise<Search>;
}) {
  const sp = await searchParams;
  const [colleges, all] = await Promise.all([
    getCollegeOptions(),
    getAssessments(cohortWhere(sp)),
  ]);
  const latest = latestPerStudent(all);
  const avg = averages(latest);
  const cats = categoryCounts(latest);
  const ready = cats.find((c) => c.name === "Placement Ready")?.value ?? 0;
  const highPriority = latest.filter((a) => a.flagHighPriority).length;
  const flagged = latest.filter(
    (a) => a.flagAnxiety || a.flagComm || a.flagInterview || a.flagHighPriority
  ).length;

  const domainData = [
    { name: "Communication", score: avg.comm, color: DOMAIN_META.COMMUNICATION.color },
    { name: "Anxiety Control", score: avg.anxiety, color: DOMAIN_META.ANXIETY.color },
    { name: "Thought Org.", score: avg.thought, color: DOMAIN_META.THOUGHT.color },
    { name: "Interview", score: avg.interview, color: DOMAIN_META.INTERVIEW.color },
  ];

  const deptMap = new Map<string, { name: string; scores: number[] }>();
  for (const a of latest) {
    const key = a.student.department.id;
    const entry = deptMap.get(key) ?? { name: a.student.department.name, scores: [] };
    entry.scores.push(a.finalScore);
    deptMap.set(key, entry);
  }
  const deptData = [...deptMap.values()].map((d) => ({
    name: d.name.length > 16 ? d.name.slice(0, 15) + "…" : d.name,
    "Avg Readiness": +(d.scores.reduce((a, b) => a + b, 0) / d.scores.length).toFixed(1),
    Students: d.scores.length,
  }));

  const recent = all.slice(0, 8);

  return (
    <div>
      <SectionHeading
        kicker="Executive Overview"
        title="Cohort readiness at a glance"
        action={
          <Link href="/admin/invites" className="btn btn-accent btn-sm">
            + Issue Test Link
          </Link>
        }
      />

      <FilterBar colleges={colleges} basePath="/admin" />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 anim-rise">
        <StatCard label="Students Assessed" value={latest.length} sub={`${all.length} total submissions`} accent="#31567f" />
        <StatCard label="Avg. Readiness Score" value={avg.final.toFixed(1)} sub="weighted composite / 100" accent="#1d6a6a" />
        <StatCard label="Placement Ready" value={ready} sub={latest.length ? `${Math.round((ready / latest.length) * 100)}% of cohort` : "—"} accent="#2f7d5c" />
        <StatCard label="High Priority" value={highPriority} sub={`${flagged} students carry ≥1 flag`} accent="#b3372b" />
      </div>

      {latest.length === 0 ? (
        <div className="mt-6">
          <EmptyState
            title="No assessments in this scope yet"
            hint="Adjust the filters, or create a college, batch and test link and share it with students."
          />
        </div>
      ) : (
        <>
          <div className="grid lg:grid-cols-2 gap-4 mt-4 anim-rise anim-d1">
            <div className="card p-4 sm:p-5">
              <p className="kicker mb-2">Category Distribution</p>
              <CategoryDonut data={cats} />
            </div>
            <div className="card p-4 sm:p-5">
              <p className="kicker mb-2">Average Domain Scores</p>
              <DomainBars data={domainData} />
            </div>
          </div>

          <div className="card p-4 sm:p-5 mt-4 anim-rise anim-d2">
            <p className="kicker mb-2">Department Comparison — Average Readiness</p>
            <GroupedBars data={deptData} seriesA="Students" seriesB="Avg Readiness" colorA="#b9b0a0" colorB="#1d6a6a" />
          </div>

          <div className="card mt-4 anim-rise anim-d3">
            <div className="flex items-center justify-between px-4 sm:px-5 pt-4 pb-2">
              <p className="kicker">Recent Submissions</p>
              <Link href="/admin/students" className="text-[12.5px] font-semibold text-accent hover:underline">
                View all →
              </Link>
            </div>
            <div className="overflow-x-auto">
              <table className="table-base min-w-[640px]">
                <thead>
                  <tr>
                    <th>Student</th>
                    <th>Department</th>
                    <th>Phase</th>
                    <th>Score</th>
                    <th>Category</th>
                    <th>Submitted</th>
                  </tr>
                </thead>
                <tbody>
                  {recent.map((a) => (
                    <tr key={a.id}>
                      <td>
                        <Link href={`/admin/reports/student/${a.id}`} className="font-semibold hover:text-accent">
                          {a.student.fullName}
                        </Link>
                        {a.autoSubmitted && (
                          <span className="ml-2 text-[10.5px] font-bold text-red uppercase tracking-wide">auto-submitted</span>
                        )}
                      </td>
                      <td className="text-ink-soft">{a.student.department.name}</td>
                      <td>
                        <span className="font-mono text-[11px] font-bold text-ink-soft">{a.phase}</span>
                      </td>
                      <td><ScorePill score={a.finalScore} /></td>
                      <td><CategoryBadge category={a.category} /></td>
                      <td className="text-ink-faint text-[12.5px]">
                        {a.submittedAt.toLocaleDateString("en-IN", { day: "numeric", month: "short" })}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
