"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import type { CollegeOption } from "./filter-bar";

/**
 * Report scope picker with dependent target list — changing the report type
 * immediately updates the available targets, and picking a target generates
 * the report (no extra button press needed).
 */
export function ReportPicker({
  colleges,
  scope: initialScope,
  id,
}: {
  colleges: CollegeOption[];
  scope: string;
  id: string;
}) {
  const router = useRouter();
  const [scope, setScope] = useState(initialScope || "batch");

  const targets =
    scope === "college"
      ? colleges.map((c) => ({ id: c.id, label: c.name }))
      : scope === "department"
        ? colleges.flatMap((c) => c.departments.map((d) => ({ id: d.id, label: `${c.code} · ${d.name}` })))
        : colleges.flatMap((c) => c.batches.map((b) => ({ id: b.id, label: `${c.code} · ${b.name} (${b.year})` })));

  return (
    <div className="card p-3 sm:p-4 mb-6 grid grid-cols-1 sm:grid-cols-[190px_1fr] gap-2.5 no-print">
      <select
        className="select"
        value={scope}
        onChange={(e) => {
          setScope(e.target.value);
          router.push(`/admin/reports?scope=${e.target.value}`);
        }}
      >
        <option value="batch">Batch report</option>
        <option value="department">Department report</option>
        <option value="college">College summary</option>
      </select>
      <select
        className="select"
        value={id}
        onChange={(e) => {
          if (e.target.value) router.push(`/admin/reports?scope=${scope}&id=${e.target.value}`);
        }}
      >
        <option value="">Select {scope === "college" ? "a college" : scope === "department" ? "a department" : "a batch"}…</option>
        {targets.map((t) => (
          <option key={t.id} value={t.id}>{t.label}</option>
        ))}
      </select>
    </div>
  );
}
