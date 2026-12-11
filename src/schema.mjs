import assert from 'node:assert/strict';
import { canonicalJson } from './json.mjs';
import { compare, formatDecimal, parseDecimal, zero } from './decimal.mjs';

export const localId = /^[a-z][a-z0-9_.-]{0,95}$/;
export const slugPattern = /^[a-z0-9][a-z0-9-]{0,95}$/;
const versionPattern = /^[0-9]+\.[0-9]+\.[0-9]+(?:-[0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*)?$/;

export function record(value, path) {
  assert(value !== null && typeof value === 'object' && !Array.isArray(value), path + ' must be an object');
  return value;
}

export function shape(value, path, required, optional = []) {
  record(value, path);
  for (const key of required) assert(Object.hasOwn(value, key), path + '.' + key + ' is required');
  for (const key of Object.keys(value)) assert(required.includes(key) || optional.includes(key), path + '.' + key + ' is not supported');
}

export function member(map, id, path) {
  assert(typeof id === 'string' && Object.hasOwn(map, id), path + ' references unknown ID ' + JSON.stringify(id));
  return map[id];
}

export function values(value, path, itemCheck, min = 0, max = 2048) {
  assert(Array.isArray(value) && value.length >= min && value.length <= max,
    path + ' must have ' + min + ' to ' + max + ' items');
  for (const [index, item] of value.entries()) itemCheck(item, path + '[' + index + ']');
}

export function boundedText(value, path, max = 4096) {
  assert(typeof value === 'string' && value.length <= max, path + ' must be text of at most ' + max + ' characters');
}

export function isoCalendarDay(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return;
  const time = Date.parse(`${value}T00:00:00Z`);
  if (!Number.isFinite(time) || new Date(time).toISOString().slice(0, 10) !== value) return;
  return Math.floor(time / 86_400_000);
}

export function isoDate(value, path) {
  const received = typeof value === 'string' ? JSON.stringify(value) : typeof value;
  assert(isoCalendarDay(value) !== undefined, `${path} must be a real YYYY-MM-DD date. Received ${received}.`);
}

export function integer(value, path, min, max) {
  assert(Number.isInteger(value) && value >= min && value <= max, path + ' must be an integer from ' + min + ' to ' + max);
}

const quantityArgs = ['add', 'multiply', 'min', 'max'];
const booleanArgs = ['and', 'or'];
const binaryOps = ['subtract', 'divide', 'eq', 'gt', 'gte', 'lt', 'lte'];
const unaryOps = ['abs', 'ceil', 'floor', 'negate', 'not'];

function combinedDimension(left, right, sign) {
  const result = { ...left };
  for (const [unit, exponent] of Object.entries(right)) {
    result[unit] = (Object.hasOwn(result, unit) ? result[unit] : 0) + sign * exponent;
    if (result[unit] === 0) delete result[unit];
  }
  return result;
}

function matchingType(left, right, path) {
  const actual = canonicalJson(left);
  const expected = canonicalJson(right);
  assert(actual === expected, `${path} has mismatched dimensions/types. Expected ${expected}, received ${actual}.`);
}

function validateGraph(fragment, path) {
  const { units, inputs, nodes } = fragment;
  const seen = new Set();
  const active = new Set();
  const billingKeys = new Set();
  const dimension = (id, field) => member(units, id, field).dimension;
  const declaredType = (id, field) => {
    const node = member(nodes, id, field);
    return node.value_type === 'boolean' ? null : dimension(node.unit, field);
  };

  function infer(expression, field, depth) {
    assert(depth <= 128, field + ' is nested beyond 128 levels');
    record(expression, field);
    const { op } = expression;
    const nested = (value, key) => infer(value, field + '.' + key, depth + 1);

    if (quantityArgs.includes(op) || booleanArgs.includes(op)) {
      shape(expression, field, ['op', 'args']);
      values(expression.args, field + '.args', record, 1, 256);
      const types = expression.args.map((arg, index) => nested(arg, 'args[' + index + ']'));
      if (booleanArgs.includes(op)) {
        for (const type of types) matchingType(type, null, field);
        return null;
      }
      assert(types.every(type => type !== null), field + ' expects quantity operands');
      if (op === 'multiply') return types.reduce((left, right) => combinedDimension(left, right, 1), {});
      for (const type of types.slice(1)) matchingType(types[0], type, field);
      return types[0];
    }
    if (binaryOps.includes(op)) {
      shape(expression, field, ['op', 'left', 'right']);
      const left = nested(expression.left, 'left'), right = nested(expression.right, 'right');
      if (op !== 'eq') assert(left !== null && right !== null, field + ' expects quantity operands');
      if (op === 'divide') return combinedDimension(left, right, -1);
      matchingType(left, right, field);
      return op === 'subtract' ? left : null;
    }
    if (unaryOps.includes(op)) {
      shape(expression, field, ['op', 'arg']);
      const type = nested(expression.arg, 'arg');
      if (op === 'not') matchingType(type, null, field);
      else assert(type !== null, field + ' expects a quantity operand');
      return type;
    }
    switch (op) {
      case 'literal':
        shape(expression, field, ['op', 'value', 'unit']);
        parseDecimal(expression.value, field + '.value');
        return dimension(expression.unit, field + '.unit');
      case 'year':
        shape(expression, field, ['op']);
        return {};
      case 'rate_schedule': {
        shape(expression, field, ['op', 'unit', 'entries'], ['prorate']);
        const { entries, prorate, unit } = expression;
        if (prorate !== undefined) {
          assert(prorate === 'days' || prorate === 'none', `${field}.prorate must be "days" or "none". Received ${JSON.stringify(prorate)}.`);
        }
        let previous;
        values(entries, field + '.entries', (entry, slot) => {
          shape(entry, slot, ['effective_from', 'value']);
          isoDate(entry.effective_from, slot + '.effective_from');
          parseDecimal(entry.value, slot + '.value');
          assert(previous === undefined || entry.effective_from > previous,
            `${slot}.effective_from must be strictly increasing. Received ${entry.effective_from} after ${previous}.`);
          previous = entry.effective_from;
        }, 1, 64);
        return dimension(unit, field + '.unit');
      }
      case 'boolean':
        shape(expression, field, ['op', 'value']);
        assert(typeof expression.value === 'boolean', field + '.value must be boolean');
        return null;
      case 'input': {
        shape(expression, field, ['op', 'input_id']);
        const input = member(inputs, expression.input_id, field + '.input_id');
        return dimension(input.unit, field + '.input_id');
      }
      case 'previous': {
        shape(expression, field, ['op', 'node_id', 'lag', 'initial']);
        const { node_id, lag, initial } = expression;
        const type = declaredType(node_id, field + '.node_id');
        assert(type !== null, field + '.node_id must reference a quantity node');
        integer(lag, field + '.lag', 1, 120);
        shape(initial, field + '.initial', ['value', 'unit']);
        parseDecimal(initial.value, field + '.initial.value');
        matchingType(dimension(initial.unit, field + '.initial.unit'), type, field + '.initial');
        // The target is evaluated in an earlier period and adds no same-period dependency.
        return type;
      }
      case 'ref':
      case 'window_aggregate': {
        const { node_id, kind, window } = expression;
        const isWindow = op === 'window_aggregate';
        shape(expression, field, isWindow ? ['op', 'node_id', 'kind'] : ['op', 'node_id'], isWindow ? ['window'] : []);
        const type = declaredType(node_id, field + '.node_id');
        if (isWindow) {
          assert(type !== null, field + ' must use a quantity node');
          assert(['sum', 'avg', 'min', 'max'].includes(kind), field + '.kind must be sum, avg, min, or max');
          if (window !== undefined) integer(window, field + '.window', 1, 366);
        }
        verifyNode(node_id);
        return type;
      }
      case 'if': {
        shape(expression, field, ['op', 'condition', 'then', 'else']);
        matchingType(nested(expression.condition, 'condition'), null, field + '.condition');
        const then = nested(expression.then, 'then');
        matchingType(then, nested(expression.else, 'else'), field);
        return then;
      }
      case 'charge': {
        shape(expression, field, ['op', 'quantity', 'included', 'base', 'minimum', 'mode', 'bands', 'billing_key', 'quantity_unit']);
        const { billing_key, quantity_unit, mode, bands } = expression;
        assert(typeof billing_key === 'string' && localId.test(billing_key), field + '.billing_key must be a local ID');
        assert(!billingKeys.has(billing_key), `${field}.billing_key ${JSON.stringify(billing_key)} is already used by another charge. Reference that charge node to share it.`);
        billingKeys.add(billing_key);
        assert(mode === 'graduated' || mode === 'volume', field + '.mode must be graduated or volume');
        const quantityDimension = dimension(quantity_unit, field + '.quantity_unit');
        const inferQuantity = (operand, key) => {
          const type = nested(operand, key);
          assert(type !== null, `${field}.${key} must evaluate to a quantity`);
          assert(operand.op !== 'literal' || !operand.value.startsWith('-'), `${field}.${key} must be nonnegative`);
          return type;
        };
        matchingType(inferQuantity(expression.quantity, 'quantity'), quantityDimension, field + '.quantity');
        matchingType(inferQuantity(expression.included, 'included'), quantityDimension, field + '.included');
        const chargeDimension = inferQuantity(expression.base, 'base');
        matchingType(inferQuantity(expression.minimum, 'minimum'), chargeDimension, field + '.minimum');
        const rateDimension = combinedDimension(chargeDimension, quantityDimension, -1);
        let previous = zero;
        values(bands, field + '.bands', (band, slot) => {
          shape(band, slot, ['up_to', 'rate']);
          if (band.up_to !== null) {
            const upper = parseDecimal(band.up_to, slot + '.up_to');
            assert(compare(upper, previous) > 0, slot + '.up_to must be positive and strictly increasing');
            previous = upper;
          }
        }, 1, 64);
        for (const [index, band] of bands.entries()) {
          const key = `bands[${index}]`;
          assert((band.up_to === null) === (index === bands.length - 1), `${field}.${key} must use up_to: null only for the final band`);
          matchingType(inferQuantity(band.rate, key + '.rate'), rateDimension, `${field}.${key}.rate`);
        }
        return chargeDimension;
      }
      default:
        throw new Error(field + ' uses an unsupported formula operator ' + JSON.stringify(op));
    }
  }

  function verifyNode(id) {
    const field = path + '.nodes.' + id;
    if (seen.has(id)) return;
    assert(!active.has(id), field + ' has a cyclic same-period reference');
    active.add(id);
    matchingType(infer(nodes[id].expression, field + '.expression', 0), declaredType(id, field), field);
    active.delete(id);
    seen.add(id);
  }

  for (const id of Object.keys(nodes)) verifyNode(id);
}

export function integerSelectorIds({ units, inputs, nodes }) {
  const unsignedInteger = /^(0|[1-9]\d*)$/;
  const one = parseDecimal('1', 'scale');
  const unitOne = units?.one;
  const isUnitScaleOne = !unitOne || (Object.keys(unitOne.dimension).length === 0 && compare(parseDecimal(unitOne.scale, 'units.one.scale'), one) === 0);
  if (!isUnitScaleOne) return new Set();

  const candidates = new Map();
  for (const [id, input] of Object.entries(inputs)) {
    if (
      input.unit === 'one'
      && input.minimum && unsignedInteger.test(input.minimum)
      && input.maximum && unsignedInteger.test(input.maximum)
    ) {
      const minimum = BigInt(input.minimum);
      const maximum = BigInt(input.maximum);
      if (maximum >= minimum) {
        candidates.set(id, { minimum, maximum, choices: new Set() });
      }
    }
  }
  if (candidates.size === 0) return new Set();

  function inspect(expression) {
    if (expression === null || typeof expression !== 'object') return;
    if (expression.op === 'eq') {
      const [input, literal] = expression.left.op === 'input'
        ? [expression.left, expression.right]
        : [expression.right, expression.left];
      const candidate = input.op === 'input' && candidates.get(input.input_id);
      if (candidate && literal.op === 'literal' && literal.unit === 'one' && unsignedInteger.test(literal.value)) {
        const value = BigInt(literal.value);
        if (value >= candidate.minimum && value <= candidate.maximum) candidate.choices.add(literal.value);
        return;
      }
    }
    if (expression.op === 'input') candidates.delete(expression.input_id);
    for (const child of Object.values(expression)) inspect(child);
  }

  for (const node of Object.values(nodes)) inspect(node.expression);
  // An equality chain may use its else branch for the final choice.
  return new Set([...candidates]
    .filter(([, { minimum, maximum, choices }]) => choices.size > 0 && BigInt(choices.size) >= maximum - minimum)
    .map(([id]) => id));
}

export function inputBounds(contract, number, path, integerSelector = false) {
  if (contract.minimum !== undefined) assert(compare(number, parseDecimal(contract.minimum, path + '.minimum')) >= 0, path + ' is below minimum ' + contract.minimum);
  if (contract.maximum !== undefined) assert(compare(number, parseDecimal(contract.maximum, path + '.maximum')) <= 0, path + ' is above maximum ' + contract.maximum);
  if (integerSelector) assert(number.scale <= 0,
    `${path} must be a whole-number selector from ${contract.minimum} to ${contract.maximum}. Received ${formatDecimal(number)}.`);
}

export function validateSharedInput(input, field) {
  shape(input, field, ['title', 'definition', 'unit', 'shape', 'role', 'scope', 'default', 'population', 'aggregation', 'locked'],
    ['minimum', 'maximum', 'candidate_ids']);
  for (const [key, limit] of Object.entries({ title: 160, definition: 4096, population: 512, aggregation: 512 })) boundedText(input[key], field + '.' + key, limit);
  assert(typeof input.unit === 'string' && localId.test(input.unit), field + '.unit must be a local ID');
  assert(input.shape === 'scalar', field + '.shape must be scalar for standalone evaluation');
  assert(['decision', 'assumption', 'reference'].includes(input.role), field + '.role is invalid');
  assert(input.scope === 'shared', field + '.scope must be shared for standalone evaluation');
  if (input.candidate_ids !== undefined) {
    values(input.candidate_ids, field + '.candidate_ids', (value, slot) => {
      assert(typeof value === 'string' && localId.test(value), slot + ' must be a local ID');
    }, 0, 32);
  }
  assert(typeof input.locked === 'boolean', field + '.locked must be boolean');
  const minimum = input.minimum === undefined ? undefined : parseDecimal(input.minimum, field + '.minimum');
  const maximum = input.maximum === undefined ? undefined : parseDecimal(input.maximum, field + '.maximum');
  if (minimum && maximum) assert(compare(minimum, maximum) <= 0, field + ' minimum exceeds maximum');
  if (input.default !== null) {
    shape(input.default, field + '.default', ['kind', 'value']);
    assert(input.default.kind === 'scalar', field + '.default.kind must be scalar');
    inputBounds(input, parseDecimal(input.default.value, field + '.default.value'), field + '.default.value');
  }
}

export function validatePack(pack, path = 'pack') {
  shape(pack, path, [
    'schema_version', 'name', 'version', 'publisher', 'kind', 'description', 'license',
    'source_references', 'engine_compatibility', 'fragment', 'execution', 'permissions', 'conformance_cases',
  ], ['tags', 'effective_from', 'effective_until', 'instructions']);
  assert(pack.schema_version === '1.0.0', path + '.schema_version must be 1.0.0');
  assert(pack.kind === 'pricing_pack', path + '.kind must be pricing_pack');
  assert(pack.execution === 'declarative', path + '.execution must be declarative');
  assert(Array.isArray(pack.permissions) && pack.permissions.length === 0, path + '.permissions must be []');
  assert(typeof pack.name === 'string' && /^@[a-z0-9][a-z0-9-]*\/[a-z0-9][a-z0-9-]*$/.test(pack.name) && pack.name.length <= 160,
    path + '.name must be a scoped pack name');
  assert(typeof pack.version === 'string' && pack.version.length <= 80 && versionPattern.test(pack.version), path + '.version must be SemVer');
  for (const [key, max] of Object.entries({ publisher: 160, description: 4096, license: 256 })) boundedText(pack[key], path + '.' + key, max);
  if (pack.instructions !== undefined) boundedText(pack.instructions, path + '.instructions', 16384);
  for (const [key, limit, min, max] of [
    ['source_references', 2048, 1, 64], ['engine_compatibility', 80, 1, 16], ['conformance_cases', 256, 1, 128], ['tags', 48, 0, 16],
  ]) {
    if (key === 'tags' && pack.tags === undefined) continue;
    values(pack[key], path + '.' + key, (value, field) => boundedText(value, field, limit), min, max);
  }
  assert(pack.engine_compatibility.includes('1.0.0'), path + '.engine_compatibility must include 1.0.0');
  for (const [index, reference] of pack.source_references.entries()) {
    const url = URL.parse(reference);
    assert(url?.protocol === 'https:' && !url.username && !url.password,
      path + '.source_references[' + index + '] must be an HTTPS URL without credentials');
  }
  for (const key of ['effective_from', 'effective_until']) if (pack[key] !== undefined) isoDate(pack[key], path + '.' + key);
  if (pack.effective_from && pack.effective_until) assert(pack.effective_from < pack.effective_until, path + ' must have an increasing reference interval');

  const fragmentPath = path + '.fragment';
  const { fragment } = pack;
  shape(fragment, fragmentPath, ['units', 'inputs', 'nodes', 'output_ports', 'node_ports']);
  for (const [key, value] of Object.entries(fragment)) {
    const field = fragmentPath + '.' + key;
    for (const id of Object.keys(record(value, field))) assert(localId.test(id), field + '.' + id + ' must have a local ID');
  }
  assert(Object.keys(fragment.node_ports).length === 0, fragmentPath + '.node_ports must be empty for standalone evaluation');
  assert(Object.hasOwn(fragment.output_ports, 'monthly_cost'), fragmentPath + '.output_ports.monthly_cost is required');

  for (const [id, unit] of Object.entries(fragment.units)) {
    const field = fragmentPath + '.units.' + id;
    shape(unit, field, ['dimension', 'scale', 'label']);
    boundedText(unit.label, field + '.label', 80);
    assert(compare(parseDecimal(unit.scale, field + '.scale'), zero) > 0, field + '.scale must be positive');
    const dimensions = Object.entries(record(unit.dimension, field + '.dimension'));
    assert(dimensions.length <= 16, field + '.dimension must have at most 16 dimensions');
    for (const [name, exponent] of dimensions) {
      assert(localId.test(name) && exponent !== 0, field + '.dimension.' + name + ' needs a local ID and nonzero exponent');
      integer(exponent, field + '.dimension.' + name, -12, 12);
    }
  }

  for (const [id, input] of Object.entries(fragment.inputs)) {
    const field = fragmentPath + '.inputs.' + id;
    validateSharedInput(input, field);
    member(fragment.units, input.unit, field + '.unit');
  }

  for (const [id, node] of Object.entries(fragment.nodes)) {
    const field = fragmentPath + '.nodes.' + id;
    shape(node, field, ['title', 'unit', 'value_type', 'tags', 'expression']);
    boundedText(node.title, field + '.title', 160);
    member(fragment.units, node.unit, field + '.unit');
    assert(['quantity', 'boolean'].includes(node.value_type), field + '.value_type must be quantity or boolean');
    values(node.tags, field + '.tags', (value, slot) => boundedText(value, slot, 48), 0, 16);
  }

  for (const [port, id] of Object.entries(fragment.output_ports)) member(fragment.nodes, id, fragmentPath + '.output_ports.' + port);
  assert(fragment.nodes[fragment.output_ports.monthly_cost].value_type === 'quantity', fragmentPath + '.output_ports.monthly_cost must be a quantity');
  validateGraph(fragment, fragmentPath);
  for (const id of integerSelectorIds(fragment)) {
    const input = fragment.inputs[id];
    const field = fragmentPath + '.inputs.' + id + '.default.value';
    if (input.default !== null) inputBounds(input, parseDecimal(input.default.value, field), field, true);
  }
  return pack;
}
