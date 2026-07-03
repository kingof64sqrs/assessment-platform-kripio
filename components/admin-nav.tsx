"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";

const NAV = [
  { href: "/admin", label: "Overview", icon: "◫" },
  { href: "/admin/structure", label: "Colleges & Batches", icon: "🏛" },
  { href: "/admin/tests", label: "Test Builder", icon: "✎" },
  { href: "/admin/invites", label: "Test Links", icon: "⛓" },
  { href: "/admin/students", label: "Students", icon: "☰" },
  { href: "/admin/risk", label: "Risk & Support", icon: "⚑" },
  { href: "/admin/prepost", label: "Pre / Post", icon: "⇄" },
  { href: "/admin/reports", label: "Reports", icon: "▤" },
];

function NavLinks({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  return (
    <>
      {NAV.map((item) => {
        const active =
          item.href === "/admin" ? pathname === "/admin" : pathname.startsWith(item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            className={`flex items-center gap-3 px-3 py-2.5 rounded-md text-[13.5px] font-medium transition-colors ${
              active ? "bg-ink text-card" : "text-ink-soft hover:bg-paper-deep hover:text-ink"
            }`}
          >
            <span className="w-4 text-center opacity-80">{item.icon}</span>
            {item.label}
          </Link>
        );
      })}
    </>
  );
}

export function AdminNav({ adminName }: { adminName: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  // close the drawer whenever the route changes
  useEffect(() => setOpen(false), [pathname]);

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  const brand = (
    <div className="flex items-center gap-2.5">
      <div className="w-8 h-8 rounded-md bg-ink text-card grid place-items-center font-display">P</div>
      <div>
        <p className="font-semibold text-[13.5px] leading-tight">Placement Readiness</p>
        <p className="text-[10px] tracking-[0.14em] uppercase text-ink-faint">Admin Console</p>
      </div>
    </div>
  );

  return (
    <>
      {/* ---- mobile top bar ---- */}
      <header className="lg:hidden sticky top-0 z-40 bg-card border-b border-line px-4 py-3 flex items-center justify-between no-print">
        {brand}
        <button
          className="btn btn-ghost btn-sm"
          aria-label="Toggle menu"
          onClick={() => setOpen(!open)}
        >
          {open ? "✕ Close" : "☰ Menu"}
        </button>
      </header>

      {/* ---- mobile drawer ---- */}
      {open && (
        <div className="lg:hidden fixed inset-0 z-50 no-print">
          <div className="absolute inset-0 bg-ink/50" onClick={() => setOpen(false)} />
          <div className="absolute left-0 top-0 bottom-0 w-[270px] max-w-[85vw] bg-card border-r border-line flex flex-col anim-rise">
            <div className="px-5 py-4 border-b border-line flex items-center justify-between">
              {brand}
              <button className="text-ink-faint text-lg" aria-label="Close menu" onClick={() => setOpen(false)}>✕</button>
            </div>
            <nav className="flex-1 py-4 px-3 space-y-0.5 overflow-y-auto">
              <NavLinks onNavigate={() => setOpen(false)} />
            </nav>
            <div className="px-5 py-4 border-t border-line">
              <p className="text-[12.5px] font-semibold truncate">{adminName}</p>
              <button onClick={logout} className="text-[12px] text-ink-faint hover:text-red underline underline-offset-4 mt-1">
                Sign out
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ---- desktop sidebar ---- */}
      <aside className="hidden lg:flex w-[232px] shrink-0 border-r border-line bg-card flex-col min-h-screen sticky top-0 max-h-screen no-print">
        <div className="px-5 py-5 border-b border-line">{brand}</div>
        <nav className="flex-1 py-4 px-3 space-y-0.5 overflow-y-auto">
          <NavLinks />
        </nav>
        <div className="px-5 py-4 border-t border-line">
          <p className="text-[12.5px] font-semibold truncate">{adminName}</p>
          <button onClick={logout} className="text-[12px] text-ink-faint hover:text-red underline underline-offset-4 mt-1">
            Sign out
          </button>
        </div>
      </aside>
    </>
  );
}
