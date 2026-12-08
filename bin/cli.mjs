#!/usr/bin/env node
import assert from 'node:assert/strict';
import { diffPacks, evaluatePack, getPack, getStack, listPacks } from '../src/index.mjs';
import { formatValidationSummary, validateCatalog } from '../src/engine.mjs';
import { formatFormula } from '../src/formula.mjs';
import { readJson } from '../src/json.mjs';

const evalUsage = 'eval <slug-or-name> [--<input>=<value> ...] [--months=N] [--start=YYYY-MM-DD] [--json]';

const usage = `Usage: 77eggs-pricing-packs <command>

  list [--json]
  ${evalUsage}
  diff <before.json> <after.json> [--json]
  stack <preset-id> [--json]
  validate

Pass decimal strings as input values. Use comma-separated values for one input per month.
Evaluation starts on the first day of the current UTC month unless --start is supplied.`;

function parseArgs(args, acceptsInputs) {
  const positionals = [];
  const values = new Map();
  let json = false;
  for (let index = 0; index < args.length; index += 1) {
    const arg = args[index];
    if (arg === '--') {
      positionals.push(...args.slice(index + 1));
      break;
    }
    if (!arg.startsWith('--')) {
      positionals.push(arg);
      continue;
    }
    if (arg === '--json') {
      assert(!json, 'Specify --json only once');
      json = true;
      continue;
    }
    const equals = arg.indexOf('=');
    const key = equals === -1 ? arg.slice(2) : arg.slice(2, equals);
    assert(acceptsInputs && key !== 'json' && /^[a-z][a-z0-9_.-]*$/.test(key), `Unknown option ${arg}`);
    assert(!values.has(key), `Specify --${key} only once`);
    const value = equals === -1 ? args[++index] : arg.slice(equals + 1);
    assert(value && (equals !== -1 || !value.startsWith('--')), `--${key} requires a value`);
    values.set(key, value);
  }
  return { positionals, values, json };
}

function printList(packs) {
  return packs.map(pack => {
    const ports = Object.entries(pack.output_ports).map(([port, info]) => info.value_type === 'boolean' ? `${port} (boolean)` : `${port} (${info.unit})`);
    return `${pack.slug}  v${pack.version}\n${pack.description}\nOutputs  ${ports.join(', ')}`;
  }).join('\n\n');
}

function printEvaluation(pack, result) {
  const lines = [`${result.pack}  v${result.version}  ${result.package_hash}`];
  for (const [index, output] of result.outputs.entries()) {
    if (result.months > 1) lines.push('', `Month ${index + 1}`);
    const ports = ['monthly_cost', ...Object.keys(output).filter(port => port !== 'monthly_cost')];
    for (const port of ports) {
      const value = output[port];
      const node = pack.fragment.nodes[pack.fragment.output_ports[port]];
      const unit = typeof value === 'boolean' ? '' : ' ' + pack.fragment.units[node.unit].label;
      lines.push(`${port}  ${value}${unit}`);
    }
  }
  return lines.join('\n');
}

function printDiff(report, before, after) {
  const lines = [
    `${before.name}  v${before.version}  ${report.hash_before}`,
    `${after.name}  v${after.version}  ${report.hash_after}`,
    `Breaking changes  ${report.has_breaking_changes ? 'yes' : 'no'}`,
  ];
  const show = (field, value) => field === 'expression' ? formatFormula(value) : JSON.stringify(value);
  const changed = (field, { before, after }) => `${field}  ${show(field, before)} → ${show(field, after)}`;
  const { source_references, ...metadata } = report.metadata_changes;
  lines.push('', 'Metadata');
  for (const [field, change] of Object.entries(metadata)) lines.push(`  ${changed(field, change)}`);
  for (const item of source_references.added) lines.push(`  + source ${item}`);
  for (const item of source_references.removed) lines.push(`  - source ${item}`);
  for (const [title, collection] of [['Inputs', report.input_changes], ['Nodes', report.node_changes], ['Output ports', report.output_port_changes]]) {
    const { added, removed, changed: edits } = collection;
    lines.push('', `${title}  +${added.length}  -${removed.length}  ~${edits.length}`);
    for (const id of added) lines.push(`  + ${id}`);
    for (const id of removed) lines.push(`  - ${id}`);
    for (const { id, ...fields } of edits) {
      lines.push(`  ~ ${id}`);
      for (const [field, change] of Object.entries(fields)) lines.push(`    ${changed(field, change)}`);
    }
  }
  return lines.join('\n');
}

function printStack(preset) {
  const lines = [`${preset.title}  ${preset.id}`, preset.description, '', 'Component packs'];
  for (const component of preset.packs) {
    lines.push(`  ${component.name}  ${component.calculator_url}`);
    for (const [input, binding] of Object.entries(component.shared_input_bindings ?? {})) {
      lines.push(`    ${component.namespace}.${input} → ${binding}`);
    }
  }
  const shared = Object.entries(preset.shared_inputs ?? {});
  if (shared.length) {
    lines.push('', 'Shared inputs');
    for (const [id, contract] of shared) {
      lines.push(`  ${id}  ${contract.definition} Default ${contract.default?.value ?? 'required'} ${contract.unit}.`);
    }
  }
  lines.push('', `Stack presets  ${preset.stacks_url}`);
  return lines.join('\n');
}

function main([command, ...args]) {
  if (command === undefined || command === '--help' || command === '-h' || args.includes('--help')) {
    console.log(usage);
    return;
  }
  const { positionals, values, json } = parseArgs(args, command === 'eval');
  const print = (data, format) => console.log(json ? JSON.stringify(data, null, 2) : format(data));
  switch (command) {
    case 'list':
      assert(positionals.length === 0, 'Usage: 77eggs-pricing-packs list [--json]');
      print(listPacks(), printList);
      return;
    case 'eval': {
      assert(positionals.length === 1, `Usage: 77eggs-pricing-packs ${evalUsage}`);
      const [name] = positionals;
      const pack = getPack(name);
      assert(pack, `Unknown pricing pack ${JSON.stringify(name)}`);
      const months = values.get('months') ?? '1';
      const start = values.get('start');
      assert(/^[1-9][0-9]*$/.test(months), '--months must be an integer from 1 to 366');
      values.delete('months');
      values.delete('start');
      const inputs = Object.fromEntries([...values].map(([key, value]) => [key, value.includes(',') ? value.split(',') : value]));
      print(evaluatePack(pack, inputs, { months: Number(months), ...(start ? { start } : {}) }), result => printEvaluation(pack, result));
      return;
    }
    case 'diff': {
      assert(positionals.length === 2, 'Usage: 77eggs-pricing-packs diff <before.json> <after.json> [--json]');
      const [before, after] = positionals.map(path => readJson(path));
      print(diffPacks(before, after), report => printDiff(report, before, after));
      return;
    }
    case 'stack': {
      assert(positionals.length === 1, 'Usage: 77eggs-pricing-packs stack <preset-id> [--json]');
      const [id] = positionals;
      const preset = getStack(id);
      assert(preset, `Unknown stack preset ${JSON.stringify(id)}`);
      print({
        ...preset,
        stacks_url: 'https://77eggs.com/packs?tab=stacks',
        packs: preset.packs.map(pack => ({ ...pack, calculator_url: `https://77eggs.com/packs/${pack.name}` })),
      }, printStack);
      return;
    }
    case 'validate':
      assert(positionals.length === 0 && !json, 'Usage: 77eggs-pricing-packs validate');
      console.log(formatValidationSummary(validateCatalog()));
      return;
    default: throw new Error(`Unknown command ${JSON.stringify(command)}. Run 77eggs-pricing-packs --help.`);
  }
}

try {
  main(process.argv.slice(2));
} catch (error) {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
}
