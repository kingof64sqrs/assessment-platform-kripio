import { prisma } from "./db";
import { Prisma } from "@prisma/client";

export type AssessmentWithStudent = Prisma.AssessmentGetPayload<{
  include: {
    student: {
      include: {
        department: true;
        batch: { include: { college: true } };
      };
    };
  };
}>;

/** All assessments with full student context, newest first. */
export async function getAssessments(where: Prisma.AssessmentWhereInput = {}) {
  return prisma.assessment.findMany({
    where,
    include: {
      student: {
        include: { department: true, batch: { include: { college: true } } },
      },
    },
    orderBy: { submittedAt: "desc" },
  });
}

/**
 * Latest assessment per student (POST wins over PRE when both exist),
 * so cohort statistics always reflect the most recent measurement.
 */
export function latestPerStudent(assessments: AssessmentWithStudent[]) {
  const map = new Map<string, AssessmentWithStudent>();
  for (const a of assessments) {
    const cur = map.get(a.studentId);
    if (!cur || a.submittedAt > cur.submittedAt) map.set(a.studentId, a);
  }
  return [...map.values()];
}

export function averages(assessments: { commScore: number; anxietyScore: number; thoughtScore: number; interviewScore: number; finalScore: number }[]) {
  const n = assessments.length || 1;
  const sum = assessments.reduce(
    (acc, a) => ({
      comm: acc.comm + a.commScore,
      anxiety: acc.anxiety + a.anxietyScore,
      thought: acc.thought + a.thoughtScore,
      interview: acc.interview + a.interviewScore,
      final: acc.final + a.finalScore,
    }),
    { comm: 0, anxiety: 0, thought: 0, interview: 0, final: 0 }
  );
  return {
    comm: +(sum.comm / n).toFixed(1),
    anxiety: +(sum.anxiety / n).toFixed(1),
    thought: +(sum.thought / n).toFixed(1),
    interview: +(sum.interview / n).toFixed(1),
    final: +(sum.final / n).toFixed(1),
  };
}

/** College structure shaped for the client-side FilterBar / ReportPicker. */
export async function getCollegeOptions() {
  const colleges = await prisma.college.findMany({
    orderBy: { name: "asc" },
    include: {
      departments: { orderBy: { name: "asc" }, select: { id: true, name: true } },
      batches: { orderBy: { name: "asc" }, select: { id: true, name: true, year: true } },
    },
  });
  return colleges.map((c) => ({
    id: c.id,
    name: c.name,
    code: c.code,
    departments: c.departments,
    batches: c.batches,
  }));
}

/** Build an Assessment where-clause from cohort filter query params. */
export function cohortWhere(sp: { college?: string; department?: string; batch?: string }): Prisma.AssessmentWhereInput {
  const student: Prisma.StudentWhereInput = {};
  if (sp.batch) student.batchId = sp.batch;
  if (sp.department) student.departmentId = sp.department;
  if (sp.college) student.batch = { collegeId: sp.college };
  return Object.keys(student).length ? { student } : {};
}

export function categoryCounts(assessments: { category: string }[]) {
  const order = ["Placement Ready", "Almost Ready", "Developing", "Needs Intensive Support"];
  const counts = new Map<string, number>(order.map((o) => [o, 0]));
  for (const a of assessments) counts.set(a.category, (counts.get(a.category) ?? 0) + 1);
  return order.map((name) => ({ name, value: counts.get(name) ?? 0 }));
}
