"use client";

export function PrintButton({ label = "Download PDF" }: { label?: string }) {
  return (
    <button className="btn btn-primary btn-sm no-print" onClick={() => window.print()}>
      ⤓ {label}
    </button>
  );
}
