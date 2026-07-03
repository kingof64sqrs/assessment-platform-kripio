import { DOMAIN_META, QuestionDomain } from "@/lib/questions";
import { domainNarrative, categoryFor, FLAG_META, DOMAIN_WEIGHTS } from "@/lib/scoring";
import { CategoryBadge } from "@/components/ui";
import { DomainRadar } from "@/components/charts";

export interface ReportData {
  student: {
    fullName: string;
    regNo: string | null;
    email: string;
    careerGoal: string | null;
    targetRole: string | null;
    departmentName: string;
    batchName: string;
    collegeName: string;
  };
  assessment: {
    phase: "PRE" | "POST";
    submittedAt: Date;
    commScore: number;
    anxietyScore: number;
    thoughtScore: number;
    interviewScore: number;
    finalScore: number;
    category: string;
    flagAnxiety: boolean;
    flagComm: boolean;
    flagInterview: boolean;
    flagHighPriority: boolean;
    fullscreenExits: number;
    tabSwitches: number;
    autoSubmitted: boolean;
    durationSec: number;
  };
  /** Show the proctoring/integrity block (admin view only). */
  showIntegrity?: boolean;
  previous?: {
    finalScore: number;
    submittedAt: Date;
  } | null;
}

const DOMAIN_ORDER: { key: QuestionDomain; field: "commScore" | "anxietyScore" | "thoughtScore" | "interviewScore" }[] = [
  { key: "COMMUNICATION", field: "commScore" },
  { key: "ANXIETY", field: "anxietyScore" },
  { key: "THOUGHT", field: "thoughtScore" },
  { key: "INTERVIEW", field: "interviewScore" },
];

function bandLabel(score: number) {
  if (score >= 85) return "Strong";
  if (score >= 70) return "Good";
  if (score >= 50) return "Developing";
  return "Needs Support";
}

export function ReportView({ data }: { data: ReportData }) {
  const { student, assessment, previous } = data;
  const band = categoryFor(assessment.finalScore);
  const flags = [
    assessment.flagHighPriority && FLAG_META.highPriority,
    assessment.flagAnxiety && FLAG_META.anxietySupport,
    assessment.flagComm && FLAG_META.communicationSupport,
    assessment.flagInterview && FLAG_META.interviewBasics,
  ].filter(Boolean) as (typeof FLAG_META)[keyof typeof FLAG_META][];

  const radarData = DOMAIN_ORDER.map((d) => ({
    domain: DOMAIN_META[d.key].short,
    score: assessment[d.field],
  }));

  const delta = previous ? +(assessment.finalScore - previous.finalScore).toFixed(1) : null;

  return (
    <article className="card print-page max-w-[820px] mx-auto overflow-hidden">
      {/* Masthead */}
      <header className="px-5 sm:px-8 pt-6 sm:pt-8 pb-6 border-b-2 border-ink">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="kicker">Placement Readiness Assessment</p>
            <h1 className="font-display text-[32px] leading-tight mt-1">
              Individual Student Report
            </h1>
          </div>
          <div className="text-right shrink-0">
            <div className="w-10 h-10 rounded-md bg-ink text-card grid place-items-center font-display text-xl ml-auto">
              P
            </div>
            <p className="text-[11px] text-ink-faint mt-2 font-mono">
              {assessment.phase === "PRE" ? "Baseline" : "Post-Training"} ·{" "}
              {assessment.submittedAt.toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" })}
            </p>
          </div>
        </div>

        <dl className="grid grid-cols-2 md:grid-cols-4 gap-x-6 gap-y-3 mt-6 text-[13px]">
          <div>
            <dt className="kicker !text-[10px]">Student</dt>
            <dd className="font-semibold mt-0.5">{student.fullName}</dd>
          </div>
          <div>
            <dt className="kicker !text-[10px]">Reg. No</dt>
            <dd className="font-mono mt-0.5">{student.regNo ?? "—"}</dd>
          </div>
          <div>
            <dt className="kicker !text-[10px]">Department</dt>
            <dd className="mt-0.5">{student.departmentName}</dd>
          </div>
          <div>
            <dt className="kicker !text-[10px]">Batch</dt>
            <dd className="mt-0.5">{student.batchName}</dd>
          </div>
          <div className="col-span-2">
            <dt className="kicker !text-[10px]">College</dt>
            <dd className="mt-0.5">{student.collegeName}</dd>
          </div>
          <div className="col-span-2">
            <dt className="kicker !text-[10px]">Career Goal</dt>
            <dd className="mt-0.5">{student.careerGoal ?? "—"}{student.targetRole ? ` · ${student.targetRole}` : ""}</dd>
          </div>
        </dl>
      </header>

      {/* Final score */}
      <section className="px-5 sm:px-8 py-7 grid md:grid-cols-[220px_1fr] gap-6 items-center border-b border-line">
        <div className="text-center">
          <div
            className="w-[168px] h-[168px] rounded-full grid place-items-center mx-auto border-[6px]"
            style={{
              borderColor:
                assessment.finalScore >= 85 ? "#2f7d5c" :
                assessment.finalScore >= 70 ? "#1d6a6a" :
                assessment.finalScore >= 50 ? "#b7791f" : "#b3372b",
            }}
          >
            <div>
              <p className="font-display text-[46px] leading-none tabular-nums">
                {assessment.finalScore.toFixed(1)}
              </p>
              <p className="text-[11px] tracking-[0.12em] uppercase text-ink-faint mt-1">out of 100</p>
            </div>
          </div>
        </div>
        <div>
          <p className="kicker">Overall Placement Readiness Score</p>
          <div className="mt-2">
            <CategoryBadge category={assessment.category} />
          </div>
          <p className="text-[14px] leading-relaxed text-ink-soft mt-3">{band.summary}</p>
          {previous && delta !== null && (
            <p className="text-[13px] mt-3 font-medium">
              Change since baseline ({previous.submittedAt.toLocaleDateString("en-IN", { day: "numeric", month: "short" })}):{" "}
              <span className={`font-mono font-bold ${delta >= 0 ? "text-green" : "text-red"}`}>
                {delta >= 0 ? "▲ +" : "▼ "}{delta} pts
              </span>
              {previous.finalScore > 0 && (
                <span className="text-ink-faint">
                  {" "}({delta >= 0 ? "+" : ""}{((delta / previous.finalScore) * 100).toFixed(1)}%)
                </span>
              )}
            </p>
          )}
        </div>
      </section>

      {/* Domain profile */}
      <section className="px-5 sm:px-8 py-7 border-b border-line">
        <p className="kicker mb-4">Domain Profile</p>
        <div className="grid md:grid-cols-[1fr_300px] gap-6 items-start">
          <div className="space-y-4">
            {DOMAIN_ORDER.map((d) => {
              const meta = DOMAIN_META[d.key];
              const score = assessment[d.field];
              return (
                <div key={d.key}>
                  <div className="flex items-baseline justify-between mb-1">
                    <p className="font-semibold text-[13.5px]">{meta.label}</p>
                    <p className="font-mono text-[13px] font-bold" style={{ color: meta.color }}>
                      {score.toFixed(1)} <span className="text-ink-faint font-normal">· {bandLabel(score)}</span>
                    </p>
                  </div>
                  <div className="h-2 rounded-full bg-paper-deep overflow-hidden">
                    <div
                      className="h-full rounded-full"
                      style={{ width: `${score}%`, background: meta.color }}
                    />
                  </div>
                  <p className="text-[11px] text-ink-faint mt-1">
                    Weight in final score: {Math.round(DOMAIN_WEIGHTS[d.key] * 100)}%
                  </p>
                </div>
              );
            })}
          </div>
          <div className="-mt-4">
            <DomainRadar data={radarData} />
          </div>
        </div>
      </section>

      {/* Narratives */}
      <section className="px-5 sm:px-8 py-7 border-b border-line">
        <p className="kicker mb-4">Interpretation & Recommendations</p>
        <div className="space-y-4">
          {DOMAIN_ORDER.map((d) => {
            const meta = DOMAIN_META[d.key];
            const score = assessment[d.field];
            return (
              <div key={d.key} className="flex gap-3">
                <div className="w-1 rounded-full shrink-0" style={{ background: meta.color }} />
                <div>
                  <p className="font-semibold text-[13px]">{meta.label}</p>
                  <p className="text-[13px] text-ink-soft leading-relaxed mt-0.5">
                    {domainNarrative(d.key, score)}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Integrity (admin view) */}
      {data.showIntegrity && (
        <section className="px-5 sm:px-8 py-6 border-b border-line bg-paper/60">
          <p className="kicker mb-3">Test Integrity</p>
          <div className="flex flex-wrap gap-x-8 gap-y-2 text-[13px]">
            <span>
              Duration:{" "}
              <b className="font-mono">
                {Math.floor(assessment.durationSec / 60)}m {assessment.durationSec % 60}s
              </b>
            </span>
            <span>
              Full-screen exits:{" "}
              <b className={`font-mono ${assessment.fullscreenExits > 0 ? "text-amber" : "text-green"}`}>
                {assessment.fullscreenExits}
              </b>
            </span>
            <span>
              Tab / app switches:{" "}
              <b className={`font-mono ${assessment.tabSwitches > 0 ? "text-amber" : "text-green"}`}>
                {assessment.tabSwitches}
              </b>
            </span>
            <span>
              Submission:{" "}
              {assessment.autoSubmitted ? (
                <b className="text-red">Auto-submitted after repeated violations — interpret scores with caution</b>
              ) : (
                <b className="text-green">Completed normally</b>
              )}
            </span>
          </div>
        </section>
      )}

      {/* Flags */}
      <section className="px-5 sm:px-8 py-7">
        <p className="kicker mb-3">Support Flags</p>
        {flags.length === 0 ? (
          <p className="text-[13.5px] text-green font-semibold">
            ✓ No support flags raised — all domains at or above threshold.
          </p>
        ) : (
          <ul className="space-y-2">
            {flags.map((f) => (
              <li key={f.label} className="flex items-start gap-2.5 text-[13px] bg-[#f9e9e7] border border-[#dda49d] rounded-md px-3.5 py-2.5">
                <span className="text-red font-bold shrink-0">⚑ {f.label}</span>
                <span className="text-ink-soft">{f.action}</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <footer className="px-5 sm:px-8 py-4 bg-paper-deep/50 border-t border-line">
        <p className="text-[11px] text-ink-faint leading-relaxed">
          This report is confidential and intended solely for the named student and
          authorised placement training staff. Scores reflect self-reported responses
          on a 30-item questionnaire and should be read alongside trainer observation.
          Generated automatically by the Placement Readiness Assessment Platform.
        </p>
      </footer>
    </article>
  );
}
