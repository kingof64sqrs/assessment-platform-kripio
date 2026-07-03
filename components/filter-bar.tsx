"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";

export interface CollegeOption {
  id: string;
  name: string;
  code: string;
  departments: { id: string; name: string }[];
  batches: { id: string; name: string; year: number }[];
}

const CATEGORIES = ["Placement Ready", "Almost Ready", "Developing", "Needs Intensive Support"];

/**
 * Cascading cohort filter: college → department / batch (+ optional category,
 * phase and text search). Every change navigates immediately; child filters
 * reset when the college changes.
 */
export function FilterBar({
  colleges,
  basePath,
  showCategory = false,
  showSearch = false,
  showPhase = false,
}: {
  colleges: CollegeOption[];
  basePath: string;
  showCategory?: boolean;
  showSearch?: boolean;
  showPhase?: boolean;
}) {
  const router = useRouter();
  const sp = useSearchParams();
  const college = sp.get("college") ?? "";
  const department = sp.get("department") ?? "";
  const batch = sp.get("batch") ?? "";
  const category = sp.get("category") ?? "";
  const phase = sp.get("phase") ?? "";
  const [q, setQ] = useState(sp.get("q") ?? "");

  const selected = colleges.find((c) => c.id === college);
  const deptOptions = selected ? selected.departments : colleges.flatMap((c) => c.departments.map((d) => ({ ...d, name: `${c.code} · ${d.name}` })));
  const batchOptions = selected ? selected.batches : colleges.flatMap((c) => c.batches.map((b) => ({ ...b, name: `${c.code} · ${b.name}` })));

  function apply(next: Record<string, string>) {
    const params = new URLSearchParams();
    const merged = { college, department, batch, category, phase, q, ...next };
    for (const [k, v] of Object.entries(merged)) if (v) params.set(k, v);
    router.push(`${basePath}?${params.toString()}`);
  }

  return (
    <div className="card p-3 sm:p-4 mb-5 no-print">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:flex lg:flex-wrap gap-2.5">
        <select
          className="select lg:w-auto lg:min-w-[190px]"
          value={college}
          onChange={(e) => apply({ college: e.target.value, department: "", batch: "" })}
        >
          <option value="">All colleges</option>
          {colleges.map((c) => (
            <option key={c.id} value={c.id}>{c.name}</option>
          ))}
        </select>

        <select
          className="select lg:w-auto lg:min-w-[170px]"
          value={department}
          onChange={(e) => apply({ department: e.target.value })}
        >
          <option value="">All departments</option>
          {deptOptions.map((d) => (
            <option key={d.id} value={d.id}>{d.name}</option>
          ))}
        </select>

        <select
          className="select lg:w-auto lg:min-w-[170px]"
          value={batch}
          onChange={(e) => apply({ batch: e.target.value })}
        >
          <option value="">All batches</option>
          {batchOptions.map((b) => (
            <option key={b.id} value={b.id}>{b.name} ({b.year})</option>
          ))}
        </select>

        {showPhase && (
          <select className="select lg:w-auto" value={phase} onChange={(e) => apply({ phase: e.target.value })}>
            <option value="">Latest attempt</option>
            <option value="PRE">Pre (baseline)</option>
            <option value="POST">Post (repeat)</option>
          </select>
        )}

        {showCategory && (
          <select className="select lg:w-auto" value={category} onChange={(e) => apply({ category: e.target.value })}>
            <option value="">All categories</option>
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        )}

        {showSearch && (
          <form
            className="flex gap-2 flex-1 min-w-[200px]"
            onSubmit={(e) => {
              e.preventDefault();
              apply({ q });
            }}
          >
            <input
              className="input"
              placeholder="Search name / email / reg no"
              value={q}
              onChange={(e) => setQ(e.target.value)}
            />
            <button className="btn btn-primary btn-sm px-4">Go</button>
          </form>
        )}

        {(college || department || batch || category || phase || sp.get("q")) && (
          <button
            className="btn btn-ghost btn-sm self-center"
            onClick={() => {
              setQ("");
              router.push(basePath);
            }}
          >
            ✕ Clear
          </button>
        )}
      </div>
    </div>
  );
}
