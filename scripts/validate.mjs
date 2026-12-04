import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const localId = /^[a-z][a-z0-9_.-]{0,95}$/;
const slugPattern = /^[a-z0-9][a-z0-9-]{0,95}$/;
const hashPattern = /^sha256:[0-9a-f]{64}$/;
const decimalPattern = /^-?(0|[1-9][0-9]*)(\.[0-9]*[1-9])?$/;
const versionPattern = /^[0-9]+\.[0-9]+\.[0-9]+(?:-[0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*)?$/;

function canonical(value) {
  if (Array.isArray(value)) return '[' + value.map(canonical).join(',') + ']';
  if (value !== null && typeof value === 'object') {
    return '{' + Object.keys(value).sort().map(key => JSON.stringify(key) + ':' + canonical(value[key])).join(',') + '}';
  }
  if (typeof value === 'number') assert(Number.isFinite(value), 'JSON numbers must be finite');
  return JSON.stringify(value);
}

function record(value, path) {
  assert(value !== null && typeof value === 'object' && !Array.isArray(value), path + ' must be an object');
  return value;
}

function shape(value, path, required, optional = []) {
  record(value, path);
  for (const key of required) assert(Object.hasOwn(value, key), path + '.' + key + ' is required');
  for (const key of Object.keys(value)) assert(required.includes(key) || optional.includes(key), path + '.' + key + ' is not supported');
}

function member(map, id, path) {
  assert(typeof id === 'string' && Object.hasOwn(map, id), path + ' references unknown ID ' + JSON.stringify(id));
  return map[id];
}

function values(value, path, itemCheck, min = 0, max = 2048) {
  assert(Array.isArray(value) && value.length >= min && value.length <= max,
    path + ' must have ' + min + ' to ' + max + ' items');
  value.forEach((item, index) => itemCheck(item, path + '[' + index + ']'));
}

function boundedText(value, path, max = 4096) {
  assert(typeof value === 'string' && value.length <= max, path + ' must be text of at most ' + max + ' characters');
}

function isoDate(value, path) {
  const date = new Date(value);
  assert(typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) && Number.isFinite(date.valueOf())
    && date.toISOString().slice(0, 10) === value, path + ' must be a real YYYY-MM-DD date');
}

function integer(value, path, min, max) {
  assert(Number.isInteger(value) && value >= min && value <= max, path + ' must be an integer from ' + min + ' to ' + max);
}

function readJson(file, requireCanonical = false) {
  const bytes = readFileSync(join(root, file));
  const text = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(bytes);
  const value = JSON.parse(text);
  if (requireCanonical) assert(text === canonical(value), file + ' must use canonical JSON bytes');
  return { value, bytes };
}

// Decimal values are coefficient * 10^-scale. Each arithmetic result rounds to
// 40 significant digits, half-even. BigInt keeps inputs out of binary floats.
const abs = number => number < 0n ? -number : number;
const digits = number => abs(number).toString().length;
const pow10 = exponent => 10n ** BigInt(exponent);
const zero = { coefficient: 0n, scale: 0 };

function roundQuotient(numerator, denominator) {
  assert(denominator !== 0n, 'Division by zero');
  const unsigned = abs(numerator), divisor = abs(denominator);
  let quotient = unsigned / divisor;
  const remainder = (unsigned % divisor) * 2n;
  if (remainder > divisor || (remainder === divisor && quotient % 2n !== 0n)) quotient += 1n;
  return (numerator < 0n) === (denominator < 0n) ? quotient : -quotient;
}

function decimal(coefficient, scale, round = true) {
  if (coefficient === 0n) return zero;
  const excess = digits(coefficient) - 40;
  if (round && excess > 0) {
    coefficient = roundQuotient(coefficient, pow10(excess));
    scale -= excess;
  }
  while (coefficient % 10n === 0n) {
    coefficient /= 10n;
    scale -= 1;
  }
  const exponent = digits(coefficient) - scale - 1;
  assert(exponent >= -100 && exponent <= 100, 'Decimal result is outside the supported exponent range');
  return { coefficient, scale };
}

function parseDecimal(value, path) {
  assert(typeof value === 'string' && value.length <= 104 && value !== '-0' && decimalPattern.test(value),
    path + ' must be a canonical decimal string');
  const [whole, fraction = ''] = value.split('.');
  const output = decimal(BigInt(whole + fraction), fraction.length, false);
  assert(digits(output.coefficient) <= 40, path + ' exceeds 40 significant digits');
  return output;
}

function show(value) {
  if (typeof value === 'boolean') return value;
  const { coefficient, scale } = value;
  const magnitude = abs(coefficient).toString();
  const sign = coefficient < 0n ? '-' : '';
  if (scale <= 0) return sign + magnitude + '0'.repeat(-scale);
  const padded = magnitude.padStart(scale + 1, '0');
  return sign + padded.slice(0, -scale) + '.' + padded.slice(-scale);
}

function align(left, right) {
  const scale = Math.max(left.scale, right.scale);
  return [left.coefficient * pow10(scale - left.scale), right.coefficient * pow10(scale - right.scale), scale];
}

function add(left, right) {
  const [a, b, scale] = align(left, right);
  return decimal(a + b, scale);
}

function negate(value) {
  return { coefficient: -value.coefficient, scale: value.scale };
}

function compare(left, right) {
  const [a, b] = align(left, right);
  return a < b ? -1 : a > b ? 1 : 0;
}

function multiply(left, right) {
  return decimal(left.coefficient * right.coefficient, left.scale + right.scale);
}

function divide(left, right) {
  assert(right.coefficient !== 0n, 'Division by zero');
  if (left.coefficient === 0n) return zero;
  const numerator = abs(left.coefficient), denominator = abs(right.coefficient);
  const difference = digits(numerator) - digits(denominator);
  const below = difference >= 0 ? numerator < denominator * pow10(difference) : numerator * pow10(-difference) < denominator;
  const shift = 39 - difference + (below ? 1 : 0);
  const quotient = roundQuotient(left.coefficient * pow10(Math.max(0, shift)), right.coefficient * pow10(Math.max(0, -shift)));
  return decimal(quotient, shift + left.scale - right.scale);
}

function integerRound(value, up) {
  if (value.scale <= 0) return value;
  const divisor = pow10(value.scale);
  const quotient = value.coefficient / divisor;
  const remainder = value.coefficient % divisor;
  const correction = up && remainder > 0n ? 1n : !up && remainder < 0n ? -1n : 0n;
  return decimal(quotient + correction, 0);
}

function aggregate(kind, terms) {
  const choose = kind === 'min' ? (a, b) => compare(a, b) < 0 ? a : b : (a, b) => compare(a, b) > 0 ? a : b;
  if (kind === 'min' || kind === 'max') return terms.reduce(choose);
  const total = terms.reduce(add);
  return kind === 'avg' ? divide(total, decimal(BigInt(terms.length), 0)) : total;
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
  assert(canonical(left) === canonical(right),
    path + ' has mismatched dimensions/types ' + canonical(left) + ' and ' + canonical(right));
}

function validateGraph(fragment, path) {
  const { units, inputs, nodes } = fragment;
  const seen = new Set();
  const active = new Set();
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
      case 'boolean':
        shape(expression, field, ['op', 'value']);
        assert(typeof expression.value === 'boolean', field + '.value must be boolean');
        return null;
      case 'input': {
        shape(expression, field, ['op', 'input_id']);
        const input = member(inputs, expression.input_id, field + '.input_id');
        return dimension(input.unit, field + '.input_id');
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

function inputBounds(contract, number, path) {
  if (contract.minimum !== undefined) assert(compare(number, parseDecimal(contract.minimum, path + '.minimum')) >= 0, path + ' is below its minimum');
  if (contract.maximum !== undefined) assert(compare(number, parseDecimal(contract.maximum, path + '.maximum')) <= 0, path + ' is above its maximum');
}

function validatePack(pack, path) {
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
    shape(input, field, ['title', 'definition', 'unit', 'shape', 'role', 'scope', 'default', 'population', 'aggregation', 'locked'],
      ['minimum', 'maximum', 'candidate_ids']);
    for (const [key, limit] of Object.entries({ title: 160, definition: 4096, population: 512, aggregation: 512 })) boundedText(input[key], field + '.' + key, limit);
    member(fragment.units, input.unit, field + '.unit');
    assert(input.shape === 'scalar', field + '.shape must be scalar for standalone evaluation');
    assert(['decision', 'assumption', 'reference'].includes(input.role), field + '.role is invalid');
    assert(input.scope === 'shared', field + '.scope must be shared for standalone evaluation');
    if (input.candidate_ids !== undefined) {
      values(input.candidate_ids, field + '.candidate_ids', (value, slot) => assert(localId.test(value), slot + ' must be a local ID'), 0, 32);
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
}

function evaluateSample(pack, sample, path) {
  const { units, inputs, nodes, output_ports } = pack.fragment;
  const scales = Object.fromEntries(Object.entries(units).map(([id, unit]) => [id, parseDecimal(unit.scale, path + '.units.' + id)]));
  const history = [];
  const scaled = (value, unit) => multiply(value, scales[unit]);

  const overrides = Object.create(null);
  for (const [id, value] of Object.entries(sample.inputs)) {
    const field = path + '.inputs.' + id;
    const contract = member(inputs, id, field);
    const checked = (raw, slot) => {
      const number = parseDecimal(raw, slot);
      inputBounds(contract, number, slot);
      assert(!contract.locked || raw === contract.default?.value, slot + ' cannot override a locked input');
      return scaled(number, contract.unit);
    };
    if (Array.isArray(value)) {
      assert(value.length === sample.periods, field + ' must contain exactly ' + sample.periods + ' monthly values');
      overrides[id] = value.map((item, index) => checked(item, field + '[' + index + ']'));
    } else overrides[id] = checked(value, field);
  }

  for (let index = 0; index < sample.periods; index += 1) {
    const cache = new Map();
    const evaluateNode = id => {
      if (!cache.has(id)) cache.set(id, evaluate(nodes[id].expression));
      return cache.get(id);
    };
    const evaluate = expression => {
      const { op } = expression;
      switch (op) {
        case 'literal': return scaled(parseDecimal(expression.value, path + '.literal'), expression.unit);
        case 'boolean': return expression.value;
        case 'input': {
          const id = expression.input_id;
          const override = overrides[id];
          if (override !== undefined) return Array.isArray(override) ? override[index] : override;
          const input = inputs[id];
          return scaled(parseDecimal(input.default?.value, path + '.inputs.' + id + '.default'), input.unit);
        }
        case 'ref': return evaluateNode(expression.node_id);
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
        case 'window_aggregate': {
          const { node_id, kind, window } = expression;
          const start = window === undefined ? 0 : Math.max(0, index - window + 1);
          const terms = history.slice(start).map(period => period.get(node_id));
          return aggregate(kind, [...terms, evaluateNode(node_id)]);
        }
        default: throw new Error(path + ' has an unsupported operator ' + op);
      }
    };
    for (const id of Object.keys(nodes)) evaluateNode(id);
    const actual = Object.fromEntries(Object.entries(output_ports).map(([port, id]) => {
      const value = cache.get(id);
      const scale = scales[nodes[id].unit];
      return [port, typeof value === 'boolean' ? value : show(scale.coefficient === 1n && scale.scale === 0 ? value : divide(value, scale))];
    }));
    const expected = sample.expected[index];
    assert(canonical(actual) === canonical(expected), path + ' month ' + (index + 1) + ' expected ' + canonical(expected) + ' but evaluated ' + canonical(actual));
    history.push(cache);
  }
}

function checkFixtures(file, pack) {
  const { value: fixtures } = readJson(file);
  shape(fixtures, file, ['schema_version', 'pack', 'version', 'cases']);
  assert(fixtures.schema_version === '1.0.0' && fixtures.pack === pack.name && fixtures.version === pack.version,
    file + ' must identify the corresponding package name and version');
  const seen = new Set();
  let periods = 0;
  values(fixtures.cases, file + '.cases', (sample, path) => {
    shape(sample, path, ['id', 'description', 'periods', 'inputs', 'expected']);
    assert(typeof sample.id === 'string' && slugPattern.test(sample.id) && !seen.has(sample.id), path + '.id must be unique and use lowercase letters, numbers and hyphens');
    seen.add(sample.id);
    boundedText(sample.description, path + '.description');
    integer(sample.periods, path + '.periods', 1, 366);
    record(sample.inputs, path + '.inputs');
    values(sample.expected, path + '.expected', record, sample.periods, sample.periods);
    evaluateSample(pack, sample, path + ' (' + sample.id + ')');
    periods += sample.periods;
  }, 1);
  return { cases: fixtures.cases.length, periods };
}

function main() {
  const { value: manifest } = readJson('manifest.json');
  shape(manifest, 'manifest.json', ['schema_version', 'packs']);
  assert(manifest.schema_version === '1.0.0', 'manifest.json schema must be 1.0.0');
  const slugs = new Set();
  const names = new Set();
  let cases = 0;
  let periods = 0;
  values(manifest.packs, 'manifest.json.packs', (entry, field) => {
    shape(entry, field, ['slug', 'name', 'version', 'package_hash']);
    assert(typeof entry.slug === 'string' && slugPattern.test(entry.slug) && !slugs.has(entry.slug), field + '.slug must be a unique pack directory');
    assert(typeof entry.name === 'string' && !names.has(entry.name), field + '.name must be unique');
    assert(typeof entry.package_hash === 'string' && hashPattern.test(entry.package_hash), field + '.package_hash must be a SHA-256 hash');
    slugs.add(entry.slug);
    names.add(entry.name);
    const directory = 'packs/' + entry.slug;
    const file = directory + '/pack.json';
    const { bytes, value: pack } = readJson(file, true);
    const hash = 'sha256:' + createHash('sha256').update(bytes).digest('hex');
    assert(hash === entry.package_hash, file + ' SHA-256 mismatch. Expected ' + entry.package_hash + ', received ' + hash);
    validatePack(pack, file);
    assert(pack.name === entry.name && pack.version === entry.version && pack.name.endsWith('/' + entry.slug), file + ' name and version must match manifest.json');
    const count = checkFixtures(directory + '/conformance.json', pack);
    cases += count.cases;
    periods += count.periods;
  }, 1);
  assert.deepEqual(readdirSync(join(root, 'packs')).sort(), [...slugs].sort(), 'packs/ directories must exactly match manifest.json');
  const { value: stacks } = readJson('stacks/presets.json');
  const presetIds = new Set();
  values(stacks, 'stacks/presets.json', (preset, path) => {
    shape(preset, path, ['id', 'title', 'category', 'description', 'packs'], ['shared_inputs']);
    assert(typeof preset.id === 'string' && slugPattern.test(preset.id) && !presetIds.has(preset.id), path + '.id must be unique');
    presetIds.add(preset.id);
    values(preset.packs, path + '.packs', (pack, field) => {
      shape(pack, field, ['name', 'namespace'], ['shared_input_bindings']);
      assert(names.has(pack.name), field + '.name references a pack missing from manifest.json');
      assert(typeof pack.namespace === 'string' && localId.test(pack.namespace), field + '.namespace must be a local ID');
    }, 1);
  }, 1);
  console.log('Validated ' + slugs.size + ' pricing packs, ' + presetIds.size + ' stack presets, ' + cases + ' conformance cases, and ' + periods + ' evaluated months.');
}

try {
  main();
} catch (error) {
  console.error('Validation failed. ' + (error instanceof Error ? error.message : String(error)));
  process.exitCode = 1;
}
