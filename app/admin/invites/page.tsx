import { prisma } from "@/lib/db";
import { SectionHeading } from "@/components/ui";
import { InviteManager } from "@/components/invite-manager";

export const dynamic = "force-dynamic";

export default async function InvitesPage({
  searchParams,
}: {
  searchParams: Promise<{ test?: string }>;
}) {
  const sp = await searchParams;
  const [batches, tests, invites] = await Promise.all([
    prisma.batch.findMany({
      include: { college: true },
      orderBy: [{ college: { name: "asc" } }, { name: "asc" }],
    }),
    prisma.test.findMany({
      orderBy: { createdAt: "desc" },
      include: { _count: { select: { questions: true } } },
    }),
    prisma.invite.findMany({
      include: {
        batch: { include: { college: true } },
        test: true,
        _count: { select: { assessments: true, attempts: true } },
      },
      orderBy: { createdAt: "desc" },
    }),
  ]);

  return (
    <div>
      <SectionHeading kicker="Distribution" title="Test links" />
      <p className="text-[13.5px] text-ink-soft -mt-2 mb-5 max-w-2xl">
        Generate a secure link for the built-in Placement Readiness questionnaire
        or any custom test, per batch. Copy it or send it via email / WhatsApp —
        students open the link, give consent, fill their details and complete the
        test in full-screen mode.
      </p>
      <InviteManager
        initialTestId={sp.test}
        batches={batches.map((b) => ({
          id: b.id,
          label: `${b.college.name} — ${b.name} (${b.year})`,
        }))}
        tests={tests.map((t) => ({
          id: t.id,
          title: t.title,
          questionCount: t._count.questions,
        }))}
        invites={invites.map((i) => ({
          id: i.id,
          token: i.token,
          label: i.label,
          phase: i.phase,
          active: i.active,
          expiresAt: i.expiresAt?.toISOString() ?? null,
          createdAt: i.createdAt.toISOString(),
          batchName: i.batch.name,
          collegeName: i.batch.college.name,
          submissions: i._count.assessments + i._count.attempts,
          testTitle: i.test?.title ?? null,
        }))}
      />
    </div>
  );
}
