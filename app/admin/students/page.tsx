import Link from "next/link";
import { prisma } from "@/lib/db";
import { getCollegeOptions } from "@/lib/queries";
import { SectionHeading, CategoryBadge, ScorePill, FlagBadge, EmptyState } from "@/components/ui";
import { StudentActions } from "@/components/student-actions";
import { FilterBar } from "@/components/filter-bar";

export const dynamic = "force-dynamic";

interface Search {
  college?: string;
  department?: string;
  batch?: string;
  category?: string;
  q?: string;
}

export default async function StudentsPage({
  searchParams,
}: {
  searchParams: Promise<Search>;
}) {
  const sp = await searchParams;

  const [colleges, students] = await Promise.all([
    getCollegeOptions(),
    prisma.student.findMany({
      where: {
        ...(sp.batch ? { batchId: sp.batch } : {}),
        ...(sp.department ? { departmentId: sp.department } : {}),
        ...(sp.college ? { batch: { collegeId: sp.college } } : {}),
        ...(sp.q
          ? {
              OR: [
                { fullName: { contains: sp.q, mode: "insensitive" as const } },
                { email: { contains: sp.q, mode: "insensitive" as const } },
                { regNo: { contains: sp.q, mode: "insensitive" as const } },
              ],
            }
          : {}),
      },
      include: {
        department: true,
        batch: { include: { college: true } },
        assessments: { orderBy: { submittedAt: "desc" } },
      },
      orderBy: { fullName: "asc" },
    }),
  ]);

  const rows = students
    .map((s) => ({ s, latest: s.assessments[0] ?? null }))
    .filter((r) => (sp.category ? r.latest?.category === sp.category : true));

  return (
    <div>
      <SectionHeading kicker="Registry" title={`Students (${rows.length})`} />

      <FilterBar colleges={colleges} basePath="/admin/students" showCategory showSearch />

      {rows.length === 0 ? (
        <EmptyState title="No students match" hint="Adjust the filters, or share a test link so students can register." />
      ) : (
        <div className="card overflow-x-auto">
          <table className="table-base min-w-[900px]">
            <thead>
              <tr>
                <th>Student</th>
                <th>Dept / Batch</th>
                <th>Final</th>
                <th>Category</th>
                <th>Flags</th>
                <th>Integrity</th>
                <th>Attempts</th>
                <th>Report</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {rows.map(({ s, latest }) => (
                <tr key={s.id}>
                  <td>
                    <p className="font-semibold">{s.fullName}</p>
                    <p className="text-[12px] text-ink-faint">{s.regNo ?? s.email}</p>
                  </td>
                  <td className="text-ink-soft text-[12.5px]">
                    {s.department.name}
                    <br />
                    <span className="text-ink-faint">{s.batch.college.code} · {s.batch.name}</span>
                  </td>
                  <td>{latest ? <ScorePill score={latest.finalScore} /> : <span className="text-ink-faint text-[12px]">—</span>}</td>
                  <td>{latest ? <CategoryBadge category={latest.category} /> : <span className="text-ink-faint text-[12px]">Not assessed</span>}</td>
                  <td>
                    <div className="flex flex-wrap gap-1 max-w-[190px]">
                      {latest?.flagHighPriority && <FlagBadge label="High Priority" />}
                      {latest?.flagAnxiety && <FlagBadge label="Anxiety" />}
                      {latest?.flagComm && <FlagBadge label="Communication" />}
                      {latest?.flagInterview && <FlagBadge label="Interview" />}
                      {latest && !latest.flagAnxiety && !latest.flagComm && !latest.flagInterview && !latest.flagHighPriority && (
                        <span className="text-[12px] text-green font-semibold">Clear</span>
                      )}
                    </div>
                  </td>
                  <td>
                    {!latest ? (
                      <span className="text-ink-faint text-[12px]">—</span>
                    ) : latest.autoSubmitted ? (
                      <span className="badge" style={{ color: "#b3372b", background: "#f9e9e7", borderColor: "#dda49d" }}>
                        Auto-submitted
                      </span>
                    ) : latest.fullscreenExits + latest.tabSwitches > 0 ? (
                      <span className="badge" style={{ color: "#b7791f", background: "#f8f0e0", borderColor: "#d9bc85" }}>
                        {latest.fullscreenExits + latest.tabSwitches} violation{latest.fullscreenExits + latest.tabSwitches > 1 ? "s" : ""}
                      </span>
                    ) : (
                      <span className="text-[12px] text-green font-semibold">Clean</span>
                    )}
                  </td>
                  <td className="font-mono text-[12px] text-ink-soft">
                    {s.assessments.map((a) => a.phase).join(" + ") || "—"}
                  </td>
                  <td>
                    {latest ? (
                      <Link href={`/admin/reports/student/${latest.id}`} className="text-[12.5px] font-semibold text-accent hover:underline">
                        View →
                      </Link>
                    ) : (
                      <span className="text-ink-faint text-[12px]">—</span>
                    )}
                  </td>
                  <td>
                    <StudentActions
                      studentId={s.id}
                      studentName={s.fullName}
                      email={s.email}
                      phone={s.phone}
                      reportToken={latest?.reportToken ?? null}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
