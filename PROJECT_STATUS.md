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

Phase 3b — Lists (done)
- Grocery: aisles, quantity from the text ("2 kg rice", "milk x2"), check off into an "In the basket" section, Clear bought with Undo
- Movies: movies and series, optional year, To watch / Watched tabs, 1-5 star rating, notes, "Pick one for me"
- Both sync, export and appear in Ctrl+K search; the apps start empty (no sample data); 23 tests passing

Expenses (done)
- Add an expense in a few taps (amount, note, category, date); month view with total, daily average, monthly budget with "left per day", category breakdown, daily totals, edit and delete with undo, CSV export; included in the weekly review, search, sync and backups

Calendar upgrade (done)
- Teams-style: double-click a slot to add a task (card with title, date, start/end, priority), drag across empty space to pick a range, drag a task to move it, pull its bottom edge to resize, red "now" line, full 24 hours, Day and Week views (Day is the default on phones, with a New task button)

Phase 6 — Workouts (done)
- Session log with types Calisthenics, Strength, Cardio, Mobility, Other; each exercise is measured as bodyweight reps, reps + weight, or time (holds like plank, L-sit, handstand)
- Reusable plans ("Push day", "Skills practice") you can start with one tap; Progress tab with personal bests per exercise; counted in the weekly review and Ctrl+K search
- 41 tests passing

Phase 5 — Your life areas (done)
- Tasks: Day, Week, Month and Board views; undated tasks can be planned "this week" or "this month"; unfinished tasks from last week show as "Carried over"; repeating tasks (daily, weekly, monthly) create the next one when completed
- Good things: one-tap log with categories, streak, month calendar, "show a good memory"; quick card on the Dashboard
- Learning: courses, certifications, skills, books with progress, target and exam dates, certificate earned
- Wish list: price, priority, needed-by, saving/bought, total still wanted, 30-day reminder
- Projects: client, fixed or hourly billing, payment status, earnings summary (currency set in Settings, default AED)
- Weekly review: tasks, habits, good things, journal, payments; move unfinished to next week; save as a note
- Sidebar grouped Plan / Grow / Work / Life; everything syncs, is in backups and in Ctrl+K search; 38 tests passing

Phase 4 — Projects, Notes, Journal (done)
- Projects: board by status (drag between columns), progress from linked tasks, due date, color, description, add tasks inside a project, link tasks from the task panel
- Notes: folders, tags, pinned and favorites, search, Markdown (headings, bold, lists, checklists you can tick, code blocks), [[links]] between notes with "linked from", autosave, version history with restore, optional project link
- Journal: one entry per day, mood and energy, three gratitude lines, past entries with search, streak, 14-day mood trend; Quick capture on the Dashboard appends to today's entry
- All sync, export and appear in Ctrl+K search; 28 tests passing

Scope decisions (from you): weather, water intake, quotes, Finance and extra KPI/analytics widgets are out.

Not done yet (next)
- Themes (Lime, Sand, Blue) and customizable dashboard widgets
- Eisenhower matrix, Focus/Pomodoro, weekly review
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
- Design polish: unified button system (primary/secondary/danger), neutral task cards with priority tags, one meaning per color, accessible red (#B91C1C).
- Thoughts: hourly check-in (positive / neutral / negative), reframe for negative thoughts, day timeline, 7-day insight, affirmations, active hours, Dashboard card, Weekly review line. Syncs as kind `thought`.
- Timer & alarms: custom alarms (days, on/off), hourly check-in alarm, Focus (25+5, 50+10, custom), Timer, Rest (also a Rest button on each workout), ring screen with snooze, floating timer chip, sound + notification while the app is open. Syncs as kind `alarm`. Focus totals are stored on this device only.
- Phone reminders: Timer & alarms -> Download calendar file (.ics with alerts) so the phone calendar rings when LifeOS is closed.
- Known limit: a web app cannot ring when fully closed. Real push notifications (Supabase) are a later step.
- Logo C (ring + check) in sidebar, login page, favicon, PWA icons (192, 512, maskable, Apple touch icon).
- Login page: sign in, create account, forgot password (emailed link + "choose a new password" screen), show/hide password, "Use without an account" (remembered on the device). Shown on first open and after sign out; signed-in users go straight to the app. Only active when the Supabase variables are set.
- Password reset needs Supabase -> Authentication -> URL Configuration: Site URL and Redirect URL = https://rajasekaran0803-creator.github.io/lifeos/
- Mobile layout pass: docked labelled bottom bar, safe-area padding, 16px inputs (no iOS zoom), smaller titles/radii on phones, no horizontal overflow at 360/390 px.
