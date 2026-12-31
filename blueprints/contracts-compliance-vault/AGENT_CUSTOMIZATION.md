# Adapt contracts to a procurement team

Set the organization, locale, accent, currency, views and data sources in [COMPANY_CONFIG](App.tsx). The `contracts` table stores the directory and checklist. Sample data uses `contracts_demo`.

For procurement reviews, add

```tsx
customFields: {
  vendor: [["risk", "Risk tier|Nivel de riesgo", ["Low|Bajo", "Medium|Medio", "High|Alto"], true]],
  contract: [
    ["costCenter", "Cost center|Centro de costos", "text", true],
    ["po", "Purchase order|Orden de compra", "text", true],
  ],
  task: [["evidence", "Evidence URL|URL de evidencia", "url", true]],
} as Record<string, Field[]>,
```

## Workflow and dates

- Create a `vendor`, then a `contract`. Enter annualized spend in the configured currency. For a monthly fee, multiply by 12 before entering it.
- Route the draft through Redline and Legal review. Record proposed changes and decisions in the notes. Approve or reject in the editor. An approved contract can then be marked Active. The assigned reviewer is a tracking field. Access control comes from Mist workspace permissions. The app provides no signatures or immutable approval history.
- The annual commitment sums Active contracts whose effective dates include today. The radar includes term ends from today through the selected day, inclusive. Select a period card to filter the directory below. The segmented bar represents annual spend by renewal type.
- Give notice by is the term end minus the contractual notice period in calendar days. A past notice date appears in red. A zero-day notice period displays a dash. Update the term when a renewal is confirmed.
- Each `task` belongs to a contract and has an owner and due date. Toggle completion on the radar or checklist. Open the row to record evidence or reassign ownership.

## Read-only sources

Use **Search policies** to search Company Brain as the current viewer. Drive and SharePoint search files. Gmail, Outlook and Slack search correspondence. For Dropbox, load the available tools first. The default query uses the `Search` tool with a `query` argument. Match both values to the read tool and input schema returned by the connected account.

See [shared setup and backup behavior](../README.md).
