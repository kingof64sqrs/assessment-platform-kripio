import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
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
    careerGoal: z.string().max(60),
    targetRole: z.string().max(80).optional().or(z.literal("")),
  }),
  consentAt: z.string().datetime(),
  startedAt: z.string().datetime(),
  durationSec: z.number().int().min(0).max(24 * 3600),
  fullscreenExits: z.number().int().min(0).max(1000),
  tabSwitches: z.number().int().min(0).max(1000).default(0),
  autoSubmitted: z.boolean().default(false),
  answers: z.record(z.string(), z.union([z.number().int().min(0).max(5), z.string().max(5000)])),
});

export async function POST(req: NextRequest) {
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid submission data." }, { status: 400 });
  }
  const { token, profile, consentAt, startedAt, durationSec, fullscreenExits, tabSwitches, autoSubmitted, answers } = parsed.data;

  const invite = await prisma.invite.findUnique({
    where: { token },
    include: {
      batch: { include: { college: { include: { departments: true } } } },
      test: { include: { questions: true } },
    },
  });
  if (!invite || !invite.active || (invite.expiresAt && invite.expiresAt < new Date())) {
    return NextResponse.json({ error: "This test link is no longer valid." }, { status: 410 });
  }
  if (!invite.test) {
    return NextResponse.json({ error: "This link is not for a custom test." }, { status: 400 });
  }
  if (!invite.batch.college.departments.some((d) => d.id === profile.departmentId)) {
    return NextResponse.json({ error: "Invalid department selection." }, { status: 400 });
  }

  // Completeness: unless auto-submitted, every question needs an answer
  // (TEXT may be blank only on auto-submit).
  if (!autoSubmitted) {
    for (const q of invite.test.questions) {
      const a = answers[q.id];
      if (a === undefined || a === "" || a === null) {
        return NextResponse.json({ error: "All questions must be answered." }, { status: 400 });
      }
    }
  }

  // Server-side MCQ scoring.
  let earned = 0;
  let possible = 0;
  for (const q of invite.test.questions) {
    if (q.type === "MCQ" && q.correctIndex !== null) {
      possible += q.marks;
      if (Number(answers[q.id]) === q.correctIndex) earned += q.marks;
    }
  }
  const percent = possible > 0 ? Math.round((earned / possible) * 1000) / 10 : null;

  const email = profile.email.toLowerCase().trim();
  const student = await prisma.student.upsert({
    where: { batchId_email: { batchId: invite.batchId, email } },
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
      batchId: invite.batchId,
    },
  });

  const existing = await prisma.testAttempt.findFirst({
    where: { testId: invite.testId!, studentId: student.id },
  });
  if (existing) {
    return NextResponse.json(
      {
        error: "You have already submitted this test. Your result link remains valid.",
        reportToken: existing.reportToken,
      },
      { status: 409 }
    );
  }

  const attempt = await prisma.testAttempt.create({
    data: {
      testId: invite.testId!,
      studentId: student.id,
      inviteId: invite.id,
      consentAt: new Date(consentAt),
      startedAt: new Date(startedAt),
      durationSec,
      fullscreenExits,
      tabSwitches,
      autoSubmitted,
      answers,
      earned,
      possible,
      percent,
    },
  });

  return NextResponse.json({
    reportToken: attempt.reportToken,
    earned,
    possible,
    percent,
  });
}
