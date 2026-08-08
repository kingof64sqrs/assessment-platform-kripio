import { prisma } from "@/lib/db";
import { TestFlow } from "@/components/test-flow";
import { CustomTestFlow } from "@/components/custom-test-flow";

export const dynamic = "force-dynamic";

export default async function TestPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const invite = await prisma.invite.findUnique({
    where: { token },
    include: {
      batch: {
        include: {
          college: {
            include: {
              departments: true,
              batches: { orderBy: { name: "asc" } },
            },
          },
        },
      },
      test: { include: { questions: { orderBy: { order: "asc" } } } },
    },
  });

  const expired = invite?.expiresAt ? invite.expiresAt < new Date() : false;
  const emptyCustom = invite?.test ? invite.test.questions.length === 0 : false;

  if (!invite || !invite.active || expired || emptyCustom) {
    return (
      <main className="flex-1 grid place-items-center px-6">
        <div className="card max-w-md p-8 text-center">
          <p className="font-display text-[40px]">⊘</p>
          <h1 className="font-display text-[24px] mt-2">This test link is not available</h1>
          <p className="text-[13.5px] text-ink-soft mt-3 leading-relaxed">
            {emptyCustom
              ? "This test has no questions yet. Please contact your trainer."
              : "The link may have expired or been disabled by your placement team. Please contact your trainer or placement coordinator for a fresh link."}
          </p>
        </div>
      </main>
    );
  }

  const departments = invite.batch.college.departments
    .map((d) => ({ id: d.id, name: d.name }))
    .sort((a, b) => a.name.localeCompare(b.name));

  const batches = invite.batch.college.batches
    .map((b) => ({ id: b.id, name: b.name, year: b.year }))
    .sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));

  if (invite.test) {
    return (
      <CustomTestFlow
        invite={{
          token: invite.token,
          batchName: invite.batch.name,
          collegeName: invite.batch.college.name,
          departments,
          batches,
          defaultBatchId: invite.batchId,
          test: {
            title: invite.test.title,
            description: invite.test.description,
            durationMin: invite.test.durationMin,
            questions: invite.test.questions.map((q) => ({
              id: q.id,
              order: q.order,
              type: q.type,
              text: q.text,
              options: (q.options as string[] | null) ?? null,
            })),
          },
        }}
      />
    );
  }

  return (
    <TestFlow
      invite={{
        token: invite.token,
        phase: invite.phase,
        batchName: invite.batch.name,
        collegeName: invite.batch.college.name,
        departments,
        batches,
        defaultBatchId: invite.batchId,
      }}
    />
  );
}
