# 📋 CalmTodo

A simple, calm, high-contrast todo list and calendar backed by Supabase, with Google and Apple
Calendar feed overlays. Deployed as a static site on **GitHub Pages**.

Styled with thick black borders, clean white cards, hard offset shadows and JetBrains Mono
typography, inspired by [calm-kepler](https://bamlak-t.github.io/calm-kepler/).

---

## ✨ Features

- **📅 Month and week calendar.** Today is highlighted. Sessions span their date range, and each
  event sits on its own day. Click a day for its timeline, a session chip for its details, or an
  event chip to edit it.
- **📋 Sessions and events.** Todos are grouped into **sessions** (e.g. _Friday Outing_), each
  holding **events** (e.g. _18:30 Dinner_, _20:30 Cinema_). Events have a category (Consume,
  Watch, Buy, General), an optional time and an optional location link.
- **📥 Inbox.** Loose, unplanned items live in the _Inbox (Unplanned)_ session. Pull them into a
  session from its detail view, or move any event between sessions (or into a brand-new one).
- **🥇 Ranking.** Order sessions by priority with ▲ / ▼. Ties are handled correctly.
- **🔍 Todo drawer.** A fixed bottom accordion with search, a "show completed" toggle and
  pagination.
- **🌐 External calendars.** Connect public iCal feeds (`https://…` or `webcal://…`) from Google
  or Apple Calendar and see their events overlaid on the grid.
- **🌙 Dark mode.** Remembered per browser.
- **⚡ Supabase backed, local fallback.** Changes save instantly (optimistic UI, rolled back with
  a toast if the write fails). Data is cached in `localStorage` for instant loads. With no
  Supabase config, the app runs entirely in the browser.

## 🧱 Tech stack

- [React 19](https://react.dev) + [Vite](https://vite.dev) + TypeScript
- [Tailwind CSS v4](https://tailwindcss.com) and [shadcn/ui](https://ui.shadcn.com) (Radix
  primitives), restyled to the CalmTodo design
- [Zustand](https://zustand.docs.pmnd.rs) for state, [date-fns](https://date-fns.org) for dates
- [`@supabase/postgrest-js`](https://github.com/supabase/postgrest-js) for data access (only the REST
  client is needed, which keeps the bundle small)
- [Vitest](https://vitest.dev) + Testing Library, [oxlint](https://oxc.rs), Prettier

## 🚀 Getting started

```bash
npm install
npm run dev        # http://localhost:5173
```

| Script              | What it does                                |
| ------------------- | ------------------------------------------- |
| `npm run dev`       | Start the dev server                        |
| `npm run build`     | Type-check and build to `dist/`             |
| `npm run preview`   | Serve the production build locally          |
| `npm test`          | Run the test suite once (`test:watch` too)  |
| `npm run lint`      | Lint with oxlint                            |
| `npm run format`    | Format with Prettier (`format:check` in CI) |
| `npm run typecheck` | Type-check only                             |

### Configuration

Supabase settings come from Vite env vars. The committed [`.env`](.env) points at the project's
Supabase instance. The publishable key is meant to be public; access is controlled by Row Level
Security. To override locally, create a gitignored `.env.local`:

```bash
VITE_SUPABASE_URL=https://<project>.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
```

Leave both empty to run in **local-only mode**. Data then stays in the browser and external
calendars are disabled.

## 🗂️ Project structure

```
src/
  components/
    ui/          shadcn primitives restyled with the CalmTodo tokens
    calendar/    calendar section, grid and day cells
    todo/        bottom drawer, session cards, event rows, inline add form
    dialogs/     create/edit, session detail, inbox picker, move, day detail, settings, confirm
    layout/      header
  data/          Supabase repository, localStorage persistence, row normalisation
  store/         Zustand stores: todo data, external calendars, UI (view + dialogs), confirm
  lib/           pure domain logic (sessions, dates, links) — unit tested
  hooks/         theme, dialog binding, memoised selectors
supabase/
  schema.sql     database schema (idempotent)
  functions/     edge functions: ical-proxy, calendar-feed
```

## 🌍 Deploying to GitHub Pages

Deployment runs from [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml). Every push to
`main` is linted, tested, built and published. Pull requests get the same checks without
deploying.

One-time setup: in **Settings → Pages → Build and deployment**, set **Source** to **GitHub
Actions**. (It used to be "Deploy from a branch", which serves the raw repo and won't work with a
Vite build.)

The build uses a relative base path, so it works at `https://<user>.github.io/calm-todo/` or on a
custom domain without changes.

## 🗄️ Supabase setup

1. Open the SQL editor in your Supabase project.
2. Paste the contents of [`supabase/schema.sql`](supabase/schema.sql) and click **Run**. The
   script is safe to re-run: it adds the `end_date` / `event_date` columns to existing tables.
3. Deploy the edge functions (needed for external calendars and the subscribable feed):

   ```bash
   supabase functions deploy ical-proxy --no-verify-jwt --project-ref <project-ref>
   supabase functions deploy calendar-feed --no-verify-jwt --project-ref <project-ref>
   ```

4. Optional: subscribe to `https://<project>.supabase.co/functions/v1/calendar-feed` in Google or
   Apple Calendar to see your sessions and events there.

> **Security note:** the schema's RLS policies let anyone holding the publishable key read and
> write every row. That matches the original single-user design, but the data is effectively
> public. Add Supabase Auth with owner-scoped policies before storing anything sensitive.
