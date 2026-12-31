# Team Projects Workspace

Plan a project with your team in a single Mist App. Move work across a board, sort the same cards in a list, or see dates and milestones on a calendar. Use the message board for decisions, check-ins for daily updates, and the vault for shared references.

![Desktop board with five columns, task owners, priority, dates and checklist progress](screenshots/board-desktop-light.png)

## Start a workspace

1. Open [App.tsx](App.tsx) and adjust `COMPANY_CONFIG`. Choose a workspace name, team display names, accent, locale, views and columns. Set `demoOnFirstOpen` to `false` for an empty installation.
2. Use the file as a single `react_tsx` entry in a Mist App with signed-in company members. Mist supplies React, Lucide, fonts and the SDK. [manifest.json](manifest.json) describes the starter and its data model. No secrets, external scripts or separate frontend build are required.
3. Open **Projects → New project**. Choose an icon, color, lead and health status. Use the ellipsis next to the project title to edit or archive it. Archived projects can be restored or permanently removed in **Projects**.

**Use a dedicated Mist App for each sharing boundary.** All seven tables belong to that app. Every project uses the same shared data access. Project leads, assignees, filters, display names and archived status do not grant or restrict access. Anonymous links cannot read the database or Company Brain.

## Work together

- **Board** supports dragging between columns and a two-arrow move picker on every card. Click the plus in a column for a quick entry or use **New card** for the full form. On phones, swipe the column tabs and pick a lane. The project tabs scroll independently.
- **Card details** hold owners, tags, priority, a due date, an optional milestone flag, subtasks, linked sources, replies and activity. Use **Edit card** for the main fields. Descriptions support `**bold**`, `_italics_`, inline code and line breaks. Checklist edits and comments save individually.
- **List** groups by column or priority. Sort by due date, title or priority. The circle toggles completion. **My tasks**, text search and filters work across task views.
- **Calendar** switches between month and week. Flagged cards mark milestones. Narrow screens show an agenda. The undated section keeps unscheduled work reachable.
- **Message board** supports pinned announcements and threaded replies. **Check-ins** records completed work, next steps and blockers. **Docs & links** includes references from cards and the project. Linking a search result shares its title and reference with the team. Each viewer still needs access to the source.
- **Refresh** reads the latest shared rows. The timestamp shows the last successful sync or change. If someone else changed the same row, copy any unsaved text, close the editor, refresh and review the change before retrying. The profile uses the Mist display name. With an empty display name the demo teammate picker is available.
- **Workspace settings** includes the language switch on phones. The theme toggle also updates the Mist runtime. Theme, language, view, project, demo identity and **My tasks** are private preferences.

## Demo and backups

The first empty launch can create three shared sample projects. **Workspace settings → Clear Demo Data / Start Fresh** removes the named demo projects, including all their edits, for everyone in one click. Use **Export JSON** first if any work should be kept. Projects you created separately survive. **Reload Demo Data** adds a new sample set when no demo projects remain.

Export reads a fresh snapshot including archived projects and attachments. Protect this file like the shared workspace. **Import JSON** checks the format and relationships, then adds independent copies with new IDs. Imported projects lose the demo flag, so a later demo cleanup leaves them intact. Preferences and personal Company Brain excerpts are excluded. Multi-table changes use individual SDK requests. If interrupted, refresh and inspect what completed before repeating an import or cleanup.

See [AGENT_CUSTOMIZATION.md](AGENT_CUSTOMIZATION.md) for the schema, connector setup and five ready-to-use fork requests.

## Local verification in the Mist repository

Use the repository's locked dependencies and installed Playwright Chromium. From the repository root run

```sh
pnpm --dir apps/sandbox-worker run build
pnpm --dir apps/sandbox-worker run test
pnpm --dir apps/sandbox-worker exec tsc -p ../../examples/mist-apps/team-projects-workspace/tsconfig.json
apps/dashboard/node_modules/.bin/vitest run --globals --no-cache apps/sandbox-worker/test/team-projects-workspace.spec.ts
```

The worker build regenerates its manifest. Format it with the repository's oxfmt configuration before checking the diff. The worker's regular Node test glob excludes `.spec.ts`. The separate Vitest command reuses the dashboard's test tools. It compiles the entry through the API compiler, loads the real worker shell and SDK in Chromium, and intercepts every browser request with local fixtures. It needs no account or network access. Prefix the Vitest command with `UPDATE_SCREENSHOTS=1` to replace the seven PNGs. A fixed browser clock keeps the sample deadlines reproducible.

## Screenshots

[Dark board](screenshots/board-desktop-dark.png) · [Card details](screenshots/card-detail-desktop.png) · [Message board](screenshots/basecamp-hub-desktop.png) · [Calendar](screenshots/calendar-desktop.png)

<img src="screenshots/board-mobile-light.png" width="300" alt="Light board on a phone"> <img src="screenshots/board-mobile-dark.png" width="300" alt="Dark board on a phone">
