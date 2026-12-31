# Fork Vector Freight

Start with `COMPANY_CONFIG` in [App.tsx](App.tsx). Set the brand, language, currency for freight costs, and custom field labels. The sample `order` field is stored in `custom.order`. Turn off `warehouse` for a dispatch-only fork or `clientTracking` to hide the downloadable customer view.

## Configure the operation

- Keep `freight` for business records and reserve `freight_demo` for samples. The `kind` discriminator separates shipments from inventory movements.
- Match the order of `labels`, `colors` and the persisted status indices. In transit, customs, out for delivery, delivered and delayed are indices 0–4. Preserve these numbers when localizing. Update validation, demo records, delivery calculations and exceptions together if changing the lifecycle.
- Each status change appends a timestamped milestone. Delivery performance compares the final delivery event with ETA for shipments currently delivered. **Carrier performance** compares all carriers and selects a carrier to filter the board. Use the unit field for a vehicle, trailer or container.
- Record inbound stock as positive units and dispatches as negative units. A bin balance sums all movements for the SKU and bin. Search narrows the visible log. Edit or delete a movement to correct the balance.
- The **Exceptions** tab lists delayed shipments. Use the editor for internal notes and **Escalate** to flag an issue. Changing the status clears the flag. Escalation is internal and sends no messages.

## Bind sources and share updates

Google Sheets accepts a spreadsheet ID or URL and defaults to `Shipments!A:K`. Excel accepts a share URL and defaults to worksheet `Shipments`. Set the range and worksheet in the connector bindings. Gmail, Outlook and Slack accept search terms. Odoo starts with read-only tool discovery. After inspecting the tool list, configure `query` with the selected `tool` and `arguments` in `params`.

Open a shipment and choose **Client tracking → Download tracking page**. The static HTML snapshot contains the brand, reference, route, carrier, ETA and status history. It omits costs, customer and unit fields, warehouse data, custom fields and exception notes. Review the file before sharing. Generate a fresh copy after changes.

Verify the fork by changing a shipment to delayed, escalating, checking its documents and confirming that only customer-facing milestones appear in the downloaded file. Follow the [local test steps](../README.md#local-verification).
