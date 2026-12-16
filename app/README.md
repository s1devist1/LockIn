# LockIn — full local app

A fully local, personal-use app rebuilt from the Kairu app's behaviour
and renamed LockIn. No accounts, no
backend, nothing leaves this browser: tasks, tags, focus sessions,
settings and challenge progress are stored in `localStorage` on this
device. Leaderboard, Friends, community results, Discord/Reddit links
and all sign-in flows are intentionally left out.

## Pages

- `/todo/` — Todo List: add tasks with tags, complete, delete, change
  status (Todo / In Progress / Done), filter by status and tag, live count.
- `/plan/kanban/` — Kanban Board: the same tasks in Todo / In Progress /
  Done columns. Drag cards between columns or use the arrow buttons.
- `/focus/` — Focus timer: Timer or Stopwatch, focus/break/long-break
  durations and iterations (Configure), session tag picker, Log modal
  (session title + description saved for your sessions), Todo modal
  (manage/link tasks without leaving the timer), mute toggle.
  Completed segments are logged automatically as focus sessions.
- `/track/` — Review: browse days, see/exercise sessions for the day,
  add or edit sessions manually (title, tag, start/end, notes with
  **bold**/*italic*/lists, Focus-session checkbox), delete sessions.
- `/analytics/` — Overview: today's focus, streaks (days with 5+ min),
  monthly calendar heatmap, lifetime totals. Tag filter + CSV export.
- `/analytics-day/` — a single day: totals, focus time by tag, timeline.
- `/analytics-week/` — Monday–Sunday week view with per-day bars and
  previous-week comparison.
- `/analytics-year/` — yearly totals, best day/week/month/streak,
  focus-by-tag breakdown and monthly bars.
- `/challenges/?m=YYYY-MM` — monthly challenge (default: current month,
  e.g. December 2026: focus ≥25 min on as many days as possible).
  Overview, Your Progress (qualifying days from your real sessions) and
  Settings (enroll locally, daily goal). Local only — no community.
- `/settings/` — local profile (display name, primary focus, bio),
  themes (Kairu Dark/Light, Catppuccin Mocha/Latte, Everforest
  Dark/Light) and sound preferences, export sessions (CSV) / all data
  (JSON), reset focus data, clear all local data. Todos support inline
  editing (text + tag), drag-to-reorder, and delete confirmations;
  tags support colors and emoji/symbols.

Tags (with sub-tags) are managed from **Manage Tags** in the tag
pickers: create, rename, nest and delete tags; tasks and sessions keep
their tag assignments in Analytics breakdowns.

The public lookalike pages from the first rebuild (`/login/`,
`/forgot-password/`, `/terms-of-service/`, `/privacy-policy/`,
`/contact/`) are still in `dist/` for reference but are not linked
from the app — the app opens straight at `/todo/`.

## Build and serve

```bash
npm install
npm run build
npx serve dist
```

Then open the printed address. `npm run build` copies the plain HTML,
CSS and JavaScript files from `src/` into `dist/`, ready to serve with
any static web server. Serving `dist/` is recommended over opening
files from disk.

## Data keys (localStorage)

- `kairu-todo-tasks-v1` — tasks (text, tagId, status, done)
- `kairu-tags-v1` — tags (name, parentId for sub-tags; seeded: French, English)
- `kairu-focus-sessions-v1` — focus sessions (title, tag, start/end, minutes, focus, manual, note)
- `kairu-settings-v1` — display name, primary focus, bio, sound
- `kairu-focus-settings-v1` — timer mode and durations
- `kairu-challenges-v1` — challenge enrollments and daily goals per month
- `kairu-todo-theme-v1` — dark/light theme
