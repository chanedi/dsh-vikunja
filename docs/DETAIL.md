# dsh-vikunja

A personal todo workbench that lives inside DeepSeek Harness, modeled on the
project view of [Vikunja](https://vikunja.io/). No Go service, no deployment:
everything runs in the DSH Web GUI and persists in the browser's IndexedDB.

## What it does

The panel opens from the sidebar icon into a full-page workbench. The concept of
"lists" is deliberately hidden from the UI: there is one internal task collection
and the header carries lightweight **Labels** and **Trash** entries beside the
view switcher. The same tasks are shown in four switchable views — the same
pattern as Vikunja's project views:

- **List** — task rows with quick add, search, status segments (all/active/done)
  and label filters; inline editing of title, notes, dates, priority, bucket and
  labels.
- **Gantt** — tasks with start/end dates drawn on a day-column timeline (14/30/60/90
  day range), weekend and today markers, priority-colored bars; undated tasks are
  listed separately below the chart.
- **Table** — dense table with configurable columns (title, priority, labels,
  start/end/due dates, bucket…); double-click a row to edit.
- **Kanban** — bucket columns (default *To do / In progress / Done*), drag cards
  between columns, rename/add/delete columns, quick-add inside a column. Moving a
  card into the Done bucket completes the task and vice versa. Tasks whose
  `bucketId` is empty or points at a deleted column are never hidden: they appear
  in a locked **Unassigned** column and can be dragged into a real bucket.

Header entries:

- **Sync** — external REST/JSON pull sources (see [External sync](#external-sync)).
- **Labels** — colored labels, rename/recolor, usage counts.
- **Trash** — soft-deleted tasks and labels can be restored or purged; "empty
  trash" clears everything in one transaction. A badge shows the current count.

## Where the data lives

All records live in an IndexedDB database named `dsh-vikunja` inside the DSH
browser profile. Object stores: `meta`, `lists`, `labels`, `buckets`, `tasks`,
`sources` (schema version 3). Nothing is sent to a server by the plugin itself
and the agent cannot read it. Clearing the browser site data removes the todos.

The `lists` store remains as an internal ownership table (every task belongs to
exactly one internal list) but is never exposed in the UI. On startup a one-time
migration guarded by the `listsMerged` meta key collapses any lists created by
older versions into the single internal list, remapping each task's bucket by
matching bucket title (falling back to the same done-state bucket, then the first
bucket) inside one cross-store transaction, then deleting the surplus lists and
their buckets.

Schema v1 → v2 upgrade creates the `buckets` store, seeds every existing list with
the three default buckets (named in the active UI language), backfills
`bucketId`/`startDate`/`endDate` on old tasks, and maps completed tasks to the Done
bucket. The upgrade is purely additive; v1 records are preserved.

Schema v2 → v3 upgrade creates the `sources` store and backfills three provenance
fields on every task: `sourceId`, `externalId`, `externalUrl` (all `null` for
locally created tasks).

## External sync

The **Sync** header entry opens a settings screen for any number of external
pull-only sources. Each source is a plain HTTP(S) endpoint returning JSON:

- **Connection** — name, URL, optional request headers (JSON object, e.g.
  `{"Authorization": "Bearer …"}`), and an optional dot-path (`data.items`) to
  the task array when the payload is not a top-level array.
- **Field mapping** — dot-paths for the seven mapped fields: external id, title,
  notes/content, start date, end date, status and the external link URL.
- **Status mapping** — a comma-separated list of raw status values that count as
  done (default `done,completed,true`); booleans and non-zero numbers also count.
- **Schedule** — sync interval in minutes (manual only, 5/15/30/60). While the
  panel is open a 30-second scheduler tick runs every due source; closing the GUI
  stops the timer and the first panel open afterwards runs a catch-up sync.
  **Sync now** triggers an immediate run and **Test connection** validates the
  endpoint without writing anything.

Behavior and rules:

- Direction is external → local only; the plugin never writes back to a source.
- Rows are matched by mapped external id. Existing tasks get their title, notes,
  dates and done state overwritten (local labels are preserved); new rows become
  tasks carrying `sourceId`/`externalId`/`externalUrl`; rows that disappeared
  from the source are removed. Each run commits in one cross-store transaction
  and records `lastSyncAt`/`lastError`/`lastCount` on the source.
- Every synced task renders an external-link button (List, Kanban, Table and
  Gantt views) opening `externalUrl` in a new tab (`rel="noopener noreferrer"`).
- Deleting a source keeps its tasks: they are stripped of provenance fields and
  become ordinary local tasks.
- Requests use `fetch` with a 20-second abort timeout. A source whose API does
  not send CORS headers may be blocked by the browser; the error is shown on the
  source card (`badHeaders`, HTTP status, `notArray`, `timeout`, …) and stored in
  `lastError`, which also lights a red dot on the header Sync button.

## Architecture

- `index.js` — Host half, intentionally empty (`apply() {}`); the plugin is
  client-only.
- `client.js` — the whole plugin in one shipped artifact: slot registration, React
  UI, IndexedDB store, bilingual dictionary.
- The sidebar icon row registers in the root `sidebar.panellist` slot with
  `id: 'dsh-vikunja'`; the full-page component registers in the root `main` keyed
  slot with the same value as `key` (not `id`). The `main` entry is registered
  **before** the `panellist` row, because the host hides sidebar rows whose target
  panel is not yet present.
- All cross-store writes (cascade deletes, empty trash, list merge, bucket moves)
  run inside a single `readwrite` IndexedDB transaction.
- IndexedDB open failures reset the cached connection promise (so a later retry can
  succeed), `onblocked` upgrades reject instead of hanging, store reloads catch errors
  into a visible error state with a Retry button, and every action method wraps writes
  in try/catch so failures surface in the panel instead of leaving the UI stuck.
- Styling uses only `.dvk-` prefixed classes and `--dsw-alias-*` theme tokens with
  hard fallbacks, plus `body[data-ds-dark-theme]` overrides, so light/dark mode
  follows the host automatically. No external UI package is imported; React comes
  from the host module table via `require('react')`.

## Limits and roadmap

- Data is per-browser-profile; there is no built-in export yet (external sync is
  pull-only and does not back up local-only tasks).
- Gantt has no dependency arrows or drag-to-reschedule; it is read-only besides the
  shared task editor.
- External sync requires the target API to be reachable from the DSH webview and
  to honor CORS; there is no Host-side request proxy yet.
- The agent has no tool access to these todos. A future version can add a Host half
  using `storage-domain` plus an agent tool sharing one service method.
