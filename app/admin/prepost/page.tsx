import Link from "next/link";
import { prisma } from "@/lib/db";
import { getCollegeOptions } from "@/lib/queries";
import { SectionHeading, ScorePill, CategoryBadge, EmptyState } from "@/components/ui";
import { GroupedBars } from "@/components/charts";
import { FilterBar } from "@/components/filter-bar";

export const dynamic = "force-dynamic";

export default async function PrePostPage({
  searchParams,
}: {
  searchParams: Promise<{ college?: string; department?: string; batch?: string }>;
}) {
  const sp = await searchParams;
  const [colleges, students] = await Promise.all([
    getCollegeOptions(),
    prisma.student.findMany({
      where: {
        ...(sp.batch ? { batchId: sp.batch } : {}),
        ...(sp.department ? { departmentId: sp.department } : {}),
        ...(sp.college ? { batch: { collegeId: sp.college } } : {}),
      },
      include: {
        department: true,
        batch: { include: { college: true } },
        assessments: true,
      },
    }),
  ]);

  const pairs = students
    .map((s) => {
      const pre = s.assessments.find((a) => a.phase === "PRE");
      const post = s.assessments.find((a) => a.phase === "POST");
      return pre && post ? { s, pre, post } : null;
    })
    .filter((p): p is NonNullable<typeof p> => p !== null)
    .map((p) => ({
      ...p,
      delta: +(p.post.finalScore - p.pre.finalScore).toFixed(1),
      pct:
        p.pre.finalScore > 0
          ? +(((p.post.finalScore - p.pre.finalScore) / p.pre.finalScore) * 100).toFixed(1)
          : 0,
    }))
    .sort((a, b) => b.delta - a.delta);

  const avg = (nums: number[]) =>
    nums.length ? +(nums.reduce((a, b) => a + b, 0) / nums.length).toFixed(1) : 0;

  const chartData = [
    { name: "Communication", Pre: avg(pairs.map((p) => p.pre.commScore)), Post: avg(pairs.map((p) => p.post.commScore)) },
    { name: "Anxiety Control", Pre: avg(pairs.map((p) => p.pre.anxietyScore)), Post: avg(pairs.map((p) => p.post.anxietyScore)) },
    { name: "Thought Org.", Pre: avg(pairs.map((p) => p.pre.thoughtScore)), Post: avg(pairs.map((p) => p.post.thoughtScore)) },
    { name: "Interview", Pre: avg(pairs.map((p) => p.pre.interviewScore)), Post: avg(pairs.map((p) => p.post.interviewScore)) },
    { name: "Overall", Pre: avg(pairs.map((p) => p.pre.finalScore)), Post: avg(pairs.map((p) => p.post.finalScore)) },
  ];

  const improved = pairs.filter((p) => p.delta > 0).length;

  return (
    <div>
      <SectionHeading
        kicker="Pre / Post Comparison"
        title="Training impact"
      />
      <p className="text-[13.5px] text-ink-soft -mt-2 mb-6 max-w-2xl">
        Students who completed both the baseline (PRE) and the repeat (POST)
        assessment. Improvement is the change in the overall readiness score.
      </p>

      <FilterBar colleges={colleges} basePath="/admin/prepost" />

      {pairs.length === 0 ? (
        <EmptyState
          title="No pre/post pairs yet"
          hint="Issue a POST-phase test link to a batch that has completed the baseline. Students are matched by email."
        />
      ) : (
        <>
          <div className="grid md:grid-cols-3 gap-4 mb-4">
            <div className="card p-5">
              <p className="kicker">Students Reassessed</p>
              <p className="font-display text-[34px] mt-2">{pairs.length}</p>
            </div>
            <div className="card p-5">
              <p className="kicker">Improved</p>
              <p className="font-display text-[34px] mt-2 text-green">
                {improved}
                <span className="text-[16px] text-ink-faint"> / {pairs.length}</span>
              </p>
            </div>
            <div className="card p-5">
              <p className="kicker">Avg. Improvement</p>
              <p className="font-display text-[34px] mt-2">
                {avg(pairs.map((p) => p.delta)) > 0 ? "+" : ""}
                {avg(pairs.map((p) => p.delta))}
                <span className="text-[16px] text-ink-faint"> pts</span>
              </p>
            </div>
          </div>

          <div className="card p-5 mb-4">
            <p className="kicker mb-2">Cohort Averages — Pre vs Post</p>
            <GroupedBars data={chartData} seriesA="Pre" seriesB="Post" colorA="#b9b0a0" colorB="#c34f2a" />
          </div>

          <div className="card overflow-x-auto">
            <table className="table-base min-w-[760px]">
              <thead>
                <tr>
                  <th>Student</th>
                  <th>Department</th>
                  <th>Pre</th>
                  <th>Post</th>
                  <th>Change</th>
                  <th>%</th>
                  <th>Now</th>
                  <th>Report</th>
                </tr>
              </thead>
              <tbody>
                {pairs.map((p) => (
                  <tr key={p.s.id}>
                    <td className="font-semibold">{p.s.fullName}</td>
                    <td className="text-ink-soft text-[12.5px]">{p.s.department.name}</td>
                    <td><ScorePill score={p.pre.finalScore} /></td>
                    <td><ScorePill score={p.post.finalScore} /></td>
                    <td>
                      <span className={`font-mono font-bold text-[13px] ${p.delta >= 0 ? "text-green" : "text-red"}`}>
                        {p.delta >= 0 ? "▲ +" : "▼ "}{p.delta}
                      </span>
                    </td>
                    <td className={`font-mono text-[12.5px] ${p.pct >= 0 ? "text-green" : "text-red"}`}>
                      {p.pct >= 0 ? "+" : ""}{p.pct}%
                    </td>
                    <td><CategoryBadge category={p.post.category} /></td>
                    <td>
                      <Link href={`/admin/reports/student/${p.post.id}`} className="text-[12.5px] font-semibold text-accent hover:underline">
                        View →
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
