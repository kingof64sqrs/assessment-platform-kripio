import Link from "next/link";
import { prisma } from "@/lib/db";
import { SectionHeading, EmptyState } from "@/components/ui";
import { CreateTestForm, TemplateButton } from "@/components/test-list";

export const dynamic = "force-dynamic";

export default async function TestsPage() {
  const tests = await prisma.test.findMany({
    orderBy: { createdAt: "desc" },
    include: { _count: { select: { questions: true, attempts: true, invites: true } } },
  });

  return (
    <div>
      <SectionHeading
        kicker="Test Builder"
        title="Custom tests"
        action={<TemplateButton />}
      />
      <p className="text-[13.5px] text-ink-soft -mt-2 mb-5 max-w-2xl">
        Build your own tests with MCQ (auto-scored), text-box and Likert
        questions — add questions one by one or bulk-import from the Excel
        template. The built-in Placement Readiness questionnaire stays available
        on the Test Links page.
      </p>

      <CreateTestForm />

      <div className="space-y-3 mt-5">
        {tests.map((t) => (
          <Link
            key={t.id}
            href={`/admin/tests/${t.id}`}
            className="card p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3 hover:shadow-pop transition-shadow block"
          >
            <div className="min-w-0">
              <p className="font-display text-[19px] leading-snug">{t.title}</p>
              <p className="text-[12.5px] text-ink-faint mt-0.5">
                {t._count.questions} questions · {t._count.invites} links · {t._count.attempts} submissions
                {t.durationMin ? ` · ${t.durationMin} min` : ""}
              </p>
              {t.description && <p className="text-[13px] text-ink-soft mt-1 truncate max-w-xl">{t.description}</p>}
            </div>
            <span className="text-[13px] font-semibold text-accent shrink-0">Manage →</span>
          </Link>
        ))}
        {tests.length === 0 && (
          <EmptyState title="No custom tests yet" hint="Create one above, then add questions manually or import them from Excel." />
        )}
      </div>
    </div>
  );
}
