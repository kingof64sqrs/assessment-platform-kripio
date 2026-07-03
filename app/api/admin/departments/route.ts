import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { z } from "zod";

const schema = z.object({ name: z.string().min(2), collegeId: z.string().min(1) });

export async function POST(req: NextRequest) {
  const parsed = schema.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) return NextResponse.json({ error: "Invalid input." }, { status: 400 });
  try {
    const dept = await prisma.department.create({ data: parsed.data });
    return NextResponse.json(dept);
  } catch {
    return NextResponse.json({ error: "Department already exists for this college." }, { status: 409 });
  }
}
