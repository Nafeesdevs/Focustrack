# FocusTrack

A local-first focus and time tracker built with React. Plan the day, run a
Pomodoro-style timer, and see where the week actually went — without an
account, a backend, or a network request carrying your data away.

![FocusTrack dashboard in light mode](docs/screenshots/dashboard-light.jpg)

## Why this exists

Most time trackers either ask for a lot of setup or turn every number into a
guilt trip. FocusTrack keeps the loop small:

1. Put the real work on a task list.
2. Start a focus block.
3. Log what interrupted you.
4. Read an honest report at the end of the day or week.

Everything is stored in the browser. The sample data is there so the charts,
goals, and heatmap have something to say on first open.

## Pages

| Page | What it does |
| --- | --- |
| **Today** | Premium daily dashboard: today's focus goal, weekly activity chart, day score gauge, category split, colorful task cards, recent sessions, and a measured day timeline. |
| **Tasks** | To do / in progress / completed board with priorities, categories, estimates, due dates, tracked time, and one-click focus. |
| **Focus** | The timer, task and category selection, distraction log, session note, quality rating, and recent sessions. |
| **Analytics** | Today / this week / last week / this month / last month reports, focus by day, category split, task metrics, a 14-week heatmap, plain-language insights, and editable session history. |
| **Goals** | Daily and weekly targets for focus minutes, sessions, or completed tasks, optionally scoped to one category. |
| **Settings** | Display name, timer lengths, week start, light/dark theme, sound and notifications, categories, and data tools. |

### A look around

| Focus | Analytics |
| --- | --- |
| ![Focus timer](docs/screenshots/focus.jpg) | ![Analytics report](docs/screenshots/analytics.jpg) |

| Tasks | Goals |
| --- | --- |
| ![Task board](docs/screenshots/tasks.jpg) | ![Goal meters](docs/screenshots/goals.jpg) |

| Settings | Dark mode |
| --- | --- |
| ![Settings](docs/screenshots/settings.jpg) | ![Dark dashboard](docs/screenshots/dashboard-dark.jpg) |

## Features

**Core**

- Pomodoro timer with focus, short break, and long break modes.
- Focus session history with duration, task, category, quality, notes, and
  distractions.
- Daily reports and weekly focus analytics.
- Category-based time tracking with colour-coded reports and optional weekly
  targets.
- Daily and weekly productivity goals.

**Extras**

- Manual session add, edit, and delete from the Analytics history.
- Distraction log during a focus block.
- Horizontal day timeline that expands to include early or late sessions.
- Session notes and a 1–5 quality rating.
- Four starter categories with editable names, colours, and weekly targets.
- 98 days of seeded demo data, including realistic task links and a populated
  heatmap.
- JSON backup/restore and session-level CSV export.
- Keyboard shortcuts on the Focus page.
- Live countdown in the tab title.
- 14-week consistency heatmap.
- Week-over-week comparison in the insights panel.
- Optional browser notifications and a session-end chime.
- Light and dark themes.

## The rules, plainly

### Timer

- Defaults: 25 minute focus, 5 minute short break, 15 minute long break, long
  break every 4 focus blocks.
- The countdown is timestamp-based (`endsAt`), so changing routes, backgrounding
  the tab, or reloading does not make it drift. Paused time is not counted.
- A completed focus block saves automatically. A block ended early saves its
  actual elapsed time only if it is at least 60 seconds; anything shorter is
  discarded.
- Sessions are filed under the local date on which they started.
- A break does not create a focus session.

### Day score

The score is an app-defined indicator, not a scientific measure:

```
day score = 60% × (tasks due today that are completed)
          + 40% × (today's focus minutes ÷ daily focus goal)
```

Both parts are capped at 100%. If there is no daily focus goal, the focus part
is 0. If no tasks are due today, the task part is 0. The dashboard labels the
score so it is not mistaken for an external benchmark.

### Streak

A day counts toward the streak when it reaches the daily focus-minute goal. The
streak is deliberately forgiving: if today has not reached the goal yet, the
count starts from yesterday instead of dropping to zero at midnight. There are
no loss-aversion messages and no “don’t break the chain” pressure.

### Week start

Monday by default. It can be changed to Sunday in Settings; weekly reports and
weekly goals follow the setting.

## Data and privacy

- App data lives in `localStorage` under `focustrack.data.v1`.
- Timer state lives separately under `focustrack.timer.v1`, so a reload keeps
  the current block.
- The demo set seeds itself only when there is no saved data. After that, your
  edits are the source of truth.
- **Export JSON** writes the full state as a backup.
- **Import JSON** validates the shape and replaces the current state.
- **Export CSV** writes one row per session for spreadsheets.
- **Restore demo** replaces the current state with the sample set.
- **Clear all data** removes tasks, sessions, and goals, and restores the
  default categories and settings.

To start completely fresh outside the UI, remove both localStorage keys and
reload. The demo seed will be created again.

## Keyboard shortcuts

On the Focus page:

| Key | Action |
| --- | --- |
| `Space` | Start, pause, or resume the timer |
| `R` | Reset the timer (asks for confirmation) |
| `Esc` | Close an open dialog |

Shortcuts are ignored while typing in an input, textarea, select, button, or
link.

## Getting started

Requires Node.js 20.19+ (or 22.12+).

```bash
cd focustrack
npm install
npm run dev
```

Open the printed local URL (usually `http://localhost:5173`).

Production build:

```bash
npm run build
npm run preview
```

Other scripts:

```bash
npm run lint
```

## Project structure

```text
src/
  components/
    analytics/     Category bars, heatmap
    common/        Modal, confirm dialog, empty state, progress ring
    dashboard/     Day ruler, goal meter, week chart
    focus/         Session form, list, and log
    goals/         Goal card and form
    layout/        Sidebar, header, timer pill
    tasks/         Task card and form
  context/         Timer and toast providers
  data/            Demo seed
  hooks/           Chart colours and count-up
  pages/           Six routes plus 404
  store/           Reducer, defaults, persistence provider
  utils/           Dates, stats, exports, storage, sound, ids
```

State is held in one `AppProvider` with `useReducer`, and the timer lives in a
separate `TimerProvider` so it keeps running while you move between pages. The
header shows the active timer everywhere.

## Design notes

The dashboard follows a bright, card-based direction: a soft grey canvas, white
rounded cards, generous spacing, and a vivid blue primary with green, orange,
and pink accents. Colour carries meaning — blue for work, green for study,
orange for admin, and pink for personal — while the same tokens feed charts,
chips, task cards, and the timeline.

The hero pieces are deliberately visual: an animated focus-goal meter, a
gradient weekly activity chart, a radial day-score gauge, colourful task cards,
and a compact day timeline. Numbers count up on first paint, bars grow in, and
cards rise gently into place. Motion is short and respects
`prefers-reduced-motion`.

Dark mode keeps the same structure on a true-black canvas (`#050607`) with
near-black raised cards, so the colourful accents stay the focus rather than a
washed-out grey. Both themes share one set of tokens, so reports and timelines
stay legible in either mode.

## Known limitations

- Data is local to one browser profile. There is no sync, account, or server.
- Browser notifications and the end-of-session chime only fire while a
  FocusTrack tab is open. If the browser is closed, the timestamp still resolves
  correctly on the next open, but the notification cannot be delivered.
- CSV export is session-level only; use JSON for a complete backup.
- The day score is an app-defined motivator, not a validated productivity
  metric.
- The production bundle includes Recharts and is larger than Vite’s default
  warning threshold. It is a single local app, so this does not affect
  functionality.

## Scope

Built as a course project against the FocusTrack blueprint. No backend, no
authentication, and no external API. Demo data is generated locally on first
run.
