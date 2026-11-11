# Project Principles — read before any change

These are the standing product and quality decisions for HrHub. They apply
to every domain, both backend and client. When a change conflicts with them,
stop and raise the conflict instead of silently picking a side.

## Product vision

- HrHub is **not just an HR tool**: it is the organization's integration
  **hub** — a unified dashboard over the other organizational systems — and
  the **source of truth** for people data that other systems can reference
  and consume. Ingest reliability and API contracts are core features, not
  extras.
- The **AI** capabilities are a first-class priority; leverage them well.
- The app is currently in **development** — no production data exists yet.
  Deployment-hardening items (secret rotation, CORS, monitoring) are
  deliberately deferred; do not prioritize them over product quality.

## Code quality bar (every change)

1. **Simplest correct logic.** Prefer the least machinery that solves the
   problem. Delete code when a simpler path appears.
2. **DRY.** One canonical implementation per concept; extend it instead of
   copying it. Before writing anything new, look for an existing abstraction
   to reuse (section system, export kernel, data-table shell, query-key
   factory, RBAC engine).
3. **Best practices & design patterns.** Follow Laravel / React idioms and
   the patterns already established in this codebase (Controller → Service →
   Model, Form Requests, API Resources, Events, feature folders, TanStack
   Query conventions). Keep the layering consistent.
4. **Clean, scalable, high-comprehension code.** Descriptive names, small
   cohesive units, no dead code, no magic numbers, comments only for
   non-obvious decisions.
5. **Modern UX.** Take inspiration from state-of-the-art products; Persian
   (fa-IR) is the primary language: correct ZWNJ, Persian digits in the UI,
   Persian aria-labels, consistent terminology
   (تأیید / لطفاً / به‌روزرسانی / صورت‌جلسه).
6. **Concurrency correctness.** Multi-write flows run inside
   `DB::transaction`; check-then-act sequences use atomic primitives
   (locks, `Cache::pull`, unique indexes, `lockForUpdate`).
7. **Tests prove it.** Bug fixes and new logic ship with tests. Feature
   tests target the HTTP surface; unit tests target service contracts.

## UX conventions

- Destructive actions scale their guard with their blast radius: dialog +
  consequence text for record deletes; typed confirmation for permanent /
  bulk deletes; toasts offer undo when a restore path exists.
- Loading = skeletons, transitions = TopLoader, spinners only inside
  buttons. Empty states guide the user to the next action.
- Respect dark mode: use semantic tokens (`success` / `warning` / `info`),
  never bare palette classes without `dark:` variants.

## Deferred by decision (do not re-flag)

- `.env` shipping with dev secrets — handled at production time.
- SMS driver is `log` until a gateway is purchased; OTP logic itself must
  stay correct and atomic.
- CORS config, structured logging, error tracking — post-dev items.
- Having a uuid grants access to its questionnaire / CV flow (by design);
  contact **rebinding** still requires an edit grant.
