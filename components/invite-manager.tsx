"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";

interface BatchOpt { id: string; label: string }
interface TestOpt { id: string; title: string; questionCount: number }
interface InviteT {
  id: string; token: string; label: string | null; phase: "PRE" | "POST";
  active: boolean; expiresAt: string | null; createdAt: string;
  batchName: string; collegeName: string; submissions: number;
  testTitle: string | null;
}

export function CopyButton({ text, small }: { text: string; small?: boolean }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      className={`btn btn-ghost ${small ? "btn-sm" : ""}`}
      onClick={async () => {
        await navigator.clipboard.writeText(text);
        setCopied(true);
        setTimeout(() => setCopied(false), 1600);
      }}
    >
      {copied ? "✓ Copied" : "Copy Link"}
    </button>
  );
}

export function InviteManager({
  batches,
  tests,
  invites,
  initialTestId,
}: {
  batches: BatchOpt[];
  tests: TestOpt[];
  invites: InviteT[];
  initialTestId?: string;
}) {
  const router = useRouter();
  const [batchId, setBatchId] = useState(batches[0]?.id ?? "");
  const [testId, setTestId] = useState(initialTestId ?? "");
  const [phase, setPhase] = useState<"PRE" | "POST">("PRE");
  const [label, setLabel] = useState("");
  const [expiresInDays, setExpiresInDays] = useState(30);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const origin = useMemo(
    () => (typeof window !== "undefined" ? window.location.origin : ""),
    []
  );

  const linkFor = (token: string) => `${origin}/t/${token}`;

  async function createInvite(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setError(null);
    const res = await fetch("/api/admin/invites", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ batchId, phase, label: label || undefined, testId: testId || undefined, expiresInDays }),
    });
    if (!res.ok) setError("Could not create link.");
    else { setLabel(""); router.refresh(); }
    setBusy(false);
  }

  async function toggle(inv: InviteT) {
    await fetch(`/api/admin/invites/${inv.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ active: !inv.active }),
    });
    router.refresh();
  }

  async function remove(inv: InviteT) {
    if (!window.confirm("Delete this test link? Existing submissions are kept.")) return;
    await fetch(`/api/admin/invites/${inv.id}`, { method: "DELETE" });
    router.refresh();
  }

  function testName(inv: InviteT) {
    return inv.testTitle ?? `Placement Readiness Assessment (${inv.phase === "PRE" ? "baseline" : "post-training"} round)`;
  }

  function mailtoHref(inv: InviteT) {
    const subject = encodeURIComponent(`${inv.testTitle ?? "Placement Readiness Assessment"} — Your Test Link`);
    const body = encodeURIComponent(
      `Dear Student,\n\nYou are invited to complete ${testName(inv)} for ${inv.batchName}, ${inv.collegeName}.\n\nOpen your test link:\n${linkFor(inv.token)}\n\nThe test must be completed in one sitting, in full-screen mode. Your individual result will be shared with you after submission.\n\nBest regards,\nPlacement Training Team`
    );
    return `mailto:?subject=${subject}&body=${body}`;
  }

  function whatsappHref(inv: InviteT) {
    const text = encodeURIComponent(
      `*${inv.testTitle ?? "Placement Readiness Assessment"}*\n\nHi! Please complete ${testName(inv)} for ${inv.batchName} (${inv.collegeName}).\n\n👉 ${linkFor(inv.token)}\n\nFull-screen, one sitting. Your personal result is generated after submission.`
    );
    return `https://wa.me/?text=${text}`;
  }

  return (
    <div className="space-y-6">
      <div className="card p-5">
        <p className="kicker mb-3">Issue a New Test Link</p>
        {batches.length === 0 ? (
          <p className="text-[13.5px] text-ink-faint">
            Create a college and batch first under <b>Colleges &amp; Batches</b>.
          </p>
        ) : (
          <form className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_140px_1fr_110px_auto] gap-3" onSubmit={createInvite}>
            <div>
              <label className="label">Assessment</label>
              <select className="select" value={testId} onChange={(e) => setTestId(e.target.value)}>
                <option value="">Placement Readiness (built-in, 30 items)</option>
                {tests.map((t) => (
                  <option key={t.id} value={t.id}>{t.title} ({t.questionCount} Qs)</option>
                ))}
              </select>
            </div>
            <div>
              <label className="label">Batch</label>
              <select className="select" value={batchId} onChange={(e) => setBatchId(e.target.value)}>
                {batches.map((b) => (
                  <option key={b.id} value={b.id}>{b.label}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="label">Phase</label>
              <select className="select" value={phase} disabled={!!testId} onChange={(e) => setPhase(e.target.value as "PRE" | "POST")}>
                <option value="PRE">{testId ? "—" : "Pre (baseline)"}</option>
                <option value="POST">Post (repeat)</option>
              </select>
            </div>
            <div>
              <label className="label">Label (optional)</label>
              <input className="input" placeholder="e.g. July drive — CS & IS" value={label} onChange={(e) => setLabel(e.target.value)} />
            </div>
            <div>
              <label className="label">Expires (days)</label>
              <input className="input" type="number" min={0} max={365} value={expiresInDays} onChange={(e) => setExpiresInDays(+e.target.value)} />
            </div>
            <div className="flex items-end">
              <button className="btn btn-accent" disabled={busy}>Generate</button>
            </div>
          </form>
        )}
        {error && <p className="text-[13px] text-red mt-2">{error}</p>}
      </div>

      <div className="space-y-3">
        {invites.map((inv) => {
          const expired = inv.expiresAt ? new Date(inv.expiresAt) < new Date() : false;
          return (
            <div key={inv.id} className={`card p-4 ${!inv.active || expired ? "opacity-60" : ""}`}>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-2 justify-between">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    {inv.testTitle ? (
                      <span className="badge" style={{ color: "#c34f2a", background: "#fbeee8", borderColor: "#e3ab97" }}>
                        {inv.testTitle}
                      </span>
                    ) : (
                      <span
                        className="badge"
                        style={
                          inv.phase === "PRE"
                            ? { color: "#31567f", background: "#e9eef5", borderColor: "#a9bcd3" }
                            : { color: "#8a4fa3", background: "#f2eaf6", borderColor: "#c9aed8" }
                        }
                      >
                        {inv.phase === "PRE" ? "PRE · Baseline" : "POST · Repeat"}
                      </span>
                    )}
                    <span className="font-semibold text-[14px]">
                      {inv.label || `${inv.batchName} link`}
                    </span>
                    {!inv.active && <span className="badge" style={{ color: "#7d8b98", background: "#eee", borderColor: "#ccc" }}>Disabled</span>}
                    {expired && <span className="badge" style={{ color: "#b3372b", background: "#f9e9e7", borderColor: "#dda49d" }}>Expired</span>}
                  </div>
                  <p className="text-[12.5px] text-ink-faint mt-1">
                    {inv.collegeName} · {inv.batchName} · {inv.submissions} submissions
                    {inv.expiresAt ? ` · expires ${new Date(inv.expiresAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}` : ""}
                  </p>
                  <p className="font-mono text-[12px] text-ink-soft mt-1.5 truncate bg-paper border border-line rounded px-2 py-1">
                    {linkFor(inv.token)}
                  </p>
                </div>
                <div className="flex items-center gap-2 flex-wrap">
                  <CopyButton text={linkFor(inv.token)} small />
                  <a className="btn btn-ghost btn-sm" href={mailtoHref(inv)}>✉ Email</a>
                  <a className="btn btn-ghost btn-sm" href={whatsappHref(inv)} target="_blank" rel="noreferrer">🟢 WhatsApp</a>
                  <button className="btn btn-ghost btn-sm" onClick={() => toggle(inv)}>
                    {inv.active ? "Disable" : "Enable"}
                  </button>
                  <button className="btn btn-ghost btn-sm text-red" onClick={() => remove(inv)}>
                    Delete
                  </button>
                </div>
              </div>
            </div>
          );
        })}
        {invites.length === 0 && (
          <p className="text-[13.5px] text-ink-faint text-center py-8">
            No test links yet — generate one above and share it with students.
          </p>
        )}
      </div>
    </div>
  );
}
