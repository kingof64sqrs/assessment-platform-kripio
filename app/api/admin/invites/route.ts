import { NextRequest, NextResponse } from "next/server";
import { randomBytes } from "crypto";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { z } from "zod";

const schema = z.object({
  batchId: z.string().min(1),
  phase: z.enum(["PRE", "POST"]),
  label: z.string().optional(),
  testId: z.string().optional(), // undefined/empty → built-in questionnaire
  expiresInDays: z.coerce.number().int().min(0).max(365).optional(),
});

export async function POST(req: NextRequest) {
  const session = await getSession();
  const parsed = schema.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) return NextResponse.json({ error: "Invalid input." }, { status: 400 });

  const { batchId, phase, label, testId, expiresInDays } = parsed.data;
  const invite = await prisma.invite.create({
    data: {
      token: randomBytes(9).toString("base64url"),
      batchId,
      phase,
      label: label || null,
      testId: testId || null,
      createdById: session?.sub,
      expiresAt:
        expiresInDays && expiresInDays > 0
          ? new Date(Date.now() + expiresInDays * 86400000)
          : null,
    },
  });
  return NextResponse.json(invite);
}
