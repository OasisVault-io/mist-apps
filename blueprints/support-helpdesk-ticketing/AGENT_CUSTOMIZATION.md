# Fork Relay Desk

Edit `COMPANY_CONFIG` in [App.tsx](App.tsx). Set the workspace name, accent, locale, order currency and agent roster. The sample account number lives at `custom.account`. Keep `tickets` for team data and `tickets_demo` for examples.

## Set service targets

- Set `replyMinutes` and `resolutionMinutes` in urgent, high, normal, low order. Deadlines count elapsed minutes from ticket creation, including nights and weekends. The first logged agent reply switches the live clock to the resolution target. Internal notes and customer messages leave first response pending. The clock warns during the final 30 minutes.
- In **Filters**, sort by SLA to focus on the earliest deadlines. The inbox shows active breaches. The average first response uses tickets with an agent reply. Satisfaction averages recorded 1–5 ratings and skips unrated tickets. Reopening clears the resolution and score while retaining the conversation.
- Add paired English and Spanish macro names and bodies. Disable `macros` or `analytics` to hide those controls. For custom priorities, update the editor, both target arrays, color mapping, validation and sample data together.
- Each ticket keeps its conversation in one version-checked row. If a deployment regularly reaches Mist's per-record size limit, move messages into a related table before onboarding that history.

## Look up answers

Use **Company Brain** in the selected conversation. Review the initial subject, search, and insert a relevant excerpt into the draft. Check that any internal information is suitable for the customer. Gmail, Outlook, Slack and Notion use read-only search. Shopify looks up orders using its order query, and Stripe looks up customers by email. Changing the source clears the search text so ticket content is not forwarded automatically.

**Log reply** stores a reply in the conversation. Delivery through an external channel is separate. Internal notes remain part of the full JSON export.

Verify by filtering a priority and agent, applying a macro, logging a reply, resolving, entering a rating and reopening the ticket. Follow the [local test steps](../README.md#local-verification).
