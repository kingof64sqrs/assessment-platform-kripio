import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { computeScores } from "@/lib/scoring";
import { z } from "zod";

const schema = z.object({
  token: z.string().min(1),
  profile: z.object({
    fullName: z.string().min(2).max(120),
    email: z.string().email(),
    phone: z.string().min(8).max(20),
    regNo: z.string().max(40).optional().or(z.literal("")),
    gender: z.string().max(20).optional().or(z.literal("")),
    departmentId: z.string().min(1),
    batchId: z.string().optional(),
    careerGoal: z.string().max(60),
    targetRole: z.string().max(80).optional().or(z.literal("")),
  }),
  consentAt: z.string().datetime(),
  startedAt: z.string().datetime(),
  durationSec: z.number().int().min(0).max(24 * 3600),
  fullscreenExits: z.number().int().min(0).max(1000),
  tabSwitches: z.number().int().min(0).max(1000).default(0),
  autoSubmitted: z.boolean().default(false),
  answers: z.record(z.string(), z.number().int().min(1).max(5)),
});

export async function POST(req: NextRequest) {
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid submission data." }, { status: 400 });
  }
  const { token, profile, consentAt, startedAt, durationSec, fullscreenExits, tabSwitches, autoSubmitted } = parsed.data;
  let { answers } = parsed.data;

  const invite = await prisma.invite.findUnique({
    where: { token },
    include: { batch: { include: { college: { include: { departments: true } } } } },
  });
  if (!invite || !invite.active || (invite.expiresAt && invite.expiresAt < new Date())) {
    return NextResponse.json({ error: "This test link is no longer valid." }, { status: 410 });
  }
  if (!invite.batch.college.departments.some((d) => d.id === profile.departmentId)) {
    return NextResponse.json({ error: "Invalid department selection." }, { status: 400 });
  }

  // Student-chosen batch — must belong to the same college as the link.
  let chosenBatchId = invite.batchId;
  if (profile.batchId && profile.batchId !== invite.batchId) {
    const batch = await prisma.batch.findUnique({ where: { id: profile.batchId } });
    if (!batch || batch.collegeId !== invite.batch.collegeId) {
      return NextResponse.json({ error: "Invalid batch selection." }, { status: 400 });
    }
    chosenBatchId = batch.id;
  }

  // Auto-submitted tests (proctoring violations) may be incomplete —
  // unanswered items are recorded as Neutral (3) so scoring stays defined.
  if (autoSubmitted) {
    const filled: Record<string, number> = {};
    for (let i = 1; i <= 30; i++) filled[String(i)] = answers[String(i)] ?? 3;
    answers = filled;
  }

  // Score server-side — the client never computes or sends scores.
  let scores;
  try {
    scores = computeScores(answers);
  } catch {
    return NextResponse.json({ error: "All 30 questions must be answered." }, { status: 400 });
  }

  const email = profile.email.toLowerCase().trim();

  const student = await prisma.student.upsert({
    where: { batchId_email: { batchId: chosenBatchId, email } },
    update: {
      fullName: profile.fullName.trim(),
      phone: profile.phone.trim(),
      regNo: profile.regNo?.trim() || null,
      gender: profile.gender || null,
      careerGoal: profile.careerGoal,
      targetRole: profile.targetRole?.trim() || null,
      departmentId: profile.departmentId,
    },
    create: {
      fullName: profile.fullName.trim(),
      email,
      phone: profile.phone.trim(),
      regNo: profile.regNo?.trim() || null,
      gender: profile.gender || null,
      careerGoal: profile.careerGoal,
      targetRole: profile.targetRole?.trim() || null,
      departmentId: profile.departmentId,
      batchId: chosenBatchId,
    },
  });

  const existing = await prisma.assessment.findUnique({
    where: { studentId_phase: { studentId: student.id, phase: invite.phase } },
  });
  if (existing) {
    return NextResponse.json(
      {
        error: `You have already completed the ${invite.phase === "PRE" ? "baseline" : "post-training"} assessment. Your report link remains valid.`,
        reportToken: existing.reportToken,
      },
      { status: 409 }
    );
  }

  const assessment = await prisma.assessment.create({
    data: {
      studentId: student.id,
      inviteId: invite.id,
      phase: invite.phase,
      consentAt: new Date(consentAt),
      startedAt: new Date(startedAt),
      durationSec,
      fullscreenExits,
      tabSwitches,
      autoSubmitted,
      answers,
      commScore: scores.domainScores.COMMUNICATION,
      anxietyScore: scores.domainScores.ANXIETY,
      thoughtScore: scores.domainScores.THOUGHT,
      interviewScore: scores.domainScores.INTERVIEW,
      finalScore: scores.finalScore,
      category: scores.category.name,
      flagAnxiety: scores.flags.anxietySupport,
      flagComm: scores.flags.communicationSupport,
      flagInterview: scores.flags.interviewBasics,
      flagHighPriority: scores.flags.highPriority,
    },
  });

  return NextResponse.json({
    reportToken: assessment.reportToken,
    finalScore: assessment.finalScore,
    category: assessment.category,
  });
}
