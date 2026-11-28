# dsh-vikunja

A DeepSeek Harness (DSH) plugin that adds a personal todo workbench modeled on
[Vikunja](https://vikunja.io/)'s project view, but fully local: no server, no
deployment, data persists in the browser's IndexedDB.

## Features

One task collection with no visible "list" concept; the header has Labels/Trash
entries and a switcher over four views of the same tasks:

- **List** — quick add, search, status/label filters, inline editing.
- **Gantt** — day-column timeline (14/30/60/90 days) with weekend/today markers and
  priority-colored bars; undated tasks listed below the chart.
- **Table** — dense configurable table; double-click a row to edit.
- **Kanban** — bucket columns with drag-and-drop; moving a card to Done completes
  the task. Columns can be added, renamed and deleted. Tasks without a valid
  column land in a locked Unassigned column instead of disappearing.

Plus **Labels** (colored, with usage counts) and **Trash** (restore or purge tasks
and labels, empty in one transaction, with a count badge). Bilingual UI
(Chinese/English) follows the host language.

### External sync

The header **Sync** entry manages any number of external REST/JSON pull sources:
configurable URL, headers, JSON dot-path field mapping (external id, title,
content/notes, start/end dates, status, external link), done-status keywords, and
a sync interval (manual / 5 / 15 / 30 / 60 minutes). **Sync now** runs immediately
and **Test connection** validates without writing. Pull-only — nothing is ever
written back. Synced tasks carry an external-link button in every view; removing a
source keeps the tasks as local ones. See [docs/DETAIL.md](docs/DETAIL.md) for the
CORS caveat and full semantics.

## Install

In DSH, open the plugin manager and add this folder as a local bundle, or with the
management tool:

```
plugin_manager(install_bundle, target="<absolute path to this folder>")
```

Then reload/restart DSH. A checklist icon appears in the left sidebar; click it to
open the full-page workbench.

## Layout

```
dsh-vikunja/
├── package.json        # bundle manifest (dsh.bundle.patch + dsh.client)
├── cordis.patch.yml    # profile patch inserted at install time
├── index.js            # Host half (empty on purpose; client-only)
├── client.js           # sidebar entry, main panel, React UI, IndexedDB store, sync engine
├── locale/en.json      # plugin-manager metadata (English)
├── locale/zh.json      # 插件元数据（中文）
├── icon.svg            # sidebar icon
└── docs/DETAIL.md      # behavior, storage, limits
```

## Requirements

- DSH 0.2.2+ with the Web GUI client plugins (`slots`, `layout`, `locale`).
- A browser/Electron profile with IndexedDB enabled (default).

## License

MIT
