import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { catalogRoot, getPack, readCatalogJson, readManifest, readManifestPack, readStackPresets } from './catalog.mjs';
import { canonicalJson, hashPack } from './json.mjs';
import { add, aggregate, compare, divide, formatDecimal, integerRound, multiply, negate, parseDecimal, zero } from './decimal.mjs';
import { boundedText, inputBounds, integer, integerSelectorIds, isoCalendarDay, isoDate, member, record, shape, slugPattern, validatePack, values } from './schema.mjs';

export { canonicalJson, hashPack, validatePack };

const fromBase = (value, scale) => scale.coefficient === 1n && scale.scale === 0 ? value : divide(value, scale);

export function monthPeriodInfo(startIso, index) {
  const [year, month, day] = startIso.split('-').map(Number);
  const initial = new Date(Date.UTC(year, month - 1, day));
  const period = index === 0 ? initial : new Date(Date.UTC(initial.getUTCFullYear(), initial.getUTCMonth() + index, 1));
  const end = Date.UTC(period.getUTCFullYear(), period.getUTCMonth() + 1, 1);
  return { period_start: period.toISOString().slice(0, 10), days: (end - period.getTime()) / 86_400_000 };
}

function currentUtcMonthStart() {
  return `${new Date().toISOString().slice(0, 7)}-01`;
}

function evaluateRateSchedule({ entries, prorate }, periodStart, periodDays, scale, path) {
  const startDay = isoCalendarDay(periodStart);
  assert(startDay !== undefined, `${path} requires a valid period start. Received ${periodStart}.`);
  let active = entries[0];
  let index = 0;
  for (; index < entries.length && entries[index].effective_from <= periodStart; index++) active = entries[index];

  const rate = () => parseDecimal(active.value, path + '.value');
  if (prorate === 'none' || periodDays <= 1 || index === entries.length) return multiply(rate(), scale);

  const endDay = startDay + periodDays;
  let segmentStart = startDay;
  let weightedSum = zero;
  // Match the 77eggs engine's rounding order, including a first effective date inside the period.
  for (; index < entries.length; index++) {
    const entry = entries[index];
    const boundary = isoCalendarDay(entry.effective_from);
    if (boundary >= endDay) break;
    weightedSum = add(weightedSum, multiply(parseDecimal(String(boundary - segmentStart), path + '.segment_days'), rate()));
    segmentStart = boundary;
    active = entry;
  }
  if (segmentStart === startDay) return multiply(rate(), scale);

  weightedSum = add(weightedSum, multiply(parseDecimal(String(endDay - segmentStart), path + '.segment_days'), rate()));
  const avgDisplay = divide(weightedSum, parseDecimal(String(periodDays), path + '.period_days'));
  return multiply(avgDisplay, scale);
}

function evaluateCharge(expression, evaluate, scale) {
  const { quantity, included, base, minimum, bands, mode } = expression;
  const net = add(evaluate(quantity), negate(evaluate(included)));
  const baseCharge = evaluate(base);
  const minimumCharge = evaluate(minimum);
  const billable = fromBase(aggregate('max', [zero, net]), scale);
  let variableCharge = zero;
  let lower = zero;
  for (const { up_to, rate } of bands) {
    const upper = up_to === null ? null : parseDecimal(up_to, 'charge band upper bound');
    const price = evaluate(rate);
    if (mode === 'volume') {
      if (upper !== null && compare(billable, upper) > 0) continue;
      variableCharge = multiply(multiply(billable, scale), price);
      break;
    }
    const end = upper === null ? billable : aggregate('min', [upper, billable]);
    const width = aggregate('max', [zero, add(end, negate(lower))]);
    variableCharge = add(variableCharge, multiply(multiply(width, scale), price));
    if (upper !== null) lower = upper;
  }
  return aggregate('max', [minimumCharge, add(baseCharge, variableCharge)]);
}

export function evaluatePeriods(pack, inputsById, months, path, start = '2026-12-01') {
  integer(months, path + '.months', 1, 366);
  isoDate(start, path + '.start');
  record(inputsById, path + '.inputs');
  const { units, inputs, nodes, output_ports } = pack.fragment;
  const selectors = integerSelectorIds(pack.fragment);
  const scales = Object.fromEntries(Object.entries(units).map(([id, unit]) => [id, parseDecimal(unit.scale, path + '.units.' + id)]));
  const history = [];
  const outputs = [];
  const scaled = (value, unit) => multiply(value, scales[unit]);

  const overrides = Object.create(null);
  for (const [id, value] of Object.entries(inputsById)) {
    const field = path + '.inputs.' + id;
    const contract = member(inputs, id, field);
    const checked = (raw, slot) => {
      const number = parseDecimal(raw, slot);
      inputBounds(contract, number, slot, selectors.has(id));
      assert(!contract.locked || raw === contract.default?.value, slot + ' cannot override a locked input');
      return scaled(number, contract.unit);
    };
    if (Array.isArray(value)) {
      assert(value.length === months, field + ' must contain exactly ' + months + ' monthly values');
      overrides[id] = Array.from(value, (item, index) => checked(item, field + '[' + index + ']'));
    } else overrides[id] = checked(value, field);
  }

  for (let index = 0; index < months; index += 1) {
    const { period_start: periodStart, days: periodDays } = monthPeriodInfo(start, index);
    const cache = new Map();
    const evaluateNode = id => {
      if (!cache.has(id)) cache.set(id, evaluate(nodes[id].expression));
      return cache.get(id);
    };
    const evaluate = expression => {
      const { op } = expression;
      switch (op) {
        case 'literal': return scaled(parseDecimal(expression.value, path + '.literal'), expression.unit);
        case 'year': return parseDecimal(periodStart.slice(0, 4), path + '.year');
        case 'rate_schedule': return evaluateRateSchedule(expression, periodStart, periodDays, scales[expression.unit], path + '.rate_schedule');
        case 'boolean': return expression.value;
        case 'input': {
          const id = expression.input_id;
          const override = overrides[id];
          if (override !== undefined) return Array.isArray(override) ? override[index] : override;
          const input = inputs[id];
          assert(input.default !== null, `${path}.inputs.${id} is required because it has no default`);
          return scaled(parseDecimal(input.default.value, path + '.inputs.' + id + '.default'), input.unit);
        }
        case 'ref': return evaluateNode(expression.node_id);
        case 'previous': {
          const { node_id, lag, initial } = expression;
          if (index < lag) return scaled(parseDecimal(initial.value, path + '.previous.initial.value'), initial.unit);
          return history[index - lag].get(node_id);
        }
        case 'if': return evaluate(evaluate(expression.condition) ? expression.then : expression.else);
        case 'and': return expression.args.every(evaluate);
        case 'or': return expression.args.some(evaluate);
        case 'not': return !evaluate(expression.arg);
        case 'add': return expression.args.map(evaluate).reduce(add);
        case 'multiply': return expression.args.map(evaluate).reduce(multiply);
        case 'min':
        case 'max': return aggregate(op, expression.args.map(evaluate));
        case 'negate': return negate(evaluate(expression.arg));
        case 'abs': {
          const value = evaluate(expression.arg);
          return value.coefficient < 0n ? negate(value) : value;
        }
        case 'ceil': return integerRound(evaluate(expression.arg), true);
        case 'floor': return integerRound(evaluate(expression.arg), false);
        case 'subtract': return add(evaluate(expression.left), negate(evaluate(expression.right)));
        case 'divide': return divide(evaluate(expression.left), evaluate(expression.right));
        case 'eq': {
          const left = evaluate(expression.left), right = evaluate(expression.right);
          return typeof left === 'boolean' ? left === right : compare(left, right) === 0;
        }
        case 'gt': return compare(evaluate(expression.left), evaluate(expression.right)) > 0;
        case 'gte': return compare(evaluate(expression.left), evaluate(expression.right)) >= 0;
        case 'lt': return compare(evaluate(expression.left), evaluate(expression.right)) < 0;
        case 'lte': return compare(evaluate(expression.left), evaluate(expression.right)) <= 0;
        case 'charge': return evaluateCharge(expression, evaluate, scales[expression.quantity_unit]);
        case 'window_aggregate': {
          const { node_id, kind, window } = expression;
          const start = window === undefined ? 0 : Math.max(0, index - window + 1);
          const terms = history.slice(start).map(period => period.get(node_id));
          return aggregate(kind, [...terms, evaluateNode(node_id)]);
        }
        default: throw new Error(path + ' has an unsupported operator ' + op);
      }
    };
    for (const id of Object.keys(nodes)) {
      try {
        evaluateNode(id);
      } catch (cause) {
        throw new Error(`${path} month ${index + 1}, node ${id}. ${cause.message}`, { cause });
      }
    }
    outputs.push(Object.fromEntries(Object.entries(output_ports).map(([port, id]) => {
      const value = cache.get(id);
      const scale = scales[nodes[id].unit];
      return [port, typeof value === 'boolean' ? value : formatDecimal(fromBase(value, scale))];
    })));
    history.push(cache);
  }
  return outputs;
}

export function evaluatePack(packOrSlug, inputs = {}, options = {}) {
  shape(options, 'evaluation options', [], ['months', 'start']);
  const months = options.months === undefined ? 1 : options.months;
  const start = options.start === undefined ? currentUtcMonthStart() : options.start;
  const pack = typeof packOrSlug === 'string' ? getPack(packOrSlug) : validatePack(packOrSlug);
  assert(pack, `Unknown pricing pack ${JSON.stringify(packOrSlug)}`);
  const outputs = evaluatePeriods(pack, inputs, months, pack.name, start);
  return {
    pack: pack.name,
    version: pack.version,
    package_hash: hashPack(pack),
    start,
    months,
    outputs,
    monthly_cost: months === 1 ? outputs[0].monthly_cost : outputs.map(period => period.monthly_cost),
  };
}

export function validateConformance(pack, fixtures, file = 'conformance.json') {
  shape(fixtures, file, ['schema_version', 'pack', 'version', 'cases']);
  assert(fixtures.schema_version === '1.0.0' && fixtures.pack === pack.name && fixtures.version === pack.version,
    file + ' must identify the corresponding package name and version');
  const seen = new Set();
  let periods = 0;
  values(fixtures.cases, file + '.cases', (sample, path) => {
    shape(sample, path, ['id', 'description', 'periods', 'inputs', 'expected'], ['start']);
    assert(typeof sample.id === 'string' && slugPattern.test(sample.id) && !seen.has(sample.id), path + '.id must be unique and use lowercase letters, numbers and hyphens');
    seen.add(sample.id);
    boundedText(sample.description, path + '.description');
    integer(sample.periods, path + '.periods', 1, 366);
    values(sample.expected, path + '.expected', record, sample.periods, sample.periods);
    const actual = evaluatePeriods(pack, sample.inputs, sample.periods, path + ' (' + sample.id + ')', sample.start);
    for (const [index, output] of actual.entries()) {
      const expected = sample.expected[index];
      assert(canonicalJson(output) === canonicalJson(expected),
        path + ' (' + sample.id + ') month ' + (index + 1) + ' expected ' + canonicalJson(expected) + ' but evaluated ' + canonicalJson(output));
    }
    periods += sample.periods;
  }, 1);
  return { cases: fixtures.cases, periods };
}

export function validateCatalogRateSchedules(pack, file = pack.name) {
  const nodes = pack.fragment?.nodes ?? {};
  const seenTitles = new Map();
  let latestEffectiveFrom;
  for (const [nodeId, node] of Object.entries(nodes)) {
    const schedules = [];
    const visit = expr => {
      if (expr === null || typeof expr !== "object") return;
      if (expr.op === "rate_schedule") schedules.push(expr);
      for (const value of Object.values(expr)) {
        if (Array.isArray(value)) value.forEach(visit);
        else visit(value);
      }
    };
    visit(node.expression);
    if (schedules.length === 0) continue;
    assert(schedules.length === 1 && node.expression.op === "rate_schedule",
      `${file}: node ${JSON.stringify(nodeId)} must dedicate a single top-level rate_schedule expression so each schedule has its own node and title (reference it with ref() from conditional or arithmetic nodes).`);
    const normalizedTitle = (node.title ?? "").trim().toLowerCase();
    assert(normalizedTitle.length > 0, `${file}: rate_schedule node ${JSON.stringify(nodeId)} must have a descriptive title.`);
    const prior = seenTitles.get(normalizedTitle);
    assert(!prior, `${file}: rate_schedule nodes ${JSON.stringify(prior)} and ${JSON.stringify(nodeId)} share duplicate title ${JSON.stringify(node.title)}. Give each schedule a distinct title.`);
    seenTitles.set(normalizedTitle, nodeId);
    for (const entry of schedules[0].entries) {
      if (latestEffectiveFrom === undefined || entry.effective_from > latestEffectiveFrom) latestEffectiveFrom = entry.effective_from;
    }
  }
  if (latestEffectiveFrom !== undefined && pack.effective_until !== undefined) {
    assert(pack.effective_until > latestEffectiveFrom,
      `${file}: effective_until (${pack.effective_until}) must be strictly after the latest rate_schedule effective_from (${latestEffectiveFrom}).`);
  }
}

export function validateCatalog() {
  const { packs } = readManifest();
  const directories = readdirSync(new URL('packs/', catalogRoot)).sort();
  assert.deepEqual(directories, packs.map(entry => entry.slug).sort(), 'packs/ directories must exactly match manifest.json');
  let cases = 0;
  let periods = 0;
  for (const entry of packs) {
    const pack = readManifestPack(entry);
    validateCatalogRateSchedules(pack, `packs/${entry.slug}/pack.json`);
    const file = `packs/${entry.slug}/conformance.json`;
    const result = validateConformance(pack, readCatalogJson(file), file);
    cases += result.cases.length;
    periods += result.periods;
  }
  const stacks = readStackPresets(new Set(packs.map(pack => pack.name)));
  return { packs: packs.length, stacks: stacks.length, cases, periods };
}

export function formatValidationSummary({ packs, stacks, cases, periods }) {
  return `Validated ${packs} pricing packs, ${stacks} stack presets, ${cases} conformance cases, and ${periods} evaluated months.`;
}

