import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { ReportView } from "@/components/report-view";
import { PrintButton } from "@/components/print-button";

export const dynamic = "force-dynamic";

/**
 * Student-facing report, accessed only via the unguessable per-assessment
 * report token. Students can see their own report and nothing else.
 */
export default async function MyReportPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const assessment = await prisma.assessment.findUnique({
    where: { reportToken: token },
    include: {
      student: {
        include: {
          department: true,
          batch: { include: { college: true } },
          assessments: true,
        },
      },
    },
  });
  if (!assessment) notFound();

  const previous =
    assessment.phase === "POST"
      ? assessment.student.assessments.find((a) => a.phase === "PRE") ?? null
      : null;

  return (
    <main className="flex-1 px-4 py-8">
      <div className="max-w-[820px] mx-auto flex items-center justify-between mb-4 no-print">
        <p className="text-[13px] text-ink-faint">
          Confidential — this report is personal to you.
        </p>
        <PrintButton />
      </div>
      <ReportView
        data={{
          student: {
            fullName: assessment.student.fullName,
            regNo: assessment.student.regNo,
            email: assessment.student.email,
            careerGoal: assessment.student.careerGoal,
            targetRole: assessment.student.targetRole,
            departmentName: assessment.student.department.name,
            batchName: assessment.student.batch.name,
            collegeName: assessment.student.batch.college.name,
          },
          assessment: {
            phase: assessment.phase,
            submittedAt: assessment.submittedAt,
            commScore: assessment.commScore,
            anxietyScore: assessment.anxietyScore,
            thoughtScore: assessment.thoughtScore,
            interviewScore: assessment.interviewScore,
            finalScore: assessment.finalScore,
            category: assessment.category,
            flagAnxiety: assessment.flagAnxiety,
            flagComm: assessment.flagComm,
            flagInterview: assessment.flagInterview,
            flagHighPriority: assessment.flagHighPriority,
            fullscreenExits: assessment.fullscreenExits,
            tabSwitches: assessment.tabSwitches,
            autoSubmitted: assessment.autoSubmitted,
            durationSec: assessment.durationSec,
          },
          previous: previous
            ? { finalScore: previous.finalScore, submittedAt: previous.submittedAt }
            : null,
        }}
      />
    </main>
  );
}
