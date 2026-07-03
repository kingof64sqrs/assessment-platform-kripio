import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { ReportView } from "@/components/report-view";
import { PrintButton } from "@/components/print-button";

export const dynamic = "force-dynamic";

export default async function StudentReportPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const assessment = await prisma.assessment.findUnique({
    where: { id },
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

  const reportUrl = `${process.env.NEXT_PUBLIC_APP_URL ?? ""}/my-report/${assessment.reportToken}`;

  return (
    <div>
      <div className="flex items-center justify-between mb-5 no-print">
        <Link href="/admin/students" className="text-[13px] text-ink-faint hover:text-ink underline underline-offset-4">
          ← Back to students
        </Link>
        <div className="flex items-center gap-2">
          <a className="btn btn-ghost btn-sm" href={`mailto:${assessment.student.email}?subject=${encodeURIComponent("Your Placement Readiness Report")}&body=${encodeURIComponent(`Dear ${assessment.student.fullName},\n\nYour placement readiness report is ready:\n${reportUrl}\n\nBest regards,\nPlacement Training Team`)}`}>
            ✉ Email to student
          </a>
          <PrintButton />
        </div>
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
          showIntegrity: true,
          previous: previous
            ? { finalScore: previous.finalScore, submittedAt: previous.submittedAt }
            : null,
        }}
      />
    </div>
  );
}
