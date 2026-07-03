import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const body = await req.json().catch(() => ({}));
  const invite = await prisma.invite.update({
    where: { id },
    data: { active: Boolean(body.active) },
  });
  return NextResponse.json(invite);
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  await prisma.invite.delete({ where: { id } }).catch(() => null);
  return NextResponse.json({ ok: true });
}
