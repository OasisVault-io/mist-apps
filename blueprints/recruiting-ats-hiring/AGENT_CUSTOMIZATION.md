# Adapt recruiting to a hiring team

Start in [COMPANY_CONFIG](App.tsx). Set company, accent, locale, currency, the enabled views and read-only sources. Keep a requisition available before creating candidates. The four record kinds share the `hiring` table. Demo rows use `hiring_demo`.

A recruiting team that hires across offices could change the config to include

```tsx
customFields: {
  role: [["office", "Office|Oficina", ["Remote|Remoto", "Austin", "Monterrey"], true]],
  person: [
    ["portfolio", "Portfolio URL|URL del portafolio", "url", true],
    ["availability", "Available from|Disponible desde", "date", true],
  ],
  offer: [["signing", "Signing bonus|Bono de firma", "number", true]],
} as Record<string, Field[]>,
```

## Workflow

- A `role` records opening date, department, location, hiring manager and status. The requisition board groups by status. Closing a role is a separate decision from hiring one person.
- A `person` belongs to a role. Drag a card or edit its stage. On phones select the stage count to show that column. Marking Hired supplies today's date, which can be edited. Moving the candidate back clears the hire date.
- Each `review` or `offer` belongs to a person. A scorecard averages three equally weighted scores from 1 to 5. Cards show the mean of completed scorecards. Adjust `rating`, `score` and the review fields together for a different rubric.
- Offers track level, base salary, bonus, equity, response deadline and status. Acceptance and the Hired stage are separate actions.

The funnel infers reach from the current stage and the order in `stages`. It assumes that candidates reached all earlier stages. Time to fill runs from opening to the earliest hire for each filled requisition, averaged once per requisition with a hire. For a different pipeline update `stages`, colors, icons, date rules, demo fixtures and tests together.

## Read-only sources

Use Gmail or Outlook for correspondence, Drive or SharePoint for files, Slack for discussion, and Company Brain for the interview rubric. Google Calendar accepts search text. Outlook Calendar lists the upcoming 30 days. Remove unused entries in `connectors`. No control schedules an interview or sends an offer.

See [shared setup and backup behavior](../README.md).
