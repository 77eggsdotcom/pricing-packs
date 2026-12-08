# Budget handoff and monthly close

## Freeze the plan

Connect to 77eggs MCP and use `workspace_whoami` to select the intended organization. In Workbench, open the project's model and its comparison study, or get the saved model via `model_get`. Use a monthly timeline and one declared currency. Confirm which cost metric includes the activities and billing population Vantage will track. Record the scope, model revision, inputs, and reference rate sources.

Call `solve_create` with the approved study in `payload.evaluation`, one price variable with `range.step: "0.01"`, `payload.targets` for the decision metric, `payload.objective`, and `payload.require_all_cells: true`. For a minimum subscription price, use the price input as the objective with `direction: "min"` and a `gte` target. Match the target decimal to the metric's unit, such as `"70"` for a 70 percent unit or `"0.7"` for a 0–1 ratio. Inspect the result from `solve_get` and test the price and adjacent lattice point with those same assumptions. Use `evaluation_create` to retain the final run including the chosen price override or revision. Poll using `job_get` and inspect the run via `run_get`.

With informed approval and `baselines:approve`, call `baseline_approve` with `payload.run_id`, `payload.cell_id`, `payload.selection_rationale`, and `payload.acknowledged_issue_codes`. Take the actual cell ID and warning codes from the retained run. Save the returned baseline ID with the run and model IDs. Review the frozen baseline in Workbench before exporting. Canonical tools take `arguments.org_id` and `arguments.payload`, plus a unique 16–128 character `arguments.mutation_key` for mutations. Reuse a key only to retry the same mutation.

## Export monthly targets

Open **Launch Baseline → Exports & Vantage** or connect to `https://77eggs.com/mcp?surface=full` to discover the export tools. The Vantage adapter needs an existing configured Vantage destination connection. An authorized owner uses the **Vantage destination connections** controls under **Team & Billing → AI & MCP** to configure the limited destination credential. Keep provider and warehouse authentication local to those systems. The export accepts a connection ID and destination resource identifiers. It sends one approved cost metric to Vantage, in USD with inclusive period ends, and produces a forecast CSV and native launch capsule.

Call `export_prepare` with `exports:prepare`. Replace the example identifiers with the selected baseline and configured destination. Use the raw cost metric ID from the approved model.

```json
{
  "name": "export_prepare",
  "arguments": {
    "org_id": "org_example",
    "mutation_key": "prepare_vantage_budget_01",
    "payload": {
      "baseline_id": "baseline_example",
      "adapter_ref": "builtin.vantage@1.0.0",
      "connection_id": "connection_example",
      "mapping": {
        "cost_metric": "monthly_cost",
        "workspace_token": "workspace_example",
        "budget_name": "Approved hosting budget",
        "currency": "USD",
        "date_convention": "inclusive_end"
      }
    }
  }
}
```

Set `mapping.cost_report_token` when the budget should be scoped to a specific Vantage cost report. This and `mapping.workspace_token` are resource identifiers. Match the destination report's filters, adjustments, and time zone to the modeled population. Review the prepared plan's operations, losses, currency, and expiry. The mapping translates exclusive model ends to inclusive destination dates and rounds amounts to two places with half-even rounding.

After the authorized destination write is approved and with `exports:write`, call `export_commit` with `payload.export_id` and `payload.approval_hash` from that exact prepared plan. Monitor with `job_get` and `export_get`. Check the created budget and monthly amounts in Vantage. If the operation is uncertain or needs reconciliation, confirm the destination state before preparing a replacement. A duplicate budget write is possible if an unconfirmed delivery already succeeded.

## Close the month locally

Use a filtered monthly totals export in Vantage or a locally executed warehouse query that returns only aggregate rows. Use the same billing population, currency, dates, treatment of credits and taxes, and cost basis as the selected baseline metric. Record any known adjustments and keep only amounts approved for this model. Never read or transmit raw API keys, `.env` values, or itemized billing and customer records. [Vantage cost report exports](https://docs.vantage.sh/api)

Connect `mcp.vantage.sh` and `https://77eggs.com/mcp` in the same local coding agent to read monthly cost-report totals from Vantage MCP. Verify that the currency, period dates, and billing population match the approved baseline, then send only the bounded monthly totals to 77eggs with `actuals_record`. Keep Vantage read credentials in the local MCP connection and leave itemized billing data at the source.

Use `actuals_record` with `models:write`. Supply zero-based period indices from the baseline timeline and metric IDs from the pinned model. `periods[].driver_overrides` and `periods[].state_overrides` are optional observed values expressed in the declared input or quantity-node unit. State overrides carry balances or other reconciled values forward through lagged formulas. Record the intended set of closed periods in the entry. Leave unavailable observations out and flag the gap.

```json
{
  "name": "actuals_record",
  "arguments": {
    "org_id": "org_example",
    "baseline_id": "baseline_example",
    "title": "January close",
    "source_kind": "manual",
    "periods": [
      {
        "period_index": 0,
        "period_start": "2027-01-01",
        "metrics": { "monthly_cost": "2480.35" }
      }
    ],
    "notes": "Closed USD hosting cost for the budget's service filters."
  }
}
```

The date must match the selected period. Compare measured metrics and variance via `actuals_list` with `arguments.baseline_id` and the saved `arguments.actuals_id`. Choose that entry with `actuals_reforecast` and pass optional `arguments.forecast_overrides` for changed unlocked scalar or series inputs after the cutoff. Use decimal strings. The forecast carries reconciled state across the cutoff, uses approved pinned inputs where past drivers are missing, and keeps the measured metrics visible. Compare full-horizon rollups back to the approved baseline. Return the Workbench model and baseline, the Vantage budget, the actuals entry, and the drivers or missing observations that account for the updated outlook.
