"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

interface Dept { id: string; name: string; studentCount: number }
interface BatchT { id: string; name: string; year: number; studentCount: number; inviteCount: number }
interface CollegeT {
  id: string; name: string; code: string; city: string | null;
  departments: Dept[]; batches: BatchT[];
}

async function post(url: string, body: unknown) {
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const d = await res.json().catch(() => ({}));
    throw new Error(d.error ?? "Request failed");
  }
}

export function StructureManager({ colleges }: { colleges: CollegeT[] }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // new college form
  const [cName, setCName] = useState("");
  const [cCode, setCCode] = useState("");
  const [cCity, setCCity] = useState("");

  async function run(fn: () => Promise<void>) {
    setBusy(true);
    setError(null);
    try {
      await fn();
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong");
    } finally {
      setBusy(false);
    }
  }

  async function del(url: string, confirmMsg: string) {
    if (!window.confirm(confirmMsg)) return;
    await run(async () => {
      await fetch(url, { method: "DELETE" });
    });
  }

  return (
    <div className="space-y-6">
      {error && (
        <p className="text-[13px] text-red font-medium bg-[#f9e9e7] border border-[#dda49d] rounded-md px-3 py-2">
          {error}
        </p>
      )}

      <div className="card p-5">
        <p className="kicker mb-3">Add College</p>
        <form
          className="grid md:grid-cols-[1fr_180px_180px_auto] gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            run(async () => {
              await post("/api/admin/colleges", { name: cName, code: cCode, city: cCity || undefined });
              setCName(""); setCCode(""); setCCity("");
            });
          }}
        >
          <input className="input" placeholder="College name" value={cName} onChange={(e) => setCName(e.target.value)} required />
          <input className="input" placeholder="Code (e.g. SIT-BLR)" value={cCode} onChange={(e) => setCCode(e.target.value)} required />
          <input className="input" placeholder="City (optional)" value={cCity} onChange={(e) => setCCity(e.target.value)} />
          <button className="btn btn-primary" disabled={busy}>Add</button>
        </form>
      </div>

      {colleges.map((college) => (
        <CollegeCard key={college.id} college={college} busy={busy} run={run} del={del} />
      ))}
    </div>
  );
}

function CollegeCard({
  college, busy, run, del,
}: {
  college: CollegeT;
  busy: boolean;
  run: (fn: () => Promise<void>) => Promise<void>;
  del: (url: string, msg: string) => Promise<void>;
}) {
  const [dName, setDName] = useState("");
  const [bName, setBName] = useState("");
  const [bYear, setBYear] = useState(new Date().getFullYear() + 1);

  return (
    <div className="card overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 sm:px-5 py-4 bg-paper-deep/60 border-b border-line">
        <div>
          <h2 className="font-display text-[20px]">{college.name}</h2>
          <p className="text-[12px] text-ink-faint font-mono">
            {college.code}{college.city ? ` · ${college.city}` : ""}
          </p>
        </div>
        <button
          className="btn btn-ghost btn-sm text-red"
          disabled={busy}
          onClick={() => del(`/api/admin/colleges/${college.id}`, `Delete ${college.name} and ALL of its departments, batches, students and assessments? This cannot be undone.`)}
        >
          Delete College
        </button>
      </div>

      <div className="grid md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-line">
        <div className="p-5">
          <p className="kicker mb-3">Departments</p>
          <ul className="space-y-2 mb-4">
            {college.departments.map((d) => (
              <li key={d.id} className="flex items-center justify-between text-[13.5px] bg-paper rounded-md px-3 py-2 border border-line">
                <span className="font-medium">{d.name}</span>
                <span className="flex items-center gap-3">
                  <span className="text-ink-faint text-[12px]">{d.studentCount} students</span>
                  <button
                    className="text-red text-[12px] hover:underline"
                    disabled={busy}
                    onClick={() => del(`/api/admin/departments/${d.id}`, `Delete department "${d.name}" and its students?`)}
                  >
                    remove
                  </button>
                </span>
              </li>
            ))}
            {college.departments.length === 0 && (
              <li className="text-[13px] text-ink-faint italic">No departments yet.</li>
            )}
          </ul>
          <form
            className="flex gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              run(async () => {
                await post("/api/admin/departments", { name: dName, collegeId: college.id });
                setDName("");
              });
            }}
          >
            <input className="input" placeholder="New department name" value={dName} onChange={(e) => setDName(e.target.value)} required />
            <button className="btn btn-ghost btn-sm" disabled={busy}>Add</button>
          </form>
        </div>

        <div className="p-5">
          <p className="kicker mb-3">Batches</p>
          <ul className="space-y-2 mb-4">
            {college.batches.map((b) => (
              <li key={b.id} className="flex items-center justify-between text-[13.5px] bg-paper rounded-md px-3 py-2 border border-line">
                <span className="font-medium">{b.name} <span className="text-ink-faint font-normal">· {b.year}</span></span>
                <span className="flex items-center gap-3">
                  <span className="text-ink-faint text-[12px]">{b.studentCount} students · {b.inviteCount} links</span>
                  <button
                    className="text-red text-[12px] hover:underline"
                    disabled={busy}
                    onClick={() => del(`/api/admin/batches/${b.id}`, `Delete batch "${b.name}" with its students and assessments?`)}
                  >
                    remove
                  </button>
                </span>
              </li>
            ))}
            {college.batches.length === 0 && (
              <li className="text-[13px] text-ink-faint italic">No batches yet.</li>
            )}
          </ul>
          <form
            className="flex gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              run(async () => {
                await post("/api/admin/batches", { name: bName, year: bYear, collegeId: college.id });
                setBName("");
              });
            }}
          >
            <input className="input" placeholder="New batch name" value={bName} onChange={(e) => setBName(e.target.value)} required />
            <input className="input w-[92px]" type="number" value={bYear} onChange={(e) => setBYear(+e.target.value)} required />
            <button className="btn btn-ghost btn-sm" disabled={busy}>Add</button>
          </form>
        </div>
      </div>
    </div>
  );
}
