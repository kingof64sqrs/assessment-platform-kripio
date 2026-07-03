import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const body = await req.json().catch(() => ({}));
  const test = await prisma.test.update({
    where: { id },
    data: {
      ...(body.title ? { title: String(body.title).trim() } : {}),
      ...(body.description !== undefined ? { description: String(body.description).trim() || null } : {}),
      ...(body.durationMin !== undefined ? { durationMin: Number(body.durationMin) || null } : {}),
    },
  });
  return NextResponse.json(test);
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  await prisma.test.delete({ where: { id } }).catch(() => null);
  return NextResponse.json({ ok: true });
}
