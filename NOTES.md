# Notes

## How to run

Nothing changed from the README in the repo root:

```bash
docker compose up -d
cd backend && cp .env.example .env && npm install && npm run dev   # :4000
cd frontend && npm install && npm run dev                          # :5173
cd backend && npm test                                             # needs the DB running
cd frontend && npm test                                            # no backend needed
```

`db/03_indexes.sql` is new. It only adds indexes, so after pulling this run
`docker compose down -v && docker compose up -d` once to load it.

Open the app at http://127.0.0.1:5173 if `localhost` shows something else on your machine.

## Libraries I added

Frontend only, the backend uses what the starter had.

- `react-router`: every view needs its own URL, so refresh and the back button work.
- `react-markdown` + `remark-gfm`: the seed notes use tables and task lists.
  react-markdown does not render raw HTML and drops `javascript:` links, so a note
  with `<script>` shows as plain text. That is why there is no extra sanitizer.

- `vitest`, `jsdom`, `@testing-library/react`, `@testing-library/user-event`, `@testing-library/jest-dom`:
  frontend tests. Vitest shares the Vite config, so there is nothing else to set up.
  `jsdom` is pinned to v26, because v27 needs Node 22.12+ and I was on 22.11.

- `@fontsource-variable/inter`: the design uses Inter. Self-hosting it means no request to
  Google Fonts and it works offline.

I did not add a data fetching library or a state library.
A small `useAsync` hook and two React contexts (user, toasts) were enough.

## API decisions

- **`:id` in `/api/trash/:id` is the note id**, not the `trash` row id. It matches the
  notes routes and the frontend only ever knows note ids.
- **404 vs 403.** A note the user cannot see (not theirs, not shared, or trashed) is a 404,
  so the API doesn't reveal that it exists. 403 is only for a note the user can see but
  may not change (a shared one).
- **A trashed note is a 404 on every `/api/notes` route**, even for its owner. The owner
  finds it in `/api/trash`.
- **Lists send an `excerpt`**, about 160 characters of plain text, instead of `body`. The
  cards in the mockup show a two line preview.
- **Every success response uses `{ success: true, ... }`**, including the two starter routes.
  `/api/health` keeps `ok` and `notes` next to `success`, and `/api/users` now returns
  `{ success: true, users: [...] }` instead of a bare array (the frontend was updated to match).
- **Extra endpoint `GET /api/counts`** for the sidebar numbers, so the frontend doesn't
  have to load all three lists just to count them.
- **`X-User-Id` is checked strictly** (digits only, within the Postgres integer range), so
  something like `1e0` or a huge number is a clean 401, not a database error.
- **Errors** are always `{ success: false, message, code }`, plus `errors` (per field) for
  validation. Unknown routes, bad JSON, a too large body and unexpected errors all go
  through the same handler. Unexpected errors are logged and the client only gets a general
  message.
- **Permanent delete** is one `DELETE FROM notes ... AND EXISTS (trash row)`. The foreign
  keys cascade to `trash` and `note_shares`, so nothing else is deleted by hand.
- **Trashing** uses `ON CONFLICT DO NOTHING`, so a double click can't turn into a 500.
- The body size limit is 1 MB. The default 100 KB is too small for 50,000 characters of
  non-ASCII text.

## Frontend decisions

- Switching the user remounts the page content (a `key` on the outlet), so everything is
  fetched again for the new user. If a note page is open it goes back to the list, because
  the new user may not be allowed to see that note.
- The chosen user is kept in `localStorage`.
- The mockup has no mobile navigation, so below `md` the sidebar becomes a top bar with a
  menu button. The user picker is inside that menu.
- Errors from the API are shown as they come (`message`), in a toast. For a save, the
  field errors are also shown under the input.
- The confirm state of *Fshi përgjithmonë* clears itself after 5 seconds.
- *Koshi* has checkboxes and a "select all". Bulk restore and delete call the same single-note
  endpoints, one request per note, and report how many worked. If some fail, the toast shows
  the first error message and the list reloads. I did not add bulk endpoints: it is not a
  big saving for a few notes, and a failed request on one note should not undo the others.
  Bulk delete needs the same second click to confirm.
- The title search ignores case and accents, so `pergatitja` finds "Përgatitja" and `ceshtje`
  finds "çështje". Anyone typing on a keyboard without ë and ç can still search.
- An error boundary wraps the page content and the whole app. If a component throws while
  rendering, the user gets a short message and a reload button instead of a blank page, and the
  sidebar keeps working. It resets when you go to another page.
- Unsaved changes: a small "Ndryshime të paruajtura" label, and the browser asks before
  the tab is closed or refreshed.

## Tests

`npm test` in `backend/` runs 24 tests against the real seeded database (no mocks).
They run one file at a time (`--test-concurrency=1`) and every test that changes data puts
it back in a `finally`. They cover the four required cases and also 401s, unknown routes,
validation, the trash rules, and a forced 500 that checks the client only gets a general
message (no database text, no stack) while the real error is logged on the server.

`npm test` in `frontend/` runs 40 Vitest tests. The `api` module is mocked, so they don't need
the backend. They cover the API client (header, error messages, network failure, non-JSON
answers), the date helpers, the safe Markdown rendering (script tags, `javascript:` links),
the error boundary, the accent-insensitive search, the trash page (two click delete, restore, bulk actions, a partial failure, error and empty
states) and the note page (read-only shared note, field errors from the API, unsaved changes).
I checked that the tests fail when I break the confirm step or the link filtering.

## What I would do with more time

- Warn about unsaved changes when leaving through a link inside the app. That needs a data
  router (`useBlocker`), and I kept the simpler `BrowserRouter`.
- Search in the note body (that would need a search endpoint, lists don't send the body).
- Pagination, the lists load everything. Fine for 44 notes, not for thousands.

## Time spent

TODO: fill in.

## Tools

I used an AI assistant (Claude Code) while building this, as the brief allows. I went through
the code afterwards and can explain it.
