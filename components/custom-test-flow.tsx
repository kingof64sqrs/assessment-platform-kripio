"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { LIKERT_OPTIONS } from "@/lib/questions";

type Stage = "consent" | "profile" | "instructions" | "test" | "submitting" | "done" | "error";

interface QuestionT {
  id: string;
  order: number;
  type: "LIKERT" | "MCQ" | "TEXT";
  text: string;
  options: string[] | null;
}

interface InviteInfo {
  token: string;
  batchName: string;
  collegeName: string;
  departments: { id: string; name: string }[];
  batches: { id: string; name: string; year: number }[];
  defaultBatchId: string;
  test: {
    title: string;
    description: string | null;
    durationMin: number | null;
    questions: QuestionT[];
  };
}

const CAREER_GOALS = [
  "Software Development", "Data Analytics", "Core Engineering", "Product Management",
  "Cloud & DevOps", "Consulting", "Government / PSU", "Higher Studies", "Entrepreneurship", "Other",
];

const MAX_VIOLATIONS = 2;

export function CustomTestFlow({ invite }: { invite: InviteInfo }) {
  const questions = invite.test.questions;
  const [stage, setStage] = useState<Stage>("consent");
  const [consent, setConsent] = useState(false);
  const [consentAt, setConsentAt] = useState<string | null>(null);

  const [profile, setProfile] = useState({
    fullName: "", email: "", phone: "", regNo: "", gender: "",
    departmentId: invite.departments[0]?.id ?? "",
    batchId: invite.defaultBatchId,
    careerGoal: CAREER_GOALS[0], targetRole: "",
  });

  const [qIndex, setQIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number | string>>({});
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [secondsLeft, setSecondsLeft] = useState<number | null>(null);
  const [result, setResult] = useState<{ reportToken: string; earned: number; possible: number; percent: number | null } | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [wasAutoSubmitted, setWasAutoSubmitted] = useState(false);

  const [violations, setViolations] = useState(0);
  const [showWarning, setShowWarning] = useState(false);
  const fsExitsRef = useRef(0);
  const tabSwitchesRef = useRef(0);
  const violationsRef = useRef(0);
  const lastViolationAtRef = useRef(0);
  const finishedRef = useRef(false);
  const stageRef = useRef(stage);
  stageRef.current = stage;
  const answersRef = useRef(answers);
  answersRef.current = answers;
  const profileRef = useRef(profile);
  profileRef.current = profile;

  const enterFullscreen = useCallback(async () => {
    try {
      await document.documentElement.requestFullscreen({ navigationUI: "hide" });
    } catch { /* refused — violations still tracked */ }
  }, []);

  const submit = useCallback(
    async (auto: boolean) => {
      if (finishedRef.current) return;
      finishedRef.current = true;
      setWasAutoSubmitted(auto);
      setStage("submitting");
      try {
        const res = await fetch("/api/public/submit-test", {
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

  /* two-strike proctoring */
  const registerViolation = useCallback(
    (kind: "fullscreen" | "tab") => {
      if (stageRef.current !== "test" || finishedRef.current) return;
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

  /* countdown timer */
  useEffect(() => {
    if (stage !== "test" || !invite.test.durationMin || !startedAt) return;
    const total = invite.test.durationMin * 60;
    const tick = () => {
      const left = total - Math.floor((Date.now() - startedAt) / 1000);
      setSecondsLeft(Math.max(0, left));
      if (left <= 0) submit(false);
    };
    tick();
    const t = setInterval(tick, 1000);
    return () => clearInterval(t);
  }, [stage, invite.test.durationMin, startedAt, submit]);

  /* anti-copy */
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

  function setAnswer(qid: string, value: number | string, autoAdvance: boolean) {
    setAnswers((prev) => ({ ...prev, [qid]: value }));
    if (autoAdvance) {
      setTimeout(() => setQIndex((i) => (i < questions.length - 1 ? i + 1 : i)), 240);
    }
  }

  const answeredCount = questions.filter((q) => {
    const a = answers[q.id];
    return a !== undefined && a !== "";
  }).length;
  const allAnswered = answeredCount === questions.length;
  const q = questions[qIndex];

  const fmtTime = (s: number) =>
    `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

  return (
    <main className="flex-1 flex flex-col bg-paper min-h-screen">
      <div className="border-b border-line bg-card">
        <div className="max-w-3xl mx-auto px-4 sm:px-5 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-7 h-7 rounded bg-ink text-card grid place-items-center font-display text-sm shrink-0">P</div>
            <p className="text-[13px] font-semibold truncate">{invite.test.title}</p>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            {stage === "test" && secondsLeft !== null && (
              <span className={`font-mono text-[13px] font-bold ${secondsLeft < 60 ? "text-red" : "text-ink-soft"}`}>
                ⏱ {fmtTime(secondsLeft)}
              </span>
            )}
            <p className="text-[11.5px] text-ink-faint hidden md:block">
              {invite.collegeName} · {invite.batchName}
            </p>
          </div>
        </div>
      </div>

      {stage === "test" && showWarning && (
        <div className="fixed inset-0 z-50 grid place-items-center px-4" style={{ background: "rgba(27,42,56,0.95)" }}>
          <div className="card max-w-md w-full p-6 sm:p-8 text-center">
            <p className="font-display text-[40px] text-red">⚠</p>
            <h2 className="font-display text-[22px] mt-1">Warning {violations} of {MAX_VIOLATIONS - 1} — final warning</h2>
            <p className="text-[13.5px] text-ink-soft mt-3 leading-relaxed">
              You left the test window or exited full-screen. This test must be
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
        {stage === "consent" && (
          <div className="card max-w-xl w-full p-5 sm:p-8 anim-rise">
            <p className="kicker">Step 1 of 3</p>
            <h1 className="font-display text-[24px] sm:text-[28px] mt-1 mb-1">{invite.test.title}</h1>
            {invite.test.description && (
              <p className="text-[13.5px] text-ink-soft mb-4">{invite.test.description}</p>
            )}
            <div className="text-[13.5px] text-ink-soft leading-relaxed space-y-3 bg-paper border border-line rounded-lg p-4 max-h-[42vh] overflow-y-auto">
              <p>
                This test has <b>{questions.length} questions</b>
                {invite.test.durationMin ? <> and a time limit of <b>{invite.test.durationMin} minutes</b></> : null}.
              </p>
              <p>By continuing, you agree that:</p>
              <ul className="list-disc pl-5 space-y-1.5">
                <li>Your responses will be recorded and shared with your placement training team.</li>
                <li>The test runs in full-screen; switching tabs/apps or exiting full-screen triggers one warning, and a second violation submits the test automatically.</li>
                <li>You will receive a personal result link after submission; other students cannot see it.</li>
              </ul>
            </div>
            <label className="flex items-start gap-3 mt-5 cursor-pointer select-none">
              <input type="checkbox" className="mt-1 w-4 h-4 accent-[#c34f2a] shrink-0" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
              <span className="text-[13.5px] leading-relaxed">
                I have read and understood the above, and I <b>consent</b> to taking this test under these conditions.
              </span>
            </label>
            <button
              className="btn btn-primary w-full mt-5"
              disabled={!consent}
              onClick={() => { setConsentAt(new Date().toISOString()); setStage("profile"); }}
            >
              {consent ? "Continue →" : "Tick the consent box to continue"}
            </button>
          </div>
        )}

        {stage === "profile" && (
          <div className="card max-w-xl w-full p-5 sm:p-8 anim-rise">
            <p className="kicker">Step 2 of 3</p>
            <h1 className="font-display text-[24px] sm:text-[28px] mt-1 mb-5">Your details</h1>
            <form
              className="grid grid-cols-1 sm:grid-cols-2 gap-4"
              onSubmit={(e) => { e.preventDefault(); setStage("instructions"); }}
            >
              <div className="sm:col-span-2">
                <label className="label">Full name *</label>
                <input className="input" required value={profile.fullName} onChange={(e) => setProfile({ ...profile, fullName: e.target.value })} />
              </div>
              <div>
                <label className="label">Email *</label>
                <input className="input" type="email" required value={profile.email} onChange={(e) => setProfile({ ...profile, email: e.target.value })} />
              </div>
              <div>
                <label className="label">Phone (WhatsApp) *</label>
                <input className="input" type="tel" required pattern="[0-9+\- ]{8,15}" value={profile.phone} onChange={(e) => setProfile({ ...profile, phone: e.target.value })} />
              </div>
              <div>
                <label className="label">Registration no.</label>
                <input className="input" value={profile.regNo} onChange={(e) => setProfile({ ...profile, regNo: e.target.value })} />
              </div>
              <div>
                <label className="label">Gender</label>
                <select className="select" value={profile.gender} onChange={(e) => setProfile({ ...profile, gender: e.target.value })}>
                  <option value="">Prefer not to say</option>
                  <option>Female</option>
                  <option>Male</option>
                  <option>Other</option>
                </select>
              </div>
              <div>
                <label className="label">Department *</label>
                <select className="select" required value={profile.departmentId} onChange={(e) => setProfile({ ...profile, departmentId: e.target.value })}>
                  {invite.departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
                </select>
              </div>
              <div>
                <label className="label">Your batch *</label>
                <select className="select" required value={profile.batchId} onChange={(e) => setProfile({ ...profile, batchId: e.target.value })}>
                  {invite.batches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
                </select>
              </div>
              <div>
                <label className="label">Career goal *</label>
                <select className="select" required value={profile.careerGoal} onChange={(e) => setProfile({ ...profile, careerGoal: e.target.value })}>
                  {CAREER_GOALS.map((g) => <option key={g}>{g}</option>)}
                </select>
              </div>
              <div className="sm:col-span-2 flex gap-3 mt-1">
                <button type="button" className="btn btn-ghost" onClick={() => setStage("consent")}>← Back</button>
                <button className="btn btn-primary flex-1">Continue →</button>
              </div>
            </form>
          </div>
        )}

        {stage === "instructions" && (
          <div className="card max-w-xl w-full p-5 sm:p-8 text-center anim-rise">
            <p className="kicker">Step 3 of 3</p>
            <h1 className="font-display text-[24px] sm:text-[28px] mt-1">Before you begin</h1>
            <div className="text-left text-[13.5px] text-ink-soft leading-relaxed mt-5 space-y-2.5">
              <p>▸ <b>{questions.length} questions</b> — multiple choice, written answers and self-rating items.</p>
              {invite.test.durationMin ? (
                <p>▸ <b>{invite.test.durationMin} minute</b> time limit — the test submits automatically when time runs out.</p>
              ) : null}
              <p>▸ You can move back and forth between questions before submitting.</p>
              <p>▸ The test runs in <b>full-screen</b>. Switching tabs/apps or exiting full-screen gives <b>one warning</b>; a <b>second violation submits the test automatically</b>.</p>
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

        {stage === "test" && q && (
          <div className="w-full max-w-2xl">
            <div className="flex items-center justify-between text-[12px] text-ink-faint mb-2">
              <span className="font-mono">Question {qIndex + 1} / {questions.length}</span>
              <span className="flex items-center gap-3">
                {violations > 0 && <span className="text-red font-bold">⚠ {violations} warning</span>}
                <span>{answeredCount} answered</span>
              </span>
            </div>
            <div className="h-1.5 bg-paper-deep rounded-full overflow-hidden mb-6">
              <div className="h-full bg-accent rounded-full transition-all duration-300" style={{ width: `${(answeredCount / questions.length) * 100}%` }} />
            </div>

            <div key={q.id} className="anim-question">
              <p className="font-mono text-[12px] text-accent font-bold mb-2">
                Q{String(q.order).padStart(2, "0")}
                <span className="text-ink-faint font-normal ml-2">
                  {q.type === "MCQ" ? "Choose one option" : q.type === "TEXT" ? "Type your answer" : "Rate your agreement"}
                </span>
              </p>
              <h2 className="font-display text-[20px] sm:text-[25px] leading-snug">{q.text}</h2>

              <div className="mt-5 sm:mt-6">
                {q.type === "LIKERT" && (
                  <div className="space-y-2.5">
                    {LIKERT_OPTIONS.map((opt) => {
                      const selected = answers[q.id] === opt.value;
                      return (
                        <button
                          key={opt.value}
                          className={`likert-option w-full flex items-center gap-3 text-left bg-card border border-line-strong rounded-lg px-4 sm:px-5 py-3 ${selected ? "selected" : ""}`}
                          onClick={() => setAnswer(q.id, opt.value, true)}
                        >
                          <span className={`w-7 h-7 rounded-full border grid place-items-center font-mono text-[13px] font-bold shrink-0 ${selected ? "bg-accent text-white border-accent" : "border-line-strong text-ink-faint"}`}>
                            {opt.value}
                          </span>
                          <span className={`text-[14px] ${selected ? "font-semibold" : ""}`}>{opt.label}</span>
                        </button>
                      );
                    })}
                  </div>
                )}

                {q.type === "MCQ" && q.options && (
                  <div className="space-y-2.5">
                    {q.options.map((opt, i) => {
                      const selected = answers[q.id] === i;
                      return (
                        <button
                          key={i}
                          className={`likert-option w-full flex items-center gap-3 text-left bg-card border border-line-strong rounded-lg px-4 sm:px-5 py-3 ${selected ? "selected" : ""}`}
                          onClick={() => setAnswer(q.id, i, true)}
                        >
                          <span className={`w-7 h-7 rounded-full border grid place-items-center font-mono text-[13px] font-bold shrink-0 ${selected ? "bg-accent text-white border-accent" : "border-line-strong text-ink-faint"}`}>
                            {String.fromCharCode(65 + i)}
                          </span>
                          <span className={`text-[14px] ${selected ? "font-semibold" : ""}`}>{opt}</span>
                        </button>
                      );
                    })}
                  </div>
                )}

                {q.type === "TEXT" && (
                  <textarea
                    className="textarea"
                    rows={6}
                    placeholder="Type your answer here…"
                    value={(answers[q.id] as string) ?? ""}
                    onChange={(e) => setAnswer(q.id, e.target.value, false)}
                  />
                )}
              </div>

              <div className="flex items-center justify-between mt-6 gap-3">
                <button className="btn btn-ghost btn-sm" disabled={qIndex === 0} onClick={() => setQIndex((i) => i - 1)}>
                  ← Previous
                </button>
                {qIndex === questions.length - 1 ? (
                  <button className="btn btn-accent" disabled={!allAnswered} onClick={() => submit(false)}>
                    {allAnswered ? "Submit Test ✓" : `Answer all (${answeredCount}/${questions.length})`}
                  </button>
                ) : (
                  <button className="btn btn-ghost btn-sm" onClick={() => setQIndex((i) => i + 1)}>
                    Next →
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        {stage === "submitting" && (
          <div className="text-center">
            <div className="w-12 h-12 border-[3px] border-line-strong border-t-accent rounded-full animate-spin mx-auto" />
            <p className="text-[14px] text-ink-soft mt-4">Submitting your test…</p>
          </div>
        )}

        {stage === "done" && result && (
          <div className="card max-w-lg w-full p-5 sm:p-8 text-center anim-rise">
            {wasAutoSubmitted ? (
              <>
                <p className="font-display text-[44px] text-amber">⚠</p>
                <h1 className="font-display text-[24px] sm:text-[28px] mt-1">Test auto-submitted</h1>
                <p className="text-[14px] text-ink-soft mt-3">
                  Your test was submitted automatically after repeated proctoring
                  violations. This has been recorded and is visible to your placement team.
                </p>
              </>
            ) : (
              <>
                <p className="font-display text-[44px] text-green">✓</p>
                <h1 className="font-display text-[24px] sm:text-[28px] mt-1">Test submitted</h1>
                <p className="text-[14px] text-ink-soft mt-3">
                  Thank you, {profile.fullName.split(" ")[0]}. Your responses have been recorded.
                </p>
              </>
            )}
            {result.possible > 0 && (
              <div className="bg-paper border border-line rounded-lg p-4 mt-5">
                <p className="kicker">Your Score</p>
                <p className="font-display text-[40px] tabular-nums mt-1">
                  {result.earned}<span className="text-[20px] text-ink-faint"> / {result.possible}</span>
                </p>
                {result.percent !== null && <p className="text-[13px] font-semibold text-ink-soft">{result.percent}%</p>}
              </div>
            )}
            <a href={`/my-result/${result.reportToken}`} className="btn btn-accent w-full mt-5">
              View My Result →
            </a>
          </div>
        )}

        {stage === "error" && (
          <div className="card max-w-lg w-full p-5 sm:p-8 text-center anim-rise">
            <p className="font-display text-[40px] text-red">✕</p>
            <h1 className="font-display text-[24px] mt-1">Could not submit</h1>
            <p className="text-[13.5px] text-ink-soft mt-3">{errorMsg}</p>
            <button className="btn btn-primary mt-5" onClick={() => setStage("test")}>← Back to test</button>
          </div>
        )}
      </div>
    </main>
  );
}
