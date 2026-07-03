import { ReactNode } from "react";

export const CATEGORY_STYLES: Record<string, { fg: string; bg: string; border: string }> = {
  "Placement Ready": { fg: "#2f7d5c", bg: "#e8f2ec", border: "#9cc5b0" },
  "Almost Ready": { fg: "#1d6a6a", bg: "#e6f0f0", border: "#94bebe" },
  Developing: { fg: "#b7791f", bg: "#f8f0e0", border: "#d9bc85" },
  "Needs Intensive Support": { fg: "#b3372b", bg: "#f9e9e7", border: "#dda49d" },
};

export function CategoryBadge({ category }: { category: string }) {
  const s = CATEGORY_STYLES[category] ?? CATEGORY_STYLES["Developing"];
  return (
    <span
      className="badge"
      style={{ color: s.fg, background: s.bg, borderColor: s.border }}
    >
      {category}
    </span>
  );
}

export function FlagBadge({ label }: { label: string }) {
  return (
    <span
      className="badge"
      style={{ color: "#b3372b", background: "#f9e9e7", borderColor: "#dda49d" }}
    >
      ⚑ {label}
    </span>
  );
}

export function ScorePill({ score }: { score: number }) {
  const color = score >= 85 ? "#2f7d5c" : score >= 70 ? "#1d6a6a" : score >= 50 ? "#b7791f" : "#b3372b";
  return (
    <span
      className="inline-block font-mono font-semibold text-[13px] px-2 py-0.5 rounded"
      style={{ color, background: `${color}14`, border: `1px solid ${color}40` }}
    >
      {score.toFixed(1)}
    </span>
  );
}

export function StatCard({
  label,
  value,
  sub,
  accent,
}: {
  label: string;
  value: ReactNode;
  sub?: string;
  accent?: string;
}) {
  return (
    <div className="card p-5 relative overflow-hidden">
      <div
        className="absolute left-0 top-0 bottom-0 w-1"
        style={{ background: accent ?? "var(--color-ink)" }}
      />
      <p className="kicker">{label}</p>
      <p className="font-display text-[34px] leading-tight mt-2 tabular-nums">{value}</p>
      {sub && <p className="text-[12.5px] text-ink-faint mt-1">{sub}</p>}
    </div>
  );
}

export function SectionHeading({
  kicker,
  title,
  action,
}: {
  kicker: string;
  title: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-3 sm:gap-4 mb-5">
      <div>
        <p className="kicker">{kicker}</p>
        <h1 className="font-display text-[24px] sm:text-[30px] leading-tight mt-1">{title}</h1>
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

export function EmptyState({ title, hint }: { title: string; hint?: string }) {
  return (
    <div className="card p-10 text-center border-dashed">
      <p className="font-display text-xl text-ink-soft">{title}</p>
      {hint && <p className="text-[13px] text-ink-faint mt-2">{hint}</p>}
    </div>
  );
}
