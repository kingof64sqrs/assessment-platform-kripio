"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

export function CreateTestForm() {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [durationMin, setDurationMin] = useState<number | "">("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setError(null);
    const res = await fetch("/api/admin/tests", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title, description: description || undefined, durationMin: durationMin || undefined }),
    });
    if (res.ok) {
      const test = await res.json();
      router.push(`/admin/tests/${test.id}`);
      router.refresh();
    } else {
      setError("Could not create test.");
      setBusy(false);
    }
  }

  return (
    <div className="card p-4 sm:p-5">
      <p className="kicker mb-3">Create a New Test</p>
      <form className="grid grid-cols-1 md:grid-cols-[1fr_1fr_130px_auto] gap-3" onSubmit={submit}>
        <div>
          <label className="label">Title *</label>
          <input className="input" required placeholder="e.g. Aptitude Screening — Round 1" value={title} onChange={(e) => setTitle(e.target.value)} />
        </div>
        <div>
          <label className="label">Description (optional)</label>
          <input className="input" placeholder="Shown to students before they start" value={description} onChange={(e) => setDescription(e.target.value)} />
        </div>
        <div>
          <label className="label">Minutes</label>
          <input className="input" type="number" min={0} max={600} placeholder="—" value={durationMin} onChange={(e) => setDurationMin(e.target.value ? +e.target.value : "")} />
        </div>
        <div className="flex items-end">
          <button className="btn btn-accent w-full md:w-auto" disabled={busy}>Create →</button>
        </div>
      </form>
      {error && <p className="text-[13px] text-red mt-2">{error}</p>}
    </div>
  );
}

export function DeleteTestButton({ testId, title }: { testId: string; title: string }) {
  const router = useRouter();
  return (
    <button
      className="btn btn-ghost btn-sm text-red"
      onClick={async () => {
        if (!window.confirm(`Delete "${title}" with all its questions, links and results?`)) return;
        await fetch(`/api/admin/tests/${testId}`, { method: "DELETE" });
        router.push("/admin/tests");
        router.refresh();
      }}
    >
      Delete
    </button>
  );
}

export function TemplateButton() {
  return (
    <Link href="/api/admin/tests/template" className="btn btn-ghost btn-sm" prefetch={false}>
      ⤓ Excel Template
    </Link>
  );
}
