import { add, compare, formatDecimal, negate, parseDecimal } from './decimal.mjs';
import { canonicalJson, evaluatePeriods, hashPack, validatePack } from './engine.mjs';
import { boundedText, integer, isoDate, shape, values } from './schema.mjs';

function changedFields(before, after) {
  const fields = [...new Set([...Object.keys(before), ...Object.keys(after)])].sort();
  return Object.fromEntries(fields.flatMap(key => {
    const previous = Object.hasOwn(before, key) ? before[key] ?? null : null;
    const next = Object.hasOwn(after, key) ? after[key] ?? null : null;
    return canonicalJson(previous) === canonicalJson(next) ? [] : [[key, { before: previous, after: next }]];
  }));
}

function setDifference(left, right) {
  const excluded = new Set(right);
  return [...new Set(left)].filter(item => !excluded.has(item)).sort();
}

function compareCollections(before, after) {
  const beforeIds = Object.keys(before);
  const afterIds = Object.keys(after);
  const changed = [];
  for (const id of beforeIds.sort()) {
    if (!Object.hasOwn(after, id)) continue;
    const fields = changedFields(before[id], after[id]);
    if (Object.keys(fields).length > 0) changed.push({ id, ...fields });
  }
  return { added: setDifference(afterIds, beforeIds), removed: setDifference(beforeIds, afterIds), changed };
}

function unitDefinition(fragment, id) {
  const { dimension, scale } = fragment.units[id];
  return { dimension, scale };
}

function inputsForDiff(fragment) {
  return Object.fromEntries(Object.entries(fragment.inputs).map(([id, input]) => [id, {
    ...input,
    ...(input.candidate_ids ? { candidate_ids: [...input.candidate_ids].sort() } : {}),
    unit_definition: unitDefinition(fragment, input.unit),
  }]));
}

function nodesForDiff(fragment) {
  return Object.fromEntries(Object.entries(fragment.nodes).map(([id, node]) => [id, {
    ...node, unit_definition: unitDefinition(fragment, node.unit),
  }]));
}

function outputsForDiff(fragment) {
  return Object.fromEntries(Object.entries(fragment.output_ports).map(([port, node_id]) => {
    const { title, unit, value_type } = fragment.nodes[node_id];
    return [port, { node_id, title, unit, value_type, unit_definition: unitDefinition(fragment, unit) }];
  }));
}

function breaksInput(change) {
  const { default: defaultValue, minimum, maximum, unit, unit_definition, locked, candidate_ids } = change;
  if (unit || unit_definition || candidate_ids || locked?.after === true || defaultValue?.after === null) return true;
  if (minimum?.after != null && (minimum.before === null || compare(parseDecimal(minimum.after), parseDecimal(minimum.before)) > 0)) return true;
  return maximum?.after != null && (maximum.before === null || compare(parseDecimal(maximum.after), parseDecimal(maximum.before)) < 0);
}

function metadata({ fragment, source_references, ...fields }) {
  return fields;
}

function tryEvaluate(pack, inputs, months, path, start) {
  try {
    return { outputs: evaluatePeriods(pack, inputs, months, path, start) };
  } catch (error) {
    return { error: error instanceof Error ? error.message : String(error) };
  }
}

function sampleDifferences(samples, before, after, incompatible) {
  values(samples, 'diff options.samples', (sample, path) => {
    shape(sample, path, [], ['id', 'description', 'inputs', 'months', 'start']);
    if (sample.id !== undefined) boundedText(sample.id, path + '.id', 96);
    if (sample.description !== undefined) boundedText(sample.description, path + '.description');
    if (sample.months !== undefined) integer(sample.months, path + '.months', 1, 366);
    if (sample.start !== undefined) isoDate(sample.start, path + '.start');
  });
  return samples.map(({ id, description, inputs = {}, months = 1, start }, index) => {
    const sampleId = id ?? `sample-${index + 1}`;
    const previous = tryEvaluate(before, inputs, months, `before (${sampleId})`, start);
    const next = tryEvaluate(after, inputs, months, `after (${sampleId})`, start);
    const sample = {
      id: sampleId, ...(description === undefined ? {} : { description }), inputs, months,
      ...(start === undefined ? {} : { start }),
    };
    if (!previous.outputs || !next.outputs) return { ...sample, before: previous, after: next };
    const periods = previous.outputs.map((beforePorts, month) => {
      const afterPorts = next.outputs[month];
      const ports = [...new Set([...Object.keys(beforePorts), ...Object.keys(afterPorts)])].sort();
      return Object.fromEntries(ports.map(port => {
        const before = Object.hasOwn(beforePorts, port) ? beforePorts[port] : null;
        const after = Object.hasOwn(afterPorts, port) ? afterPorts[port] : null;
        const result = { before, after };
        if (typeof before === 'string' && typeof after === 'string' && !incompatible.has(port)) {
          result.delta = formatDecimal(add(parseDecimal(after), negate(parseDecimal(before))));
        }
        return [port, result];
      }));
    });
    return { ...sample, periods };
  });
}

export function diffPacks(beforeDoc, afterDoc, options = {}) {
  const before = validatePack(beforeDoc, 'before pack');
  const after = validatePack(afterDoc, 'after pack');
  shape(options, 'diff options', [], ['samples']);
  const metadata_changes = {
    ...changedFields(metadata(before), metadata(after)),
    source_references: {
      added: setDifference(after.source_references, before.source_references),
      removed: setDifference(before.source_references, after.source_references),
    },
  };
  const afterInputs = inputsForDiff(after.fragment);
  const input_changes = compareCollections(inputsForDiff(before.fragment), afterInputs);
  const node_changes = compareCollections(nodesForDiff(before.fragment), nodesForDiff(after.fragment));
  const output_port_changes = compareCollections(outputsForDiff(before.fragment), outputsForDiff(after.fragment));
  const incompatible = new Set(output_port_changes.changed.filter(change => change.unit || change.unit_definition || change.value_type).map(change => change.id));
  const has_breaking_changes = Boolean(metadata_changes.name || metadata_changes.publisher
    || input_changes.removed.length || input_changes.added.some(id => afterInputs[id].default === null) || input_changes.changed.some(breaksInput)
    || output_port_changes.removed.length || incompatible.size || output_port_changes.changed.some(change => change.node_id));
  return {
    metadata_changes, input_changes, node_changes, output_port_changes,
    hash_before: hashPack(before), hash_after: hashPack(after), has_breaking_changes,
    samples: sampleDifferences(options.samples === undefined ? [] : options.samples, before, after, incompatible),
  };
}
