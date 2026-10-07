# Project notes for AI coding agents

This is the website and clinic management system of Dr. Nibal Mahasneh's dental clinic (Palestine, Arabic RTL): two locations in Jenin, appointment requests the doctor accepts, rejects or reschedules, patient files, payments, push notifications for the doctor and ready WhatsApp messages for patients (D-26). The full scope is in `docs/REQUIREMENTS.md`. Team: **A = Heba** (`heba-dev-debug`: backend, database, servers, admin; new to backend, so explain simply in Palestinian Arabic, step by step), **B = Dana** (`dana-mariam`: patient-facing site, and the dashboard UI on mocks). The look comes from the home page design at https://nabel-mohasneh-dental.lovable.app (screenshots in `design/reference/`, tokens in `design/base.css`, D-21, D-24); other pages follow the same system. A and B work in parallel through a contract in `lib/` (`queries` + `actions`), with one Issue and one small PR per task.

## Read first
1. `README.md`, then `docs/REQUIREMENTS.md`, `docs/DECISIONS.md`, `docs/CONTRIBUTING.md`, `docs/PLAN.md`.
2. The plan for the person you are helping: `docs/FRONTEND.md` (B) or `docs/BACKEND.md` (A).
3. After task 0.4, this Next.js version has breaking changes: read `node_modules/next/dist/docs/` before writing Next.js code.

## Rules
- This project is only about the clinic. Don't reference or copy from other projects in docs or code.
- The plans are written for roles A and B, not addressed to named people.
- Never add AI attribution (Co-Authored-By, "Generated with …") to commits or PRs.
- Arabic spelling: tanween on the letter before the alif (قريبًا), and "الدكتورة نبال".
- One branch and one small PR per task from `docs/PLAN.md`. Conventional commits in English. Update `docs/PLAN.md` last, after `git pull`.
- Stay in your role's files (see `docs/CONTRIBUTING.md`). B only writes in `lib/mocks/` inside `lib/`; anything else goes through an Issue.
- Nobody waits: when something is missing, use a typed mock or stub and open a request Issue.
- The server decides whether a time is free (D-30); the browser only shows slots.
- All times in `Asia/Hebron` (D-18). Phone fields use `PhoneInput` with the country code (D-15).
- Every appointment, working hour and expense belongs to a clinic (D-25). Bookings are requests until the doctor accepts (D-10).
- Medical notes and finance are staff-only and permission-checked in the database (RLS), not just hidden in the UI (D-13, D-27). No real patient data outside production. Nothing from `private/` on GitHub.
- Before committing or pushing, show the change and wait for the person's OK.
- User-facing text in Palestinian Arabic; code, names and comments in English.

<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
