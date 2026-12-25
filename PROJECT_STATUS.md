# LifeOS — Project Status

## Phase 1 — Foundation (in progress, first slice done)
Done
- Vite + React + TypeScript + Tailwind, Zustand (UI state), TanStack Query (provider ready for server sync), Dexie/IndexedDB, React Router
- Installable PWA (manifest, service worker, offline app shell) via vite-plugin-pwa
- Lime/lavender/charcoal design system from the approved v2 design, light + dark + system theme
- Responsive shell: floating rail on laptop, floating pill nav on mobile
- Tasks: quick add with natural-language parsing (date, time, priority, #tags, duration), board (laptop) and status pills (mobile), complete, change priority, soft delete
- Dashboard "My Day": greeting, daily progress, top 3
- Calendar (next 7 days list), basic Insights counts
- Settings: theme, name, JSON export/import backup
- Unit tests for the quick-add parser (4 passing)

Added in Phase 1b
- Undo toast after delete, task detail panel (title, date, time, duration, status, priority, tags, notes), board drag-and-drop between columns, compact cards
- Calendar week grid (07:00-21:00) with time blocking: drag from the Unscheduled panel or move blocks; conflicts detected, shown side by side and flagged on cards
- Ctrl+K search palette (tasks and pages); reminders 10 min before a scheduled task while the app is open, with optional browser notifications
- 8 unit tests (parser, conflicts, lane layout) plus a browser run of drag, undo and search

Phase 1c — Sync and data safety (code complete, not yet tested against a real Supabase project)
- Generic offline-first sync engine (last-write-wins, soft-delete tombstones, push-then-pull), 4 tests against a simulated server, including "edited during push"
- Supabase email/password sign-in, SQL schema with row-level security (supabase/schema.sql), SETUP.md
- Works local-only when no server is configured; auto-sync on change, on reconnect and every minute
- Persistent-storage request, weekly backup reminder (hidden when signed in), sync status chip, JSON export/import

Phase 3a — Habits and Goals (done)
- Habits: schedule by weekday, daily check-ins, streaks (unscheduled days never break a streak), longest streak, 30-day consistency (not counting days before the habit existed), month view with tap-to-edit, pause, link to a goal
- Goals: area, due date, milestones or a number target, progress, On track / Behind / Done status, link tasks and habits to a goal
- Dashboard: Habits today and Goals cards; mobile nav now Home, Tasks, Calendar, Habits, More
- Everything syncs and exports; 20 tests passing

Scope decisions (from you): weather, water intake, quotes, Finance and extra KPI/analytics widgets are out.

Not done yet (next)
- Themes (Lime, Sand, Blue) and customizable dashboard widgets
- Eisenhower matrix, Projects board, Focus/Pomodoro, Notes, Journal
- Real-server test of sync with two devices (needs your Supabase project)
- Habits, Goals; touch scheduling and mobile day view; recurring tasks
- Drag-and-drop on touch screens (use the detail panel for now), resize blocks by dragging, subtasks, recurrence
- Month/day calendar views, push notifications (need sync/accounts)
- Accessibility audit (axe) and Lighthouse pass

## Later phases
2. Calendar week grid + time blocking, reminders  3. Habits, Goals, Projects  4. Notes, Journal, Reviews
5. Focus/Pomodoro  6. Analytics  7. Supabase auth + sync + RLS, optional AI, E2E tests

## Run
npm install · npm run dev · npm test · npm run build
