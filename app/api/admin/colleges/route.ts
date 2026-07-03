import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { z } from "zod";

const schema = z.object({
  name: z.string().min(2),
  code: z.string().min(2).max(20),
  city: z.string().optional(),
});

export async function POST(req: NextRequest) {
  const parsed = schema.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) return NextResponse.json({ error: "Invalid input." }, { status: 400 });
  try {
    const college = await prisma.college.create({ data: parsed.data });
    return NextResponse.json(college);
  } catch {
    return NextResponse.json({ error: "College name or code already exists." }, { status: 409 });
  }
}
