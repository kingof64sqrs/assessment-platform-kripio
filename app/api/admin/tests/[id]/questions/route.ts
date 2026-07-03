import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { z } from "zod";

const schema = z.object({
  type: z.enum(["LIKERT", "MCQ", "TEXT"]),
  text: z.string().min(3).max(1000),
  options: z.array(z.string().min(1).max(300)).min(2).max(6).optional(),
  correctIndex: z.number().int().min(0).max(5).nullable().optional(),
  marks: z.coerce.number().min(0).max(100).default(1),
});

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const parsed = schema.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) return NextResponse.json({ error: "Invalid question." }, { status: 400 });
  const d = parsed.data;

  if (d.type === "MCQ") {
    if (!d.options || d.options.length < 2)
      return NextResponse.json({ error: "MCQ needs at least 2 options." }, { status: 400 });
    if (d.correctIndex != null && d.correctIndex >= d.options.length)
      return NextResponse.json({ error: "Correct option out of range." }, { status: 400 });
  }

  const last = await prisma.testQuestion.findFirst({
    where: { testId: id },
    orderBy: { order: "desc" },
  });

  const question = await prisma.testQuestion.create({
    data: {
      testId: id,
      order: (last?.order ?? 0) + 1,
      type: d.type,
      text: d.text.trim(),
      options: d.type === "MCQ" ? d.options : undefined,
      correctIndex: d.type === "MCQ" ? d.correctIndex ?? null : null,
      marks: d.type === "MCQ" ? d.marks : 0,
    },
  });
  return NextResponse.json(question);
}
