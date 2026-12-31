# Adapt marketing to a growth team

Edit [COMPANY_CONFIG](App.tsx) for the company, currency, locale, accent, channels, views and integrations. The `marketing` table stores campaigns, daily results and creatives. Demo rows use `marketing_demo`.

For a team reporting by region and asset type, add

```tsx
customFields: {
  campaign: [
    ["utm", "UTM campaign|Campaña UTM", "text", true],
    ["region", "Region|Región", ["LATAM", "EMEA", "APAC"], true],
  ],
  content: [["format", "Format|Formato", ["Video", "Image|Imagen", "Copy|Texto"], true]],
} as Record<string, Field[]>,
```

## Measurement

1. Create a `campaign` with a lifetime budget and channel. Add a `result` for each ad set and day. Use one attribution convention across channels and avoid entering a campaign total alongside its component ad sets.
2. The dashboard uses the selected trailing period including today. Changes compare with the previous equal period. The trend selector switches between spend and revenue, ROAS, CAC and CPL. Each ratio uses sums. ROAS divides attributed revenue by spend, CAC divides spend by new customers and CPL divides spend by leads. An undefined ratio displays a dash.
3. Budget used compares lifetime spend with the total budget. The simulator transfers a share of remaining budget between campaigns and estimates revenue change as the transfer times the difference in historical ROAS. It leaves stored budgets unchanged. Use campaign editing to record a decision.
4. A `content` record belongs to a campaign. Pick a date to create a creative or open one to reschedule. The approval queue advances Draft → In Review → Approved → Published. Published records a workflow state. No post is sent externally.

## Read-only sources

The Mist Apps registry in this checkout exposes Google Sheets. To view an existing Meta Ads or Google Analytics report, provide its spreadsheet ID or URL and use a worksheet named `Meta Ads` or `Google Analytics`. Edit the configured A1 ranges to match the customer's workbook. These bindings read reports maintained in Sheets. They provide no direct connection to Meta or Google Analytics.

Shopify accepts an order query, Notion accepts a search phrase, Asana takes a workspace ID, and TikTok Ads lists advertisers. Results stay in the viewer's dialog. For automatic ingestion, first decide how to map dates, currency, attribution and duplicate rows. The existing dashboard uses saved results.

See [shared setup and backup behavior](../README.md).
