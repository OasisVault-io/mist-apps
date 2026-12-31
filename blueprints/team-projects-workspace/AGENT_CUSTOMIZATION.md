# Customize the workspace in one turn

Start at `COMPANY_CONFIG` in [App.tsx](App.tsx). Keep the component self-contained. Only the React and Lucide imports are needed. Keep the table names and logical references stable for existing installations.

| Setting               | How to change it                                                                                                                                                                                                                                                                         |
| --------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `workspace`, `accent` | Set the header name and a six-digit hex color with enough contrast against white. Verify the derived dark token too.                                                                                                                                                                     |
| `locale`              | Use `"auto"` for the Mist viewer locale, or `"en"` or `"es"` as the initial preference. Saved choices win. Translate any new interface text with `t(english, spanish)`. User-authored content keeps its original language.                                                               |
| `roster`              | Use at least one unique Mist display name. The first is the initial demo identity. The signed-in viewer is always included. Replace the sample illustrations in `Portrait` if desired. Additional names use initials. Changing the roster does not rename stored authors or assignments. |
| `columns`             | List the stages in order. The last starts as a completion column. The defaults apply to new projects. For an existing board use the column menu. Move cards out before deleting a column and keep at least one completion column.                                                        |
| `views`               | Toggle `board`, `list`, `calendar`, `messages`, `checkins`, `docs`. Keep at least one enabled. Keep the board enabled if users need column management.                                                                                                                                   |
| `demoOnFirstOpen`     | Set to `false` for a clean fork. To change the sample content, edit `samples()`. It uses dates relative to opening day.                                                                                                                                                                  |
| `connectors`          | Enable only the relevant read actions. Configure public identifiers here and keep credentials in Mist.                                                                                                                                                                                   |

## Shared schema

[manifest.json](manifest.json) lists the serialized fields. `window.mist.db.list` returns `records` with a database UUID `id`, integer `version` and a `data` object. Each object below has a unique string `key` for portable references. Every table except `projects` also has `project` pointing to `projects.key`. New logical keys sort by creation time. UUIDs and versions are excluded from backups.

| Table      | Additional fields and meaning                                                                                                                                                                                                                                         |
| ---------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `projects` | `title`, `icon`, `color`, `lead`, `status` (On Track, At Risk, Paused, Completed), `archived`, `demo`. Completion is derived from the fraction of cards in completed columns. Health is set separately.                                                               |
| `columns`  | `title`, numeric `position`, boolean `done`. Renaming a column preserves references.                                                                                                                                                                                  |
| `cards`    | `column` → column key, `title`, `description`, `assignees` and `tags` string arrays, `priority` (High, Medium, Low), `due` (local YYYY-MM-DD or empty), boolean `milestone`, `steps` array of objects with `title` and `done`, `cover` (empty, summit, bloom, waves). |
| `comments` | `author`, ISO `time`, `target` → card or post key, `parent` → comment key or empty, `body`, boolean `activity`. Card changes append separate activity rows. Deleting a comment promotes its replies.                                                                  |
| `posts`    | `author`, ISO `time`, `title`, `body`, boolean `pinned`. Decisions and announcements share the same thread model.                                                                                                                                                     |
| `checkins` | `author`, ISO `time`, `finished`, `next`, `blockers`. Each submission is an independent entry.                                                                                                                                                                        |
| `links`    | `card` → card key or empty for project-wide links, `title`, `url`, `documentId`, boolean `pinned`. Use an HTTP(S) URL or a Company Brain document ID.                                                                                                                 |

The app reads all pages using the SDK's 500-row page size. It batches inserts and sends `expectedVersion` on every update. Deletion has no version parameter. Single deletes check the current row first. Cascades compare the affected set and versions before removing dependents and then parents. Concurrent writes after those reads can still race. Activity, imports and cascades span multiple requests without an all-or-nothing guarantee. Large workspaces remain subject to Mist's row, byte and shared request quotas. After a quota or connection failure, refresh before retrying.

`window.mist.storage` stores `team-projects-v1` per viewer with `theme`, `locale`, `mine`, `view`, `person` and `project`. The company-scoped boolean `started` prevents automatic reseeding after cleanup. Initialize the workspace once before inviting a group. First-open seeding across concurrent clients is not transactional.

Version 1 JSON has `format: 1` and the seven table arrays. When adding fields, update the type, defaults, manifest, export/import validation and any required version migration together. Import validates the complete graph before submitting batches, regenerates all keys and resets demo flags.

## Sources and permissions

`window.mist.kb.search(query)` reads `sources` under the viewer's permissions. Only an explicit **Link** stores the title, source URL if present, and document ID. Internal documents without a URL are searched again by title and matched by ID when opened. An inaccessible or renamed reference may need to be linked again. Search excerpts stay in the viewer's session.

The optional hooks call `window.mist.connectors.query(name, action, params)` on demand. Review the returned link before sharing. Only linked references persist. There is no background polling or write-back.

| Connector    | Configuration                                                                                                                                                                                                                                                     |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Slack        | Enable `slack.search` for message permalinks. The shared title defaults to Slack.                                                                                                                                                                                 |
| Asana        | Set `workspace` in `asana.params` to the numeric workspace ID string. `my_tasks` reads the viewer's current tasks and requests `permalink_url`.                                                                                                                   |
| Notion       | Enable `notion.search` for page references. Check your provider's result shape in `lookup`.                                                                                                                                                                       |
| Google Drive | Enable `google_drive.search_files` for file names and `webViewLink`. Add a folder ID to narrow the search.                                                                                                                                                        |
| SharePoint   | Enable `sharepoint.search_documents` for `webUrl`. Add a drive ID when the default drive is unsuitable.                                                                                                                                                           |
| GitHub       | Keep the reserved adapter disabled. This revision of the Mist Apps API lacks a GitHub read action. Paste repository, pull request or issue URLs into the vault. If support is added, match the approved action, parameters and response shape before enabling it. |

## Five one-turn fork requests

Copy a request below, substituting your team and brand details. Keep the signed-in identity, private preferences, version checks, demo controls and JSON round trip in each fork.

### Software Sprint Board

> Adapt this for the Atlas engineering team. Name it Atlas Sprints, use #23579e and English. Set the roster to Lina Ruiz, Max Chen and Ali Shah. Use Backlog, Ready, Building, Code review, QA, Shipped. Enable all views. Seed a sprint with a release milestone, a regression checklist, and API, Web and Infra tags. Use the link vault for issue and pull request URLs. Verify that QA still counts as open and Shipped completes the task.

### Marketing Content Studio

> Create Estudio Norte with #923456 and Spanish. Use Ana Sol, Luz Vega and Tom Reyes. Set columns to Ideas, Brief, Producción, Aprobación, Publicado. Put Calendar first, keep Board, List, Messages and Docs, and hide Check-ins. Seed a launch campaign with blog, social and email deliverables, publication dates and a pinned editorial decision. Verify the campaign in the mobile agenda.

### Client Delivery Portal

> Make a dedicated Northstar delivery app for one client team. Use #315a72, auto locale and the roster Bea Hall and Ren Ortiz. Use Intake, In progress, Client review, Accepted. Keep Board, List, Calendar, Messages and Docs. Disable demo seeding. Use a separate Mist App for each client and leave sharing untouched. Check that export includes only the current app's work.

### Construction and operations milestones

> Build Campo Ops for José Díaz, Ada Lin and Kim Bell. Use #885416 and Spanish. Configure Por programar, En obra, Inspección, Correcciones, Entregado. Enable all views. Seed an inspection milestone with a site checklist, a permit link placeholder and a blocked check-in. Make Calendar the first view. Test a date change and moving a card back from inspection on a phone.

### Executive OKRs

> Create Meridian OKRs with #345647, English and the roster Jae Lee, Olivia King and Sara Khan. Use Proposed, Committed, Measuring, Achieved. Put List first, enable Board, Calendar, Messages and Check-ins, and hide Docs. Model each objective as a project and its measurable key results as cards. Put targets in descriptions and quarter-end reviews on the calendar. Keep the health pill independent of task completion. Verify the priority grouping and a weekly check-in.
