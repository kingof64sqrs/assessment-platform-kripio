# Placement Readiness Assessment Platform

Full-stack platform for running consent-first placement-readiness assessments:
a 30-item Likert questionnaire scored across four domains, with automated risk
flagging, individual / batch / department / college reports, proctored
full-screen test delivery, and pre/post training comparison.

**Stack:** Next.js (App Router) · TypeScript · Tailwind CSS 4 · Prisma · PostgreSQL (Supabase) · Recharts · JWT auth (jose)

## Quick start

```bash
npm install
npx prisma db push     # sync schema to the database in .env
npx prisma db seed     # admin account, 30 questions, demo college + students
npm run dev            # http://localhost:3000
```

Admin login: `ADMIN_EMAIL` / `ADMIN_PASSWORD` from `.env`
(default `krishna.paresh@joulestowatts.com` / `J2W@Admin2026` — change in production).

A demo test link is seeded at `/t/demo-sit-2026`.

## How it works

**Admin console** (`/admin`, JWT-protected via middleware)
- **Overview** — cohort stats, category distribution, domain averages, department comparison; cascading college → department → batch filters.
- **Colleges & Batches** — manage colleges, departments and batches.
- **Test Links** — issue per-batch, per-phase (PRE/POST) tokenised links with expiry; copy, email (`mailto:`) or WhatsApp (`wa.me`) them; disable/delete anytime.
- **Students** — registry with filters, risk flags, integrity status, per-student report sharing and deletion.
- **Risk & Support** — rule-based segmentation (domain score < 50 → support flag; final score < 50 → High Priority).
- **Pre / Post** — improvement scores and percentages for students who completed both rounds (matched by email within a batch).
- **Reports** — printable batch / department / college reports. College summaries show batch-level aggregates only (data-governance rule); individual reports include an integrity block visible to admins only.

**Student flow** (`/t/<token>`)
1. Consent gate (blocks progression until ticked, timestamp recorded)
2. Profile form (name, email, phone, reg no, department, career goal)
3. Full-screen test — 30 statements, one at a time, keyboard 1–5 support
4. Instant server-side scoring → personal report at `/my-report/<reportToken>` (unguessable token; students see only their own report)

**Proctoring (two-strike rule)** — leaving full-screen or switching tabs/apps
raises a violation. First violation: blocking warning. Second: the test is
auto-submitted with answers so far (unanswered items recorded as Neutral),
marked `autoSubmitted` and surfaced across the admin UI and the report.

**Scoring engine** (`lib/scoring.ts`, pure functions)
- Reverse-scoring: Q9–Q16, Q21, Q22 → `6 − raw`
- Domain score (0–100): `((mean − 1) / 4) × 100` for Communication Confidence, Anxiety Control, Thought Organization, Interview Readiness
- Final score: weighted composite (30 / 25 / 20 / 25 %)
- Category bands: ≥85 Placement Ready · 70–84 Almost Ready · 50–69 Developing · <50 Needs Intensive Support

## Environment (`.env`)

| Variable | Purpose |
|---|---|
| `DATABASE_URL` | Postgres connection string (password URL-encoded) |
| `AUTH_SECRET` | JWT signing secret — rotate for production |
| `NEXT_PUBLIC_APP_URL` | Public base URL used in shared report links |
| `ADMIN_EMAIL` / `ADMIN_PASSWORD` | Seeded admin credentials |

## PDF export

Every report page has a **Download PDF** button that uses the browser's
print-to-PDF with dedicated print styles (charts, colours and layout are
print-optimised; UI chrome is hidden).
