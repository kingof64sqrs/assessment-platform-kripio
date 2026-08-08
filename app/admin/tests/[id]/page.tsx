import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { QuestionManager } from "@/components/question-manager";
import { DeleteTestButton } from "@/components/test-list";

export const dynamic = "force-dynamic";

export default async function TestDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const test = await prisma.test.findUnique({
    where: { id },
    include: {
      questions: { orderBy: { order: "asc" } },
      _count: { select: { attempts: true, invites: true } },
    },
  });
  if (!test) notFound();

  const scoredMarks = test.questions
    .filter((q) => q.type === "MCQ" && q.correctIndex !== null)
    .reduce((s, q) => s + q.marks, 0);

  return (
    <div>
      <Link href="/admin/tests" className="text-[13px] text-ink-faint hover:text-ink underline underline-offset-4">
        ← All tests
      </Link>
      <div className="flex flex-wrap items-end justify-between gap-3 mt-3 mb-5">
        <div>
          <p className="kicker">Custom Test</p>
          <h1 className="font-display text-[24px] sm:text-[30px] leading-tight mt-1">{test.title}</h1>
          <p className="text-[12.5px] text-ink-faint mt-1">
            {test.questions.length} questions · {scoredMarks} scorable marks
            {test.durationMin ? ` · ${test.durationMin} min` : ""} · {test._count.attempts} submissions
          </p>
          {test.description && <p className="text-[13.5px] text-ink-soft mt-1 max-w-2xl">{test.description}</p>}
        </div>
        <div className="flex items-center gap-2">
          <Link href={`/admin/tests/${test.id}/results`} className="btn btn-primary btn-sm">
            Results ({test._count.attempts})
          </Link>
          <Link href={`/admin/invites?test=${test.id}`} className="btn btn-accent btn-sm">
            + Issue Link
          </Link>
          <DeleteTestButton testId={test.id} title={test.title} />
        </div>
      </div>

      <QuestionManager
        testId={test.id}
        questions={test.questions.map((q) => ({
          id: q.id,
          order: q.order,
          type: q.type,
          text: q.text,
          options: (q.options as string[] | null) ?? null,
          correctIndex: q.correctIndex,
          optionScores: (q.optionScores as number[] | null) ?? null,
          section: q.section,
          marks: q.marks,
        }))}
      />
    </div>
  );
}
