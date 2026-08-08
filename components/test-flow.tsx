"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { QUESTIONS, LIKERT_OPTIONS } from "@/lib/questions";

type Stage = "consent" | "profile" | "instructions" | "test" | "submitting" | "done" | "error";

interface InviteInfo {
  token: string;
  phase: "PRE" | "POST";
  batchName: string;
  collegeName: string;
  departments: { id: string; name: string }[];
  batches: { id: string; name: string; year: number }[];
  defaultBatchId: string;
}

const CAREER_GOALS = [
  "Software Development",
  "Data Analytics",
  "Core Engineering",
  "Product Management",
  "Cloud & DevOps",
  "Consulting",
  "Government / PSU",
  "Higher Studies",
  "Entrepreneurship",
  "Other",
];

const MAX_VIOLATIONS = 2; // 1st → warning, 2nd → auto-submit

export function TestFlow({ invite }: { invite: InviteInfo }) {
  const [stage, setStage] = useState<Stage>("consent");
  const [consent, setConsent] = useState(false);
  const [consentAt, setConsentAt] = useState<string | null>(null);

  const [profile, setProfile] = useState({
    fullName: "",
    email: "",
    phone: "",
    regNo: "",
    gender: "",
    departmentId: invite.departments[0]?.id ?? "",
    batchId: invite.defaultBatchId,
    careerGoal: CAREER_GOALS[0],
    targetRole: "",
  });

  const [qIndex, setQIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [result, setResult] = useState<{ reportToken: string; finalScore: number; category: string } | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [wasAutoSubmitted, setWasAutoSubmitted] = useState(false);

  // ---- proctoring state ----
  const [violations, setViolations] = useState(0);
  const [showWarning, setShowWarning] = useState(false);
  const fsExitsRef = useRef(0);
  const tabSwitchesRef = useRef(0);
  const violationsRef = useRef(0);
  const lastViolationAtRef = useRef(0);
  const finishedRef = useRef(false); // true once submit starts — stop counting
  const stageRef = useRef(stage);
  stageRef.current = stage;
  const answersRef = useRef(answers);
  answersRef.current = answers;
  const profileRef = useRef(profile);
  profileRef.current = profile;

  /* ---------- fullscreen ---------- */

  const enterFullscreen = useCallback(async () => {
    try {
      await document.documentElement.requestFullscreen({ navigationUI: "hide" });
    } catch {
      /* browser refused — continue, violations still tracked via tab switches */
    }
  }, []);

  /* ---------- submit ---------- */

  const submit = useCallback(
    async (auto: boolean) => {
      if (finishedRef.current) return;
      finishedRef.current = true;
      setWasAutoSubmitted(auto);
      setStage("submitting");
      try {
        const res = await fetch("/api/public/submit", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            token: invite.token,
            profile: profileRef.current,
            consentAt: consentAt ?? new Date().toISOString(),
            startedAt: startedAt ? new Date(startedAt).toISOString() : new Date().toISOString(),
            durationSec: startedAt ? Math.round((Date.now() - startedAt) / 1000) : 0,
            fullscreenExits: fsExitsRef.current,
            tabSwitches: tabSwitchesRef.current,
            autoSubmitted: auto,
            answers: answersRef.current,
          }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error ?? "Submission failed.");
        setResult(data);
        if (document.fullscreenElement) await document.exitFullscreen().catch(() => {});
        setStage("done");
      } catch (e) {
        finishedRef.current = false;
        setErrorMsg(e instanceof Error ? e.message : "Submission failed.");
        setStage("error");
      }
    },
    [invite.token, consentAt, startedAt]
  );

  /* ---------- violation handling (two-strike rule) ---------- */

  const registerViolation = useCallback(
    (kind: "fullscreen" | "tab") => {
      if (stageRef.current !== "test" || finishedRef.current) return;
      // A single tab switch often also fires a fullscreen exit — count one
      // violation per 1.5 s window so students aren't double-struck.
      const now = Date.now();
      if (kind === "fullscreen") fsExitsRef.current += 1;
      else tabSwitchesRef.current += 1;
      if (now - lastViolationAtRef.current < 1500) return;
      lastViolationAtRef.current = now;

      violationsRef.current += 1;
      setViolations(violationsRef.current);
      if (violationsRef.current >= MAX_VIOLATIONS) {
        setShowWarning(false);
        submit(true);
      } else {
        setShowWarning(true);
      }
    },
    [submit]
  );

  useEffect(() => {
    function onFsChange() {
      if (!document.fullscreenElement) registerViolation("fullscreen");
    }
    function onVisibility() {
      if (document.hidden) registerViolation("tab");
    }
    function onBlurWindow() {
      // catches Alt-Tab to another app (visibility may stay visible)
      if (!document.hidden && stageRef.current === "test") registerViolation("tab");
    }
    document.addEventListener("fullscreenchange", onFsChange);
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("blur", onBlurWindow);
    return () => {
      document.removeEventListener("fullscreenchange", onFsChange);
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("blur", onBlurWindow);
    };
  }, [registerViolation]);

  // Discourage copying / right-click during the test
  useEffect(() => {
    if (stage !== "test") return;
    const prevent = (e: Event) => e.preventDefault();
    document.addEventListener("contextmenu", prevent);
    document.addEventListener("copy", prevent);
    return () => {
      document.removeEventListener("contextmenu", prevent);
      document.removeEventListener("copy", prevent);
    };
  }, [stage]);

  /* ---------- keyboard ---------- */

  useEffect(() => {
    if (stage !== "test") return;
    function onKey(e: KeyboardEvent) {
      if (showWarning) return;
      if (e.key >= "1" && e.key <= "5") selectAnswer(parseInt(e.key, 10));
      if (e.key === "ArrowLeft" && qIndex > 0) setQIndex((i) => i - 1);
      if (e.key === "ArrowRight" && answers[String(QUESTIONS[qIndex].id)]) advance();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stage, qIndex, answers, showWarning]);

  function selectAnswer(value: number) {
    const q = QUESTIONS[qIndex];
    setAnswers((prev) => ({ ...prev, [String(q.id)]: value }));
    setTimeout(() => {
      setQIndex((i) => (i < QUESTIONS.length - 1 ? i + 1 : i));
    }, 240);
  }

  function advance() {
    if (qIndex < QUESTIONS.length - 1) setQIndex((i) => i + 1);
  }

  const answeredCount = Object.keys(answers).length;
  const allAnswered = answeredCount === QUESTIONS.length;

  /* ================================================================ */

  return (
    <main className="flex-1 flex flex-col bg-paper min-h-screen">
      {/* top bar */}
      <div className="border-b border-line bg-card">
        <div className="max-w-3xl mx-auto px-4 sm:px-5 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-7 h-7 rounded bg-ink text-card grid place-items-center font-display text-sm shrink-0">P</div>
            <p className="text-[13px] font-semibold truncate">Placement Readiness Assessment</p>
          </div>
          <p className="text-[11.5px] text-ink-faint hidden md:block text-right">
            {invite.collegeName} · {invite.batchName} ·{" "}
            <span className="font-mono font-bold">{invite.phase === "PRE" ? "BASELINE" : "POST-TRAINING"}</span>
          </p>
          <p className="text-[11px] text-ink-faint md:hidden font-mono font-bold shrink-0">
            {invite.phase === "PRE" ? "BASELINE" : "POST"}
          </p>
        </div>
      </div>

      {/* proctoring warning overlay */}
      {stage === "test" && showWarning && (
        <div className="fixed inset-0 z-50 grid place-items-center px-4" style={{ background: "rgba(27,42,56,0.95)" }}>
          <div className="card max-w-md w-full p-6 sm:p-8 text-center">
            <p className="font-display text-[40px] text-red">⚠</p>
            <h2 className="font-display text-[22px] mt-1">
              Warning {violations} of {MAX_VIOLATIONS - 1} — final warning
            </h2>
            <p className="text-[13.5px] text-ink-soft mt-3 leading-relaxed">
              You left the test window or exited full-screen. This assessment must be
              completed in full-screen without switching tabs or applications.
            </p>
            <p className="text-[13.5px] font-bold text-red mt-3">
              The next violation will submit your test automatically with your answers so far.
            </p>
            <button
              className="btn btn-accent mt-5 pulse-ring w-full sm:w-auto"
              onClick={async () => {
                await enterFullscreen();
                setShowWarning(false);
              }}
            >
              Return to Full-Screen &amp; Continue
            </button>
          </div>
        </div>
      )}

      <div className="flex-1 grid place-items-center px-4 py-8 sm:py-10">
        {/* ---------------- consent ---------------- */}
        {stage === "consent" && (
          <div className="card max-w-xl w-full p-5 sm:p-8 anim-rise">
            <p className="kicker">Step 1 of 3</p>
            <h1 className="font-display text-[24px] sm:text-[28px] mt-1 mb-4">Consent &amp; data use</h1>
            <div className="text-[13.5px] text-ink-soft leading-relaxed space-y-3 bg-paper border border-line rounded-lg p-4 max-h-[46vh] sm:max-h-[260px] overflow-y-auto">
              <p>
                You are invited to complete a <b>30-question self-assessment</b> that measures
                placement readiness across four areas: communication confidence, anxiety control,
                thought organization and interview readiness. It takes about 10–15 minutes.
              </p>
              <p>By continuing, you agree that:</p>
              <ul className="list-disc pl-5 space-y-1.5">
                <li>Your responses and scores will be processed to generate your personal readiness report.</li>
                <li>Authorised placement trainers may view your individual report to plan support and training.</li>
                <li>Your college receives <b>batch-level aggregate reports only</b> — your individual data is not shared with the college.</li>
                <li>You will receive access to your own report; other students cannot see it.</li>
                <li>The assessment runs in full-screen. Switching tabs/apps or leaving full-screen triggers one warning; a second violation submits the test automatically.</li>
                <li>This is a self-reflection instrument, not an exam — there are no right or wrong answers.</li>
              </ul>
            </div>
            <label className="flex items-start gap-3 mt-5 cursor-pointer select-none">
              <input
                type="checkbox"
                className="mt-1 w-4 h-4 accent-[#c34f2a] shrink-0"
                checked={consent}
                onChange={(e) => setConsent(e.target.checked)}
              />
              <span className="text-[13.5px] leading-relaxed">
                I have read and understood the above, and I <b>consent</b> to the collection and
                use of my responses as described.
              </span>
            </label>
            <button
              className="btn btn-primary w-full mt-5"
              disabled={!consent}
              onClick={() => {
                setConsentAt(new Date().toISOString());
                setStage("profile");
              }}
            >
              {consent ? "Continue →" : "Tick the consent box to continue"}
            </button>
          </div>
        )}

        {/* ---------------- profile ---------------- */}
        {stage === "profile" && (
          <div className="card max-w-xl w-full p-5 sm:p-8 anim-rise">
            <p className="kicker">Step 2 of 3</p>
            <h1 className="font-display text-[24px] sm:text-[28px] mt-1 mb-5">Your details</h1>
            <form
              className="grid grid-cols-1 sm:grid-cols-2 gap-4"
              onSubmit={(e) => {
                e.preventDefault();
                setStage("instructions");
              }}
            >
              <div className="sm:col-span-2">
                <label className="label">Full name *</label>
                <input className="input" required value={profile.fullName}
                  onChange={(e) => setProfile({ ...profile, fullName: e.target.value })} />
              </div>
              <div>
                <label className="label">Email *</label>
                <input className="input" type="email" required value={profile.email}
                  onChange={(e) => setProfile({ ...profile, email: e.target.value })} />
              </div>
              <div>
                <label className="label">Phone (WhatsApp) *</label>
                <input className="input" type="tel" required pattern="[0-9+\- ]{8,15}" value={profile.phone}
                  onChange={(e) => setProfile({ ...profile, phone: e.target.value })} />
              </div>
              <div>
                <label className="label">Registration no.</label>
                <input className="input" value={profile.regNo}
                  onChange={(e) => setProfile({ ...profile, regNo: e.target.value })} />
              </div>
              <div>
                <label className="label">Gender</label>
                <select className="select" value={profile.gender}
                  onChange={(e) => setProfile({ ...profile, gender: e.target.value })}>
                  <option value="">Prefer not to say</option>
                  <option>Female</option>
                  <option>Male</option>
                  <option>Other</option>
                </select>
              </div>
              <div>
                <label className="label">Department *</label>
                <select className="select" required value={profile.departmentId}
                  onChange={(e) => setProfile({ ...profile, departmentId: e.target.value })}>
                  {invite.departments.map((d) => (
                    <option key={d.id} value={d.id}>{d.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="label">Your batch *</label>
                <select className="select" required value={profile.batchId}
                  onChange={(e) => setProfile({ ...profile, batchId: e.target.value })}>
                  {invite.batches.map((b) => (
                    <option key={b.id} value={b.id}>{b.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="label">Career goal *</label>
                <select className="select" required value={profile.careerGoal}
                  onChange={(e) => setProfile({ ...profile, careerGoal: e.target.value })}>
                  {CAREER_GOALS.map((g) => <option key={g}>{g}</option>)}
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="label">Target role (optional)</label>
                <input className="input" placeholder="e.g. Software Engineer, Business Analyst" value={profile.targetRole}
                  onChange={(e) => setProfile({ ...profile, targetRole: e.target.value })} />
              </div>
              <div className="sm:col-span-2 flex gap-3 mt-1">
                <button type="button" className="btn btn-ghost" onClick={() => setStage("consent")}>← Back</button>
                <button className="btn btn-primary flex-1">Continue →</button>
              </div>
            </form>
          </div>
        )}

        {/* ---------------- instructions ---------------- */}
        {stage === "instructions" && (
          <div className="card max-w-xl w-full p-5 sm:p-8 text-center anim-rise">
            <p className="kicker">Step 3 of 3</p>
            <h1 className="font-display text-[24px] sm:text-[28px] mt-1">Before you begin</h1>
            <div className="text-left text-[13.5px] text-ink-soft leading-relaxed mt-5 space-y-2.5">
              <p>▸ <b>30 statements</b>, answered on a 5-point scale from Strongly Disagree to Strongly Agree.</p>
              <p>▸ Answer honestly based on how you <i>usually</i> feel and behave — not how you wish you did.</p>
              <p>▸ On a keyboard you can use keys <b>1–5</b> to answer and <b>←</b> to revisit the previous statement.</p>
              <p>▸ The test runs in <b>full-screen</b>. Switching tabs/apps or exiting full-screen gives <b>one warning</b>; a <b>second violation submits the test automatically</b>.</p>
              <p>▸ Complete it in one sitting (about 10–15 minutes).</p>
            </div>
            <button
              className="btn btn-accent w-full mt-6"
              onClick={async () => {
                await enterFullscreen();
                setStartedAt(Date.now());
                setStage("test");
              }}
            >
              Enter Full-Screen &amp; Start
            </button>
          </div>
        )}

        {/* ---------------- test ---------------- */}
        {stage === "test" && (
          <div className="w-full max-w-2xl">
            <div className="flex items-center justify-between text-[12px] text-ink-faint mb-2">
              <span className="font-mono">
                Question {qIndex + 1} / {QUESTIONS.length}
              </span>
              <span className="flex items-center gap-3">
                {violations > 0 && (
                  <span className="text-red font-bold">⚠ {violations} warning</span>
                )}
                <span>{answeredCount} answered</span>
              </span>
            </div>
            <div className="h-1.5 bg-paper-deep rounded-full overflow-hidden mb-6 sm:mb-8">
              <div
                className="h-full bg-accent rounded-full transition-all duration-300"
                style={{ width: `${(answeredCount / QUESTIONS.length) * 100}%` }}
              />
            </div>

            <div key={qIndex} className="anim-question">
              <p className="font-mono text-[12px] text-accent font-bold mb-2 sm:mb-3">
                Q{QUESTIONS[qIndex].id.toString().padStart(2, "0")}
              </p>
              <h2 className="font-display text-[21px] sm:text-[26px] md:text-[30px] leading-snug min-h-[64px] sm:min-h-[86px]">
                {QUESTIONS[qIndex].text}
              </h2>

              <div className="space-y-2.5 mt-5 sm:mt-7">
                {LIKERT_OPTIONS.map((opt) => {
                  const selected = answers[String(QUESTIONS[qIndex].id)] === opt.value;
                  return (
                    <button
                      key={opt.value}
                      className={`likert-option w-full flex items-center gap-3 sm:gap-4 text-left bg-card border border-line-strong rounded-lg px-4 sm:px-5 py-3 sm:py-3.5 ${selected ? "selected" : ""}`}
                      onClick={() => selectAnswer(opt.value)}
                    >
                      <span className={`w-7 h-7 rounded-full border grid place-items-center font-mono text-[13px] font-bold shrink-0 ${selected ? "bg-accent text-white border-accent" : "border-line-strong text-ink-faint"}`}>
                        {opt.value}
                      </span>
                      <span className={`text-[14px] sm:text-[15px] ${selected ? "font-semibold" : ""}`}>{opt.label}</span>
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center justify-between mt-6 sm:mt-7 gap-3">
                <button
                  className="btn btn-ghost btn-sm"
                  disabled={qIndex === 0}
                  onClick={() => setQIndex((i) => i - 1)}
                >
                  ← Previous
                </button>
                {qIndex === QUESTIONS.length - 1 ? (
                  <button className="btn btn-accent" disabled={!allAnswered} onClick={() => submit(false)}>
                    {allAnswered ? "Submit Assessment ✓" : `Answer all (${answeredCount}/${QUESTIONS.length})`}
                  </button>
                ) : (
                  <button
                    className="btn btn-ghost btn-sm"
                    disabled={!answers[String(QUESTIONS[qIndex].id)]}
                    onClick={advance}
                  >
                    Next →
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        {/* ---------------- submitting ---------------- */}
        {stage === "submitting" && (
          <div className="text-center">
            <div className="w-12 h-12 border-[3px] border-line-strong border-t-accent rounded-full animate-spin mx-auto" />
            <p className="text-[14px] text-ink-soft mt-4">Scoring your assessment…</p>
          </div>
        )}

        {/* ---------------- done ---------------- */}
        {stage === "done" && result && (
          <div className="card max-w-lg w-full p-5 sm:p-8 text-center anim-rise">
            {wasAutoSubmitted ? (
              <>
                <p className="font-display text-[44px] text-amber">⚠</p>
                <h1 className="font-display text-[24px] sm:text-[28px] mt-1">Test auto-submitted</h1>
                <p className="text-[14px] text-ink-soft mt-3">
                  Your test was submitted automatically after repeated proctoring
                  violations (tab switching / leaving full-screen). This has been
                  recorded and is visible to your placement team.
                </p>
              </>
            ) : (
              <>
                <p className="font-display text-[44px] text-green">✓</p>
                <h1 className="font-display text-[24px] sm:text-[28px] mt-1">Assessment submitted</h1>
                <p className="text-[14px] text-ink-soft mt-3">
                  Thank you, {profile.fullName.split(" ")[0]}. Your responses have been
                  scored and your personal readiness report is ready.
                </p>
              </>
            )}
            <div className="bg-paper border border-line rounded-lg p-4 mt-5">
              <p className="kicker">Your Placement Readiness Score</p>
              <p className="font-display text-[40px] sm:text-[44px] tabular-nums mt-1">{result.finalScore.toFixed(1)}</p>
              <p className="text-[13px] font-semibold text-ink-soft">{result.category}</p>
            </div>
            <a href={`/my-report/${result.reportToken}`} className="btn btn-accent w-full mt-5">
              View My Full Report →
            </a>
            <p className="text-[11.5px] text-ink-faint mt-3">
              Bookmark the report link — it is personal to you.
            </p>
          </div>
        )}

        {/* ---------------- error ---------------- */}
        {stage === "error" && (
          <div className="card max-w-lg w-full p-5 sm:p-8 text-center anim-rise">
            <p className="font-display text-[40px] text-red">✕</p>
            <h1 className="font-display text-[24px] mt-1">Could not submit</h1>
            <p className="text-[13.5px] text-ink-soft mt-3">{errorMsg}</p>
            <button className="btn btn-primary mt-5" onClick={() => setStage("test")}>
              ← Back to test
            </button>
          </div>
        )}
      </div>
    </main>
  );
}
