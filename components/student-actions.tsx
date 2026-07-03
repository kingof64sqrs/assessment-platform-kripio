"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export function StudentActions({
  studentId,
  studentName,
  email,
  phone,
  reportToken,
}: {
  studentId: string;
  studentName: string;
  email: string;
  phone: string | null;
  reportToken: string | null;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);

  const reportUrl =
    reportToken && typeof window !== "undefined"
      ? `${window.location.origin}/my-report/${reportToken}`
      : null;

  async function del() {
    if (!window.confirm(`Delete ${studentName} and all their assessments?`)) return;
    await fetch(`/api/admin/students/${studentId}`, { method: "DELETE" });
    router.refresh();
  }

  const mailto = reportUrl
    ? `mailto:${email}?subject=${encodeURIComponent("Your Placement Readiness Report")}&body=${encodeURIComponent(
        `Dear ${studentName},\n\nYour placement readiness report is ready. View and download it here:\n${reportUrl}\n\nThis link is personal to you — please do not share it.\n\nBest regards,\nPlacement Training Team`
      )}`
    : null;

  const wa = reportUrl
    ? `https://wa.me/${phone ? phone.replace(/\D/g, "") : ""}?text=${encodeURIComponent(
        `Hi ${studentName}! Your Placement Readiness report is ready: ${reportUrl}`
      )}`
    : null;

  return (
    <div className="relative inline-block text-left">
      <button className="btn btn-ghost btn-sm" onClick={() => setOpen(!open)}>
        •••
      </button>
      {open && (
        <>
          <div className="fixed inset-0 z-10" onClick={() => setOpen(false)} />
          <div className="absolute right-0 z-20 mt-1 w-52 card p-1.5 shadow-pop">
            {reportUrl && (
              <>
                <button
                  className="w-full text-left text-[13px] px-3 py-2 rounded hover:bg-paper-deep"
                  onClick={async () => {
                    await navigator.clipboard.writeText(reportUrl);
                    setOpen(false);
                  }}
                >
                  Copy report link
                </button>
                <a href={mailto!} className="block text-[13px] px-3 py-2 rounded hover:bg-paper-deep" onClick={() => setOpen(false)}>
                  Email report to student
                </a>
                <a href={wa!} target="_blank" rel="noreferrer" className="block text-[13px] px-3 py-2 rounded hover:bg-paper-deep" onClick={() => setOpen(false)}>
                  WhatsApp report link
                </a>
                <div className="border-t border-line my-1" />
              </>
            )}
            <button
              className="w-full text-left text-[13px] px-3 py-2 rounded text-red hover:bg-[#f9e9e7]"
              onClick={del}
            >
              Delete student
            </button>
          </div>
        </>
      )}
    </div>
  );
}
