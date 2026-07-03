import Link from "next/link";
import { DOMAIN_META } from "@/lib/questions";
import { CATEGORY_BANDS, DOMAIN_WEIGHTS } from "@/lib/scoring";

const FEATURES = [
  {
    icon: "✎",
    title: "Build any test",
    text: "MCQ with auto-scoring, written text answers and Likert self-ratings — assembled in minutes, or bulk-imported from the Excel template.",
  },
  {
    icon: "⛶",
    title: "Proctored delivery",
    text: "Full-screen only. Tab switches and full-screen exits earn one warning; a second violation auto-submits the test and flags it for review.",
  },
  {
    icon: "∑",
    title: "Rule-based scoring",
    text: "Reverse-scored items, four domain scores and a weighted readiness composite — computed server-side, never in the browser.",
  },
  {
    icon: "⚑",
    title: "Automatic risk flags",
    text: "Students falling below threshold are flagged for anxiety, communication or interview support the moment they submit.",
  },
  {
    icon: "⇄",
    title: "Pre / post impact",
    text: "Repeat assessments are matched automatically, so you can show training impact in points and percentages per student and cohort.",
  },
  {
    icon: "▤",
    title: "Reports at every level",
    text: "Individual PDF reports for students, batch and department reports for trainers, aggregate-only summaries for colleges.",
  },
];

const STEPS = [
  {
    n: "01",
    title: "Issue a test link",
    text: "Pick a batch and an assessment — the built-in readiness questionnaire or your own test — and share the secure link by email or WhatsApp.",
  },
  {
    n: "02",
    title: "Students take the test",
    text: "Consent, profile, then a distraction-free full-screen test. One sitting, proctored throughout, instant server-side scoring.",
  },
  {
    n: "03",
    title: "Act on the results",
    text: "Dashboards, risk segments and printable reports are ready the second a student submits. No spreadsheets, no waiting.",
  },
];

const CATEGORY_COLORS: Record<string, string> = {
  ready: "#2f7d5c",
  almost: "#1d6a6a",
  developing: "#b7791f",
  support: "#b3372b",
};

export default function Home() {
  const domains = (Object.keys(DOMAIN_META) as (keyof typeof DOMAIN_META)[]).map((k) => ({
    key: k,
    ...DOMAIN_META[k],
    weight: Math.round(DOMAIN_WEIGHTS[k] * 100),
  }));

  return (
    <main className="flex-1 flex flex-col">
      {/* ---------- header ---------- */}
      <header className="sticky top-0 z-40 border-b border-line bg-card/85 backdrop-blur">
        <div className="max-w-6xl mx-auto px-5 sm:px-6 py-3.5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-md bg-ink text-card grid place-items-center font-display text-lg">
              P
            </div>
            <div>
              <p className="font-semibold text-[15px] leading-tight">Placement Readiness</p>
              <p className="text-[10.5px] tracking-[0.14em] uppercase text-ink-faint">
                Assessment Platform
              </p>
            </div>
          </div>
          <nav className="hidden md:flex items-center gap-7 text-[13.5px] font-medium text-ink-soft">
            <a href="#how" className="hover:text-ink transition-colors">How it works</a>
            <a href="#features" className="hover:text-ink transition-colors">Features</a>
            <a href="#domains" className="hover:text-ink transition-colors">What we measure</a>
          </nav>
          <Link href="/login" className="btn btn-primary btn-sm">
            Admin Sign In
          </Link>
        </div>
      </header>

      {/* ---------- hero ---------- */}
      <section className="relative overflow-hidden">
        <div
          className="pointer-events-none absolute -top-32 -right-40 w-[560px] h-[560px] rounded-full opacity-[0.07]"
          style={{ background: "radial-gradient(circle, #c34f2a 0%, transparent 62%)" }}
        />
        <div className="max-w-6xl mx-auto px-5 sm:px-6 pt-14 sm:pt-20 pb-16 grid lg:grid-cols-[1.05fr_1fr] gap-12 lg:gap-10 items-center">
          <div>
            <p className="kicker anim-rise">Consent-first · Proctored · Rule-based</p>
            <h1 className="font-display text-[38px] sm:text-[54px] lg:text-[60px] leading-[1.04] mt-4 anim-rise anim-d1">
              Know exactly who is
              <br />
              <span className="text-accent italic">placement ready.</span>
            </h1>
            <p className="text-[15.5px] text-ink-soft max-w-lg mt-5 leading-relaxed anim-rise anim-d2">
              One platform to assess communication confidence, anxiety control,
              thought organization and interview readiness — with proctored
              full-screen tests, instant scoring, automatic risk flags and
              reports for every stakeholder.
            </p>
            <div className="flex flex-wrap items-center gap-3 mt-7 anim-rise anim-d3">
              <Link href="/login" className="btn btn-accent">
                Open Admin Console →
              </Link>
              <a href="#how" className="btn btn-ghost">
                See how it works
              </a>
            </div>
            <div className="flex flex-wrap gap-x-8 gap-y-3 mt-10 anim-rise anim-d4">
              {[
                ["30", "questionnaire items"],
                ["4", "readiness domains"],
                ["2-strike", "proctoring rule"],
                ["< 1 s", "to score & report"],
              ].map(([v, l]) => (
                <div key={l}>
                  <p className="font-display text-[24px] leading-none">{v}</p>
                  <p className="text-[11px] tracking-[0.1em] uppercase text-ink-faint mt-1">{l}</p>
                </div>
              ))}
            </div>
          </div>

          {/* dashboard preview built from real UI pieces */}
          <div className="relative anim-rise anim-d2 select-none mb-10 lg:mb-6" aria-hidden="true">
            <div className="card overflow-hidden shadow-pop">
              <div className="flex items-center gap-1.5 px-4 py-2.5 border-b border-line bg-paper-deep/50">
                <span className="w-2.5 h-2.5 rounded-full bg-[#e0b4a5]" />
                <span className="w-2.5 h-2.5 rounded-full bg-[#d9c58a]" />
                <span className="w-2.5 h-2.5 rounded-full bg-[#a9c3ae]" />
                <span className="ml-3 text-[10.5px] tracking-[0.12em] uppercase text-ink-faint">
                  Executive Overview
                </span>
              </div>
              <div className="p-4 sm:p-5">
                <div className="grid grid-cols-3 gap-2.5">
                  {[
                    ["Assessed", "128", "#31567f"],
                    ["Avg Score", "68.4", "#1d6a6a"],
                    ["Ready", "25%", "#2f7d5c"],
                  ].map(([l, v, c]) => (
                    <div key={l} className="relative bg-card border border-line rounded-lg px-3 py-2.5 overflow-hidden">
                      <span className="absolute left-0 top-0 bottom-0 w-[3px]" style={{ background: c as string }} />
                      <p className="text-[9px] tracking-[0.12em] uppercase text-ink-faint">{l}</p>
                      <p className="font-display text-[20px] leading-tight mt-0.5 tabular-nums">{v}</p>
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-2 gap-2.5 mt-2.5">
                  {/* donut */}
                  <div className="bg-card border border-line rounded-lg p-3">
                    <p className="text-[9px] tracking-[0.12em] uppercase text-ink-faint mb-2.5">
                      Category Distribution
                    </p>
                    <div className="flex items-center gap-3">
                      <div
                        className="w-[86px] h-[86px] rounded-full shrink-0 grid place-items-center"
                        style={{
                          background:
                            "conic-gradient(#2f7d5c 0 25%, #1d6a6a 25% 60%, #b7791f 60% 86%, #b3372b 86% 100%)",
                        }}
                      >
                        <div className="w-[52px] h-[52px] rounded-full bg-card grid place-items-center">
                          <span className="font-display text-[15px]">128</span>
                        </div>
                      </div>
                      <div className="space-y-1.5">
                        {[
                          ["Ready", "#2f7d5c"],
                          ["Almost", "#1d6a6a"],
                          ["Developing", "#b7791f"],
                          ["Support", "#b3372b"],
                        ].map(([l, c]) => (
                          <p key={l} className="flex items-center gap-1.5 text-[10.5px] text-ink-soft">
                            <span className="w-2 h-2 rounded-full" style={{ background: c as string }} />
                            {l}
                          </p>
                        ))}
                      </div>
                    </div>
                  </div>
                  {/* bars */}
                  <div className="bg-card border border-line rounded-lg p-3 flex flex-col">
                    <p className="text-[9px] tracking-[0.12em] uppercase text-ink-faint mb-2">
                      Avg Domain Scores
                    </p>
                    <div className="flex-1 flex items-end justify-around gap-2 min-h-[86px] border-b border-line pb-0">
                      {domains.map((d, i) => (
                        <div key={d.key} className="flex flex-col items-center gap-1 w-full">
                          <div
                            className="w-full max-w-[26px] rounded-t"
                            style={{ height: `${[62, 68, 72, 70][i] * 0.9}px`, background: d.color }}
                          />
                        </div>
                      ))}
                    </div>
                    <div className="flex justify-around gap-2 mt-1">
                      {["Comm", "Anxiety", "Thought", "Intrvw"].map((l) => (
                        <span key={l} className="text-[8.5px] text-ink-faint w-full text-center">{l}</span>
                      ))}
                    </div>
                  </div>
                </div>

                {/* flagged row */}
                <div className="flex items-center justify-between bg-card border border-line rounded-lg px-3 py-2.5 mt-2.5">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="w-6 h-6 rounded-full bg-paper-deep grid place-items-center font-display text-[11px] shrink-0">A</span>
                    <div className="min-w-0">
                      <p className="text-[11.5px] font-semibold truncate">Ananya R. · Computer Science</p>
                      <p className="text-[9.5px] text-ink-faint">Final score 42.5 · Baseline</p>
                    </div>
                  </div>
                  <span
                    className="badge !text-[9px]"
                    style={{ color: "#b3372b", background: "#f9e9e7", borderColor: "#dda49d" }}
                  >
                    ⚑ High Priority
                  </span>
                </div>
              </div>
            </div>

            {/* floating score dial */}
            <div className="absolute -left-2 sm:-left-8 -bottom-12 card shadow-pop px-4 py-3.5 flex items-center gap-3 anim-rise anim-d4">
              <div
                className="w-[54px] h-[54px] rounded-full grid place-items-center border-[4px]"
                style={{ borderColor: "#1d6a6a" }}
              >
                <span className="font-display text-[15px] tabular-nums">71.6</span>
              </div>
              <div>
                <p className="text-[9.5px] tracking-[0.12em] uppercase text-ink-faint">Readiness Score</p>
                <p className="text-[12.5px] font-bold" style={{ color: "#1d6a6a" }}>Almost Ready</p>
              </div>
            </div>

            {/* floating proctor chip */}
            <div className="absolute -right-2 sm:-right-5 -top-5 card shadow-pop px-3.5 py-2.5 anim-rise anim-d3">
              <p className="text-[10.5px] font-bold text-red">⚠ Tab switch detected</p>
              <p className="text-[9.5px] text-ink-faint mt-0.5">Warning 1 of 1 · next exit auto-submits</p>
            </div>
          </div>
        </div>
      </section>

      {/* ---------- how it works ---------- */}
      <section id="how" className="border-t border-line bg-card/60 scroll-mt-16">
        <div className="max-w-6xl mx-auto px-5 sm:px-6 py-16 sm:py-20">
          <p className="kicker">From link to insight</p>
          <h2 className="font-display text-[30px] sm:text-[38px] leading-tight mt-2 mb-10">
            Three steps. No spreadsheets.
          </h2>
          <div className="grid md:grid-cols-3 gap-4">
            {STEPS.map((s, i) => (
              <div key={s.n} className="card p-6 relative overflow-hidden">
                <span className="absolute -top-4 -right-2 font-display text-[88px] leading-none text-ink opacity-[0.05]">
                  {s.n}
                </span>
                <p className="font-mono text-[12px] font-bold text-accent">{s.n}</p>
                <h3 className="font-display text-[21px] mt-2">{s.title}</h3>
                <p className="text-[13.5px] text-ink-soft leading-relaxed mt-2">{s.text}</p>
                {i < 2 && (
                  <span className="hidden md:block absolute right-3 top-1/2 -translate-y-1/2 text-ink-faint text-lg">→</span>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ---------- features ---------- */}
      <section id="features" className="border-t border-line scroll-mt-16">
        <div className="max-w-6xl mx-auto px-5 sm:px-6 py-16 sm:py-20">
          <p className="kicker">Everything a training team needs</p>
          <h2 className="font-display text-[30px] sm:text-[38px] leading-tight mt-2 mb-10">
            Built for placement season, end to end.
          </h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {FEATURES.map((f) => (
              <div key={f.title} className="card p-6 hover:shadow-pop hover:-translate-y-0.5 transition-all">
                <div className="w-10 h-10 rounded-md bg-ink text-card grid place-items-center text-[17px]">
                  {f.icon}
                </div>
                <h3 className="font-display text-[19px] mt-4">{f.title}</h3>
                <p className="text-[13.5px] text-ink-soft leading-relaxed mt-1.5">{f.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ---------- domains + bands ---------- */}
      <section id="domains" className="border-t border-line bg-card/60 scroll-mt-16">
        <div className="max-w-6xl mx-auto px-5 sm:px-6 py-16 sm:py-20 grid lg:grid-cols-2 gap-12">
          <div>
            <p className="kicker">What we measure</p>
            <h2 className="font-display text-[30px] sm:text-[36px] leading-tight mt-2 mb-8">
              Four domains, one weighted score.
            </h2>
            <div className="space-y-5">
              {domains.map((d, i) => (
                <div key={d.key}>
                  <div className="flex items-baseline justify-between mb-1.5">
                    <p className="font-semibold text-[14.5px]">
                      <span className="font-mono text-[11px] text-ink-faint mr-2">0{i + 1}</span>
                      {d.label}
                    </p>
                    <p className="font-mono text-[12.5px] font-bold" style={{ color: d.color }}>
                      {d.weight}% weight
                    </p>
                  </div>
                  <div className="h-2 rounded-full bg-paper-deep overflow-hidden">
                    <div className="h-full rounded-full" style={{ width: `${d.weight * 3.2}%`, background: d.color }} />
                  </div>
                  <p className="text-[12.5px] text-ink-faint mt-1.5">{d.description}</p>
                </div>
              ))}
            </div>
          </div>
          <div>
            <p className="kicker">How students are categorised</p>
            <h2 className="font-display text-[30px] sm:text-[36px] leading-tight mt-2 mb-8">
              Clear bands, clear next steps.
            </h2>
            <div className="space-y-3">
              {CATEGORY_BANDS.map((b, i) => {
                const color = CATEGORY_COLORS[b.tone];
                const prev = i === 0 ? 100 : CATEGORY_BANDS[i - 1].min;
                return (
                  <div key={b.name} className="card p-4 flex items-start gap-4" style={{ borderLeft: `4px solid ${color}` }}>
                    <span className="font-mono text-[12px] font-bold shrink-0 pt-0.5 w-[64px]" style={{ color }}>
                      {b.min === 0 ? `< ${prev}` : `${b.min}–${i === 0 ? 100 : prev - 1}`}
                    </span>
                    <div>
                      <p className="font-semibold text-[14.5px]" style={{ color }}>{b.name}</p>
                      <p className="text-[12.5px] text-ink-soft leading-relaxed mt-0.5">{b.summary}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* ---------- CTA ---------- */}
      <section className="border-t border-line">
        <div className="max-w-6xl mx-auto px-5 sm:px-6 py-16 sm:py-20 text-center">
          <p className="kicker">Ready when you are</p>
          <h2 className="font-display text-[32px] sm:text-[42px] leading-tight mt-3">
            Your next batch, assessed by <span className="text-accent italic">tomorrow morning.</span>
          </h2>
          <p className="text-[14.5px] text-ink-soft max-w-xl mx-auto mt-4">
            Create a batch, issue a link, and watch the dashboard fill in — scoring,
            flagging and reporting are handled the moment each student submits.
          </p>
          <Link href="/login" className="btn btn-accent mt-7 inline-flex">
            Open Admin Console →
          </Link>
        </div>
      </section>

      <footer className="border-t border-line bg-card/60">
        <div className="max-w-6xl mx-auto px-5 sm:px-6 py-6 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded bg-ink text-card grid place-items-center font-display text-sm">P</div>
            <p className="text-[12.5px] text-ink-soft font-medium">Placement Readiness Assessment Platform</p>
          </div>
          <p className="text-[12px] text-ink-faint text-center">
            Students access assessments only through invitation links issued by an administrator.
          </p>
        </div>
      </footer>
    </main>
  );
}
