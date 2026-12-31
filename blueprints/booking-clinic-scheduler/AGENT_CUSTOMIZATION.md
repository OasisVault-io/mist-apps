# Fork Juniper

Edit `COMPANY_CONFIG` in [App.tsx](App.tsx). Set the brand, currency and locale. Use distinct provider names and whole opening and closing hours within the day. Keep at least one provider. Custom fields such as `location` appear on client, service and appointment forms. The `week` and `print` features control the corresponding views.

## Prepare a schedule

1. After Start Fresh, add a client under **Clients** and a service under **Services**. Define duration in minutes, price and required deposit. The deposit is part of the price.
2. Use **New appointment** or an open hour on the desktop grid. Pick the client, service, provider, date and local time. The scheduler checks the loaded records for provider and client conflicts. Two people booking concurrently can still race. Refresh before booking on a busy shared schedule. Visits must fit within one calendar day.
3. Use **Check in**, **Complete**, **Cancel visit** or **Edit / reschedule**. Canceled visits free their time and appear below the schedule. Editing and saving one books it again. Review previous notes from the client profile.
4. Enter the cumulative amount collected in **Paid to date**. Completion counts the service price as earned revenue. It does not collect funds. Utilization divides booked, non-canceled minutes within opening hours by available provider minutes across the selected dates. Dates are clinic-local wall time without time-zone conversion.

## Records and privacy

The `clinic` and `clinic_demo` tables use `kind` values `client`, `service` and `visit`. Each visit references stable client and service UIDs and keeps a snapshot of names, duration and prices. Deleting directory entries leaves appointment history intact. Use fictional records for evaluation. Assess the deployment's access, retention and privacy requirements before storing patient data.

The viewer downloads a print-ready HTML file. Open it and print from the browser. Direct top-level rendering also supports the browser print dialog. The summary excludes visit notes and contact information. Full backups include both.

Google Calendar searches upcoming events, and Outlook Calendar lists upcoming events. Gmail and Outlook search messages. Stripe searches customers by email. Bind approved read-only parameters in the config. These actions create no external appointments, charges or emails.

Verify the day and week layouts, an overlapping booking, a reschedule and the printed balance. Follow the [local test steps](../README.md#local-verification).
