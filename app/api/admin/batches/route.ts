import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { z } from "zod";

const schema = z.object({
  name: z.string().min(2),
  year: z.coerce.number().int().min(2020).max(2040),
  collegeId: z.string().min(1),
});

export async function POST(req: NextRequest) {
  const parsed = schema.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) return NextResponse.json({ error: "Invalid input." }, { status: 400 });
  try {
    const batch = await prisma.batch.create({ data: parsed.data });
    return NextResponse.json(batch);
  } catch {
    return NextResponse.json({ error: "Batch already exists for this college." }, { status: 409 });
  }
}
