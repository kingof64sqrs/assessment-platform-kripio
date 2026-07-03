import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { z } from "zod";

const schema = z.object({
  title: z.string().min(2).max(160),
  description: z.string().max(600).optional(),
  durationMin: z.coerce.number().int().min(0).max(600).optional(),
});

export async function POST(req: NextRequest) {
  const parsed = schema.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) return NextResponse.json({ error: "Invalid input." }, { status: 400 });
  const test = await prisma.test.create({
    data: {
      title: parsed.data.title.trim(),
      description: parsed.data.description?.trim() || null,
      durationMin: parsed.data.durationMin || null,
    },
  });
  return NextResponse.json(test);
}
