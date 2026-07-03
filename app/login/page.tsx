"use client";

import { FormEvent, Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";

function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const res = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });
    if (res.ok) {
      router.push(params.get("next") ?? "/admin");
      router.refresh();
    } else {
      const data = await res.json().catch(() => ({}));
      setError(data.error ?? "Invalid credentials.");
      setLoading(false);
    }
  }

  return (
    <div className="card w-full max-w-md p-8 anim-rise">
      <div className="w-10 h-10 rounded-md bg-ink text-card grid place-items-center font-display text-xl mb-6">
        P
      </div>
      <p className="kicker">Admin Console</p>
      <h1 className="font-display text-[30px] mt-1 mb-6">Sign in to continue</h1>

      <form onSubmit={onSubmit} className="space-y-4">
        <div>
          <label className="label" htmlFor="email">Email</label>
          <input
            id="email"
            type="email"
            className="input"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@organisation.com"
            required
            autoFocus
          />
        </div>
        <div>
          <label className="label" htmlFor="password">Password</label>
          <input
            id="password"
            type="password"
            className="input"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••••"
            required
          />
        </div>
        {error && (
          <p className="text-[13px] text-red font-medium bg-[#f9e9e7] border border-[#dda49d] rounded-md px-3 py-2">
            {error}
          </p>
        )}
        <button className="btn btn-primary w-full" disabled={loading}>
          {loading ? "Signing in…" : "Sign In"}
        </button>
      </form>

      <p className="text-[12px] text-ink-faint mt-6 text-center">
        Access restricted to authorised trainers and administrators.
      </p>
    </div>
  );
}

export default function LoginPage() {
  return (
    <main className="flex-1 grid place-items-center px-6 py-16">
      <div className="w-full max-w-md">
        <Suspense>
          <LoginForm />
        </Suspense>
        <p className="text-center mt-5">
          <Link href="/" className="text-[13px] text-ink-faint hover:text-ink underline underline-offset-4">
            ← Back to home
          </Link>
        </p>
      </div>
    </main>
  );
}
