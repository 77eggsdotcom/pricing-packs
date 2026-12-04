---
name: 77eggs-plus-vantage-finops
description: Turn 77eggs scenarios and cent-accurate pricing solves into an approved Vantage budget, then reforecast from locally prepared monthly actuals.
---

# Plan in 77eggs and monitor spend in Vantage

Use 77eggs for forward-looking margin, growth, and cloud-cost decisions. Use Vantage for spend visibility and budget tracking against the chosen plan.

1. Compare architectures or prices in the 77eggs model. Use `solve_create` for a 1¢ price lattice and a stated cost or margin target. Check the binding constraint and confirm the adjacent-cent boundary before making a pricing claim.
2. Evaluate the selected assumptions with `evaluation_create`. Have an authorized reviewer inspect the retained run and choose a feasible cell. Call `baseline_approve` to pin the run, cell, model revision, and acknowledged warnings.
3. Export that baseline's monthly cost metric to Vantage using `builtin.vantage@1.0.0`. Over `https://77eggs.com/mcp?surface=full`, call `export_prepare`, review the exact operations and losses, and execute the approved plan with `export_commit`. In Workbench, open **Launch Baseline → Exports & Vantage** to prepare and approve the same export.
4. Each close, bring only the approved monthly totals back from Vantage or the warehouse. Collect the totals locally, reconcile their period, currency, and billing population to the baseline, then use `actuals_record` to record them. Never connect cloud billing credentials to 77eggs or read or upload raw billing records or keys.
5. Call `actuals_reforecast` for the recorded actuals and any approved future driver changes. Share the resulting variance and reforecast alongside the immutable baseline and saved Workbench review.

Read the [workflow guide](workflow-guide.md) for exact arguments, permissions, and recovery when Vantage's delivery outcome is uncertain.
