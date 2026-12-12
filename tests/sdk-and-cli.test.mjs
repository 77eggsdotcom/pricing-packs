import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { constants, accessSync, cpSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import {
  canonicalJson, diffPacks, evaluatePack, getPack, getStack, hashPack, listPacks, listStacks, validatePack,
} from '@77eggs/pricing-packs';
import { monthPeriodInfo, validateCatalogRateSchedules } from '../src/engine.mjs';
import { formatFormula } from '../src/formula.mjs';
import { integerSelectorIds } from '../src/schema.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const read = file => readFileSync(join(root, file), 'utf8');
const workers = 'cloudflare-workers';
const workersHash = 'sha256:c4187505405da2ca63edc67ed55ed99b5042c8c5e6d9304a09d55c3cef55b973';
const r2 = 'cloudflare-r2';
const marchRate = '0.01691935483870967741935483870967741935484';
const marchCost = '16.91935483870967741935483870967741935484';
const gemini = 'google-gemini';
const geminiTokenUsage = { input_tokens: '1000000', cached_input_tokens: '1000000', output_tokens: '1000000' };
const flashDecember = { input_cost: '0.75', cached_input_cost: '0.075', output_cost: '3.75', monthly_cost: '4.575' };
const flashJanuary = { input_cost: '1.5', cached_input_cost: '0.15', output_cost: '7.5', monthly_cost: '9.15' };

function run(script, args, cwd = root) {
  const result = spawnSync(process.execPath, [join(cwd, script), ...args], { cwd, encoding: 'utf8' });
  assert.ifError(result.error);
  return result;
}

function succeed(result) {
  assert.equal(result.status, 0, result.stderr);
  return result.stdout;
}

function cli(...args) {
  return run('bin/cli.mjs', args);
}

function temporaryDirectory(context) {
  const directory = mkdtempSync(join(root, '.pricing-packs-test-'));
  context.after(() => rmSync(directory, { recursive: true, force: true }));
  return directory;
}

test('lists all 105 packs and reproduces their canonical bytes and manifest hashes', () => {
  const manifest = JSON.parse(read('manifest.json'));
  const entries = listPacks();
  assert.equal(entries.length, 105);
  assert.deepEqual(entries.map(({ slug, name, version, package_hash }) => ({ slug, name, version, package_hash })), manifest.packs);
  for (const { slug, name, package_hash, description, output_ports } of entries) {
    const pack = getPack(name);
    assert.deepEqual(getPack(slug), pack);
    assert.equal(validatePack(pack), pack);
    assert.equal(canonicalJson(pack), read(`packs/${slug}/pack.json`));
    assert.equal(hashPack(pack), package_hash);
    assert.equal(description, pack.description);
    assert.equal(output_ports.monthly_cost.value_type, 'quantity');
  }
  assert.equal(hashPack(getPack(workers)), workersHash);
  assert.equal(getPack('unknown'), undefined);
  assert.throws(() => evaluatePack('unknown'), /Unknown pricing pack/);
  assert.equal(canonicalJson({ z: [-0, { b: true, a: 'é' }], a: null }), '{"a":null,"z":[0,{"a":"é","b":true}]}');
  assert.throws(() => canonicalJson({ n: Infinity }), /finite/);
});

test('evaluates a scoped name or custom document and reports each monthly output exactly', () => {
  const start = '2026-12-01';
  const result = evaluatePack('@77eggs/cloudflare-workers', { monthly_requests: '10500000', cpu_ms: '30500000' }, { start });
  assert.deepEqual(result, {
    pack: '@77eggs/cloudflare-workers', version: '1.0.1', package_hash: workersHash, start, months: 1,
    outputs: [{ base_cost: '5', exceeds_free_tier: true, monthly_cost: '5.16', overage_cost: '0.16' }],
    monthly_cost: '5.16',
  });
  const fixture = JSON.parse(read('packs/google-play/conformance.json')).cases.find(sample => sample.id === 'rolling-gross-cliff');
  const projection = evaluatePack(getPack('google-play'), fixture.inputs, { months: fixture.periods });
  assert.deepEqual(projection.outputs, fixture.expected);
  assert.deepEqual(projection.monthly_cost, fixture.expected.map(month => month.monthly_cost));
  assert.deepEqual(projection.outputs.slice(-2).map(month => month.under_1m_tier), [false, true]);
});

const literal = (value, unit) => ({ op: 'literal', value, unit });

function schedulePack({ entries = [
  { effective_from: '2027-01-01', value: '0.015' },
  { effective_from: '2027-03-15', value: '0.0185' },
], prorate, scale = '1' } = {}) {
  const pack = getPack(workers);
  pack.name = '@example/scheduled-rate';
  pack.fragment = {
    units: {
      usd: { dimension: { currency: 1 }, scale: '1', label: 'USD' },
      rate: { dimension: { currency: 1 }, scale, label: 'Rate' },
      one: { dimension: {}, scale: '1', label: 'Number' },
    },
    inputs: {},
    nodes: {
      monthly_cost: { title: 'Cost', unit: 'usd', value_type: 'quantity', tags: [], expression: {
        op: 'rate_schedule', unit: 'rate', entries, ...(prorate === undefined ? {} : { prorate }),
      } },
      calendar_year: { title: 'Year', unit: 'one', value_type: 'quantity', tags: [], expression: { op: 'year' } },
    },
    output_ports: { monthly_cost: 'monthly_cost', calendar_year: 'calendar_year' },
    node_ports: {},
  };
  return pack;
}

test('defaults SDK evaluation to the current UTC month and rolls the start date forward at year-end', context => {
  context.mock.timers.enable({ apis: ['Date'], now: Date.parse('2026-12-31T23:59:59.999Z') });
  const inputs = { storage_gb: '1010' };
  const december = evaluatePack(r2, inputs);
  assert.equal(december.start, '2026-12-01');
  assert.equal(december.monthly_cost, '15');
  context.mock.timers.setTime(Date.parse('2027-01-01T00:00:00Z'));
  const january = evaluatePack(r2, inputs);
  assert.equal(january.start, '2027-01-01');
  assert.equal(january.monthly_cost, '18.5');
});

test('derives year and UTC day counts for partial and full calendar months', () => {
  const start = '2026-12-01';
  assert.deepEqual([0, 1, 2, 3, 4].map(index => monthPeriodInfo(start, index)), [
    { period_start: '2026-12-01', days: 31 }, { period_start: '2027-01-01', days: 31 },
    { period_start: '2027-02-01', days: 28 }, { period_start: '2027-03-01', days: 31 },
    { period_start: '2027-04-01', days: 30 },
  ]);
  assert.deepEqual(monthPeriodInfo('2028-02-10', 0), { period_start: '2028-02-10', days: 20 });
  assert.deepEqual(monthPeriodInfo('2028-02-10', 1), { period_start: '2028-03-01', days: 31 });
  const result = evaluatePack(schedulePack(), {}, { start: '2026-12-31', months: 14 });
  assert.equal(result.start, '2026-12-31');
  assert.deepEqual(result.outputs.map(output => output.calendar_year), ['2026', ...Array(12).fill('2027'), '2028']);
});

test('clamps the first rate, keeps period boundaries exact, and weights mid-month changes by days', () => {
  const options = { start: '2026-12-01', months: 5 };
  const rounded = ['0.015', '0.015', '0.015', marchRate, '0.0185'];
  assert.deepEqual(evaluatePack(schedulePack(), {}, options).monthly_cost, rounded);
  assert.deepEqual(evaluatePack(schedulePack({ prorate: 'days' }), {}, options).monthly_cost, rounded);
  assert.deepEqual(evaluatePack(schedulePack({ prorate: 'none' }), {}, options).monthly_cost,
    ['0.015', '0.015', '0.015', '0.015', '0.0185']);
  assert.equal(evaluatePack(schedulePack({ scale: '100' }), {}, { start: '2027-03-01' }).monthly_cost,
    '1.691935483870967741935483870967741935484');

  const value = '0.9876543210123456789012345678901234567891';
  const first = schedulePack({ entries: [{ effective_from: '2027-03-15', value }] });
  assert.equal(evaluatePack(first, {}, { start: '2027-03-15' }).monthly_cost, value);
  assert.equal(evaluatePack(first, {}, { start: '2027-01-01' }).monthly_cost, value);
  // The 77eggs engine rounds each weighted segment when the first effective date is inside the period.
  assert.equal(evaluatePack(first, {}, { start: '2027-03-01' }).monthly_cost, '0.987654321012345678901234567890123456789');
});

test('prorates multiple transitions, shortened opening months, and leap months', () => {
  const pack = schedulePack({ entries: [
    { effective_from: '2027-01-01', value: '1' }, { effective_from: '2027-03-11', value: '2' },
    { effective_from: '2027-03-21', value: '4' },
  ] });
  assert.equal(evaluatePack(pack, {}, { start: '2027-03-01' }).monthly_cost, '2.387096774193548387096774193548387096774');
  assert.equal(evaluatePack(pack, {}, { start: '2027-03-10' }).monthly_cost, '2.954545454545454545454545454545454545455');
  const leapMonth = schedulePack({ entries: [
    { effective_from: '2028-02-01', value: '1' }, { effective_from: '2028-02-15', value: '2' },
    { effective_from: '2028-02-29', value: '2' },
  ] });
  assert.equal(evaluatePack(leapMonth, {}, { start: '2028-02-01' }).monthly_cost, '1.517241379310344827586206896551724137931');
});

test('formats calendar and rate expressions in the canonical formula syntax', () => {
  assert.equal(formatFormula({ op: 'year' }), 'year()');
  const expression = schedulePack().fragment.nodes.monthly_cost.expression;
  const canonical = 'rate_schedule(unit: rate, entries: [{effective_from: "2027-01-01", value: 0.015}, {effective_from: "2027-03-15", value: 0.0185}]';
  assert.equal(formatFormula(expression), canonical + ')');
  for (const prorate of ['days', 'none']) {
    assert.equal(formatFormula({ ...expression, prorate }), `${canonical}, prorate: ${prorate})`);
  }
});

test('rejects invalid calendar fields and schedule entries with their field paths', () => {
  assert.throws(() => evaluatePack(r2, {}, { start: '2027-02-30' }), /start.*real YYYY-MM-DD.*2027-02-30/);
  assert.throws(() => evaluatePack(r2, {}, { start: '2027-02-01T00:00:00Z' }), /start.*real YYYY-MM-DD/);
  const pack = schedulePack();
  const node = pack.fragment.nodes.monthly_cost;
  const expression = node.expression;
  for (const [override, error] of [
    [{ unit: 'unknown' }, /expression\.unit.*unknown ID/],
    [{ prorate: 'hours' }, /expression\.prorate.*days.*none/],
    [{ entries: [] }, /expression\.entries.*1 to 64 items/],
    [{ entries: Array(65).fill({ effective_from: '2027-01-01', value: '1' }) }, /expression\.entries.*1 to 64 items/],
    [{ entries: [{ effective_from: '2027-02-29', value: '1' }] }, /entries\[0\]\.effective_from.*real YYYY-MM-DD/],
    [{ entries: [{ effective_from: '2027-01-01', value: '1.00' }] }, /entries\[0\]\.value.*canonical decimal/],
    [{ entries: [{ effective_from: '2027-01-01', value: '1', units: 'usd' }] }, /entries\[0\]\.units is not supported/],
    [{ entries: [expression.entries[0], expression.entries[0]] }, /entries\[1\]\.effective_from.*strictly increasing/],
    [{ entries: [...expression.entries].reverse() }, /entries\[1\]\.effective_from.*2027-01-01 after 2027-03-15/],
  ]) {
    node.expression = { ...expression, ...override };
    assert.throws(() => validatePack(pack), error);
  }
  node.expression = expression;
  pack.fragment.nodes.calendar_year.expression = { op: 'year', unit: 'one' };
  assert.throws(() => validatePack(pack), /calendar_year\.expression\.unit is not supported/);
  pack.fragment.nodes.calendar_year.expression = { op: 'year' };
  pack.fragment.nodes.calendar_year.unit = 'usd';
  assert.throws(() => validatePack(pack), /calendar_year.*mismatched dimensions/);
});

test('evaluates both Cloudflare R2 v1.1.1 subscription schedules and preserves the December whole-block fixtures', () => {
  const pack = getPack(r2);
  assert.equal(pack.version, '1.1.1');
  assert.equal(pack.effective_until, '2028-01-01');
  const options = { start: '2026-12-01', months: 5 };
  const inputs = { storage_gb: '1010' };
  assert.deepEqual(evaluatePack(pack, inputs, options).monthly_cost, ['15', '18.5', '18.5', '18.5', '18.5']);
  assert.deepEqual(evaluatePack(pack, { ...inputs, existing_payg_subscription: '1' }, options).monthly_cost,
    ['15', '15', '15', marchCost, '18.5']);
  const fixtures = JSON.parse(read('packs/cloudflare-r2/conformance.json'));
  for (const sample of fixtures.cases) {
    assert.deepEqual(evaluatePack(pack, sample.inputs, { start: sample.start ?? options.start, months: sample.periods }).outputs,
      sample.expected, sample.id);
  }
  assert.throws(() => evaluatePack(pack, { existing_payg_subscription: '0.5' }), /existing_payg_subscription.*whole-number selector/);
});

test('projects Gemini 3.8 Flash across the January rate transition in the SDK and CLI', () => {
  const start = '2026-12-01';
  const projection = evaluatePack(gemini, geminiTokenUsage, { start, months: 2 });
  assert.deepEqual(projection.outputs, [flashDecember, flashJanuary]);
  assert.equal(projection.version, '1.2.0');
  const usageFlags = Object.entries(geminiTokenUsage).map(([id, value]) => `--${id}=${value}`);
  const dated = JSON.parse(succeed(cli('eval', gemini, `--start=${start}`, '--months=2', ...usageFlags, '--json')));
  assert.deepEqual(dated, projection);

  const januaryBatch = evaluatePack(gemini, { ...geminiTokenUsage, use_batch_api: '1' }, { start: '2027-01-01' });
  assert.deepEqual(januaryBatch.outputs, [flashDecember]);
});

test('rolls the default Gemini 3.8 Flash price forward at UTC year-end', context => {
  context.mock.timers.enable({ apis: ['Date'], now: Date.parse('2026-12-31T23:59:59.999Z') });
  const december = evaluatePack(gemini, geminiTokenUsage);
  assert.equal(december.start, '2026-12-01');
  assert.deepEqual(december.outputs, [flashDecember]);
  context.mock.timers.setTime(Date.parse('2027-01-01T00:00:00Z'));
  const january = evaluatePack(gemini, geminiTokenUsage);
  assert.equal(january.start, '2027-01-01');
  assert.deepEqual(january.outputs, [flashJanuary]);
});

test('prices Gemini 4 Neon and Carbon at 5% cache-read rates and halves every meter in batch mode', () => {
  const scenarios = [
    {
      tier: '4', name: 'Gemini 4 Neon',
      standard: { input_cost: '3', cached_input_cost: '0.15', output_cost: '15', monthly_cost: '18.15' },
      batch: { input_cost: '1.5', cached_input_cost: '0.075', output_cost: '7.5', monthly_cost: '9.075' },
    },
    {
      tier: '5', name: 'Gemini 4 Carbon',
      standard: { input_cost: '4', cached_input_cost: '0.2', output_cost: '20', monthly_cost: '24.2' },
      batch: { input_cost: '2', cached_input_cost: '0.1', output_cost: '10', monthly_cost: '12.1' },
    },
  ];
  const options = { start: '2026-12-01', months: 2 };
  for (const { tier, name, standard, batch } of scenarios) {
    const inputs = { ...geminiTokenUsage, model_tier: tier };
    assert.deepEqual(evaluatePack(gemini, inputs, options).outputs, [standard, standard], name);
    assert.deepEqual(evaluatePack(gemini, { ...inputs, use_batch_api: '1' }, options).outputs, [batch, batch], name);
  }
});

test('keeps Gemini model tier and batch mode as whole-number selectors', () => {
  assert.deepEqual([...integerSelectorIds(getPack(gemini).fragment)].sort(), ['model_tier', 'use_batch_api']);
  assert.throws(() => evaluatePack(gemini, { model_tier: '3.5' }), /model_tier.*whole-number selector from 0 to 5/);
  assert.throws(() => evaluatePack(gemini, { use_batch_api: '0.5' }), /use_batch_api.*whole-number selector from 0 to 1/);
});

function chargePack() {
  const pack = getPack(workers);
  const unit = (dimension, scale, label) => ({ dimension, scale, label });
  pack.name = '@example/metered-charge';
  pack.fragment = {
    units: {
      usd: unit({ currency: 1 }, '1', 'USD'),
      request: unit({ request: 1 }, '1', 'requests'),
      usd_per_request: unit({ currency: 1, request: -1 }, '1', 'USD per request'),
      one: unit({}, '1', '1'),
    },
    inputs: { usage: { ...pack.fragment.inputs.monthly_requests, unit: 'request' } },
    nodes: {
      monthly_cost: {
        title: 'Monthly cost', unit: 'usd', value_type: 'quantity', tags: [],
        expression: {
          op: 'charge', quantity: { op: 'input', input_id: 'usage' }, included: literal('10', 'request'),
          base: literal('3', 'usd'), minimum: literal('8', 'usd'), mode: 'graduated', quantity_unit: 'request',
          billing_key: 'monthly_pool', bands: [
            { up_to: '100', rate: literal('0.1', 'usd_per_request') },
            { up_to: null, rate: literal('0.25', 'usd_per_request') },
          ],
        },
      },
    },
    node_ports: {}, output_ports: { monthly_cost: 'monthly_cost' },
  };
  return pack;
}

test('evaluates graduated and volume charges, including scale, allowance, base, minimum, and exact boundaries', () => {
  const pack = chargePack();
  const inputs = { usage: ['0', '60', '110', '111'] };
  assert.deepEqual(evaluatePack(pack, inputs, { months: 4 }).monthly_cost, ['8', '8', '13', '13.25']);
  const charge = pack.fragment.nodes.monthly_cost.expression;
  charge.mode = 'volume';
  assert.deepEqual(evaluatePack(pack, inputs, { months: 4 }).monthly_cost, ['8', '8', '13', '28.25']);

  pack.fragment.units.k_request = { dimension: { request: 1 }, scale: '1000', label: 'thousand requests' };
  pack.fragment.units.usd_per_k_request = { dimension: { currency: 1, request: -1 }, scale: '0.001', label: 'USD per thousand requests' };
  charge.quantity_unit = 'k_request';
  charge.bands = [
    { up_to: '0.1', rate: literal('100', 'usd_per_k_request') },
    { up_to: null, rate: literal('250', 'usd_per_k_request') },
  ];
  assert.deepEqual(evaluatePack(pack, inputs, { months: 4 }).monthly_cost, ['8', '8', '13', '28.25']);
});

test('evaluates whole-block billing with a rounded dimensionless meter', () => {
  const pack = chargePack();
  Object.assign(pack.fragment.nodes.monthly_cost.expression, {
    quantity: { op: 'ceil', arg: {
      op: 'divide',
      left: { op: 'max', args: [literal('0', 'request'), { op: 'subtract', left: { op: 'input', input_id: 'usage' }, right: literal('10', 'request') }] },
      right: literal('100', 'request'),
    } },
    quantity_unit: 'one', included: literal('0', 'one'), base: literal('0', 'usd'), minimum: literal('0', 'usd'),
    bands: [{ up_to: '2', rate: literal('2', 'usd') }, { up_to: null, rate: literal('1', 'usd') }],
  });
  assert.deepEqual(evaluatePack(pack, { usage: ['10', '11', '210', '211'] }, { months: 4 }).monthly_cost, ['0', '2', '4', '5']);
});

test('uses 40 significant digits and rounds ties to even', () => {
  const pack = chargePack();
  const halfway = '0.' + '0'.repeat(39) + '5';
  const odd = '1.' + '0'.repeat(38) + '1';
  const even = '1.' + '0'.repeat(38) + '2';
  const node = pack.fragment.nodes.monthly_cost;
  node.expression = { op: 'add', args: [literal('1', 'usd'), literal(halfway, 'usd')] };
  assert.equal(evaluatePack(pack).monthly_cost, '1');
  node.expression.args[0].value = odd;
  assert.equal(evaluatePack(pack).monthly_cost, even);
});

test('identifies invalid contracts, inputs, and charge bands', () => {
  assert.throws(() => evaluatePack(workers, { workers_paid_plan: '2' }), /inputs\.workers_paid_plan.*maximum 1/);
  assert.throws(() => evaluatePack(workers, { monthly_requests: '1e6' }), /inputs\.monthly_requests.*canonical decimal/);
  assert.throws(() => evaluatePack(workers, { monthly_requests: ['100'] }, { months: 2 }), /exactly 2 monthly values/);
  assert.throws(() => evaluatePack(workers, {}, { months: 0 }), /months.*1 to 366/);
  const pack = chargePack();
  const expression = pack.fragment.nodes.monthly_cost.expression;
  expression.bands[0].up_to = '0';
  assert.throws(() => validatePack(pack), /bands\[0\]\.up_to.*positive/);
  expression.bands[0].up_to = '100';
  expression.bands[1].up_to = '100';
  assert.throws(() => validatePack(pack), /bands\[1\]\.up_to.*strictly increasing/);
  expression.bands[1].up_to = '200';
  assert.throws(() => validatePack(pack), /bands\[1\].*final band/);
  expression.bands[1].up_to = null;
  expression.bands[1].rate.unit = 'usd';
  assert.throws(() => validatePack(pack), /bands\[1\]\.rate.*dimensions/);
});

test('rejects fractional selector defaults and overrides while accepting decimal rates', () => {
  const rules = [
    [workers, 'workers_paid_plan', '0.5', '1'],
    ['cloudflare-d1', 'workers_paid_plan', '0.5', '1'],
    ['cloudflare-images', 'images_paid_plan', '0.5', '1'],
    ['clerk-auth', 'plan_tier', '1.5', '2'],
    ['modal-gpu', 'gpu_tier', '2.5', '5'],
    ['resend-email', 'transactional_plan_tier', '1.5', '8'],
  ];
  for (const [slug, input, value, maximum] of rules) {
    const pack = getPack(slug);
    const error = new RegExp(`inputs\\.${input}.*whole-number selector from 0 to ${maximum}`);
    assert.throws(() => evaluatePack(pack, { [input]: value }), error);
    pack.fragment.inputs[input].default.value = value;
    assert.throws(() => validatePack(pack), error);
  }
  assert.throws(() => evaluatePack('vercel', { cdn_pricing_mode: ['0', '0.5'] }, { months: 2 }),
    /inputs\.cdn_pricing_mode\[1\].*whole-number selector.*Received 0\.5/);
  assert.equal(evaluatePack('stripe-payments', { billing_revenue: '1000', billing_rate: '0.0065' }).monthly_cost, '6.5');

  const oneBased = chargePack();
  oneBased.fragment.inputs = {
    plan_tier: {
      ...getPack(workers).fragment.inputs.workers_paid_plan,
      title: 'Plan tier',
      definition: '1 = Starter, 2 = Growth, 3 = Scale.',
      default: { kind: 'scalar', value: '1' },
      minimum: '1',
      maximum: '3',
    },
  };
  oneBased.fragment.nodes.monthly_cost.expression = {
    op: 'if',
    condition: { op: 'eq', left: { op: 'input', input_id: 'plan_tier' }, right: literal('1', 'one') },
    then: literal('10', 'usd'),
    else: {
      op: 'if',
      condition: { op: 'eq', left: { op: 'input', input_id: 'plan_tier' }, right: literal('2', 'one') },
      then: literal('25', 'usd'),
      else: literal('50', 'usd'),
    },
  };
  assert.equal(evaluatePack(oneBased, { plan_tier: '1' }).monthly_cost, '10');
  assert.equal(evaluatePack(oneBased, { plan_tier: '2' }).monthly_cost, '25');
  assert.equal(evaluatePack(oneBased, { plan_tier: '3' }).monthly_cost, '50');
  assert.throws(() => evaluatePack(oneBased, { plan_tier: '1.5' }),
    /inputs\.plan_tier.*whole-number selector from 1 to 3.*Received 1\.5/);
  oneBased.fragment.inputs.plan_tier.default.value = '2.5';
  assert.throws(() => validatePack(oneBased),
    /inputs\.plan_tier\.default\.value.*whole-number selector from 1 to 3.*Received 2\.5/);
});

test('diffs rate and contract changes and compares exact per-month sample outputs', () => {
  const before = getPack(workers);
  const after = structuredClone(before);
  after.version = '1.0.2';
  after.fragment.nodes.base_cost.expression.then.value = '7';
  const change = diffPacks(before, after, { samples: [{ id: 'paid', months: 2, inputs: { monthly_requests: ['0', '11000000'] } }] });
  assert.deepEqual(change.metadata_changes.version, { before: '1.0.1', after: '1.0.2' });
  assert.equal(change.node_changes.changed[0].expression.after.then.value, '7');
  assert.equal(change.has_breaking_changes, false);
  assert.equal(change.hash_before, workersHash);
  assert.notEqual(change.hash_after, change.hash_before);
  assert.deepEqual(change.samples[0].periods.map(month => month.monthly_cost), [
    { before: '5', after: '7', delta: '2' },
    { before: '5.3', after: '7.3', delta: '2' },
  ]);
  assert.deepEqual(change.samples[0].periods[0].exceeds_free_tier, { before: false, after: false });

  delete after.fragment.output_ports.overage_cost;
  after.fragment.inputs.workers_paid_plan.maximum = '0';
  after.fragment.inputs.workers_paid_plan.default.value = '0';
  const breaking = diffPacks(before, after, { samples: [{ inputs: { workers_paid_plan: '1' } }] });
  assert.equal(breaking.has_breaking_changes, true);
  assert.deepEqual(breaking.output_port_changes.removed, ['overage_cost']);
  assert.deepEqual(breaking.input_changes.changed[0].maximum, { before: '1', after: '0' });
  assert.match(breaking.samples[0].after.error, /maximum 0/);
});

test('compares both versions at the requested sample start and keeps the default reproducible', () => {
  const after = getPack(r2);
  const before = structuredClone(after);
  before.fragment.nodes.standard_storage_rate.expression = literal('0.015', 'usd');
  const inputs = { storage_gb: '1010', existing_payg_subscription: '1' };
  const start = '2027-03-01';
  const diff = diffPacks(before, after, { samples: [{ inputs, start, months: 2 }, { inputs }] });
  assert.equal(diff.samples[0].start, start);
  assert.deepEqual(diff.samples[0].periods.map(period => period.monthly_cost), [
    { before: '15', after: marchCost, delta: '1.91935483870967741935483870967741935484' },
    { before: '15', after: '18.5', delta: '3.5' },
  ]);
  assert.deepEqual(diff.samples[1].periods[0].monthly_cost, { before: '15', after: '15', delta: '0' });
  assert.throws(() => diffPacks(before, after, { samples: [{ start: '2027-02-30' }] }), /samples\[0\]\.start.*real YYYY-MM-DD/);
});

test('upgrades the published Gemini v1.1.1 pack without breaking its inputs, ports, or tier assignments', () => {
  const before = JSON.parse(read('tests/fixtures/google-gemini-v1.1.1.json'));
  const after = getPack(gemini);
  const samples = ['0', '1', '2', '3'].map(model_tier => ({
    id: `tier-${model_tier}`, start: '2026-12-01', months: 2,
    inputs: { ...geminiTokenUsage, model_tier, input_rate_per_m: '4', output_rate_per_m: '6' },
  }));
  const diff = diffPacks(before, after, { samples });
  assert.equal(diff.hash_before, 'sha256:33f9b8a29ed3aede4784e166888c92864076b82d6376955b6cb371fa64efe9be');
  assert.equal(diff.has_breaking_changes, false);
  assert.deepEqual(diff.input_changes.added, []);
  assert.deepEqual(diff.input_changes.removed, []);
  assert.deepEqual(diff.output_port_changes, { added: [], removed: [], changed: [] });
  for (const sample of diff.samples) {
    const unchangedPeriods = sample.id === 'tier-1' ? sample.periods.slice(0, 1) : sample.periods;
    for (const period of unchangedPeriods) {
      for (const entry of Object.values(period)) {
        if (Object.hasOwn(entry, 'delta')) assert.equal(entry.delta, '0', sample.id);
        else assert.equal(entry.before, entry.after, sample.id);
      }
    }
  }
  assert.deepEqual(diff.samples[1].periods[1].monthly_cost, { before: '4.575', after: '9.15', delta: '4.575' });
});

test('upgrades Cloudflare R2 v1.1.0 to v1.1.1 with dedicated schedule nodes and zero math or interface drift', () => {
  const before = JSON.parse(read('tests/fixtures/cloudflare-r2-v1.1.0.json'));
  const after = getPack(r2);
  const samples = [
    { id: 'new-payg', start: '2026-12-01', months: 5, inputs: { storage_gb: '1010', existing_payg_subscription: '0' } },
    { id: 'existing-payg', start: '2026-12-01', months: 5, inputs: { storage_gb: '1010', existing_payg_subscription: '1' } },
  ];
  const diff = diffPacks(before, after, { samples });
  assert.equal(diff.has_breaking_changes, false);
  assert.deepEqual(diff.input_changes, { added: [], removed: [], changed: [] });
  assert.deepEqual(diff.output_port_changes, { added: [], removed: [], changed: [] });
  assert.deepEqual(diff.node_changes.added, ['standard_storage_rate_existing_payg', 'standard_storage_rate_new_payg']);
  for (const sample of diff.samples) {
    for (const period of sample.periods) {
      for (const entry of Object.values(period)) {
        if (Object.hasOwn(entry, 'delta')) assert.equal(entry.delta, '0', sample.id);
        else assert.equal(entry.before, entry.after, sample.id);
      }
    }
  }
});

test('upgrades Cloudflare Workers+D1+R2 v1.1.0 to v1.2.0 with the 2027 R2 schedule without breaking December outputs', () => {
  const before = JSON.parse(read('tests/fixtures/cloudflare-workers-d1-r2-v1.1.0.json'));
  const after = getPack('cloudflare-workers-d1-r2');
  const diff = diffPacks(before, after, {
    samples: [{ id: 'r2-transition', start: '2026-12-01', months: 2, inputs: { storage_gb: '1010' } }],
  });
  assert.equal(diff.has_breaking_changes, false);
  assert.deepEqual(diff.input_changes.added, ['existing_payg_subscription']);
  assert.deepEqual(diff.output_port_changes, { added: [], removed: [], changed: [] });
  assert.deepEqual(diff.samples[0].periods[0].monthly_cost, { before: '20', after: '20', delta: '0' });
  assert.deepEqual(diff.samples[0].periods[1].monthly_cost, { before: '20', after: '23.5', delta: '3.5' });
});

test('enforces dedicated, uniquely titled rate_schedule nodes and freshness coverage across the official catalog', () => {
  const legacyR2 = JSON.parse(read('tests/fixtures/cloudflare-r2-v1.1.0.json'));
  assert.throws(() => validateCatalogRateSchedules(legacyR2), /dedicate a single top-level rate_schedule/);

  const nested = schedulePack();
  nested.fragment.nodes.monthly_cost.expression = {
    op: 'multiply',
    args: [literal('1', 'one'), nested.fragment.nodes.monthly_cost.expression],
  };
  assert.throws(() => validateCatalogRateSchedules(nested), /dedicate a single top-level rate_schedule/);

  const duplicateTitles = schedulePack();
  duplicateTitles.fragment.nodes.second_cost = structuredClone(duplicateTitles.fragment.nodes.monthly_cost);
  assert.throws(() => validateCatalogRateSchedules(duplicateTitles), /share duplicate title/);

  const shortWindow = schedulePack();
  shortWindow.effective_until = '2027-03-15';
  assert.throws(() => validateCatalogRateSchedules(shortWindow), /effective_until.*strictly after/);
});

test('reads all eight stack presets with their package membership and shared input contracts', () => {
  assert.deepEqual(listStacks(), JSON.parse(read('stacks/presets.json')));
  assert.equal(listStacks().length, 8);
  const stack = getStack('cloudflare-full-stack');
  assert.equal(stack.packs[0].name, '@77eggs/cloudflare-workers');
  assert.equal(stack.shared_inputs.workers_paid_plan.default.value, '1');
  const added = [
    ['mobile-paywall-monetization', ['superwall', 'apple-app-store', 'google-play']],
    ['ai-usage-billing-stack', ['lago-billing', 'stripe-payments', 'openai-api']],
  ];
  for (const [id, slugs] of added) {
    const preset = getStack(id);
    assert.deepEqual(preset.packs.map(pack => pack.name), [...slugs, workers, 'cloudflare-d1'].map(slug => '@77eggs/' + slug));
    assert.deepEqual(preset.shared_inputs, stack.shared_inputs);
    for (const pack of preset.packs.slice(-2)) {
      assert.deepEqual(pack.shared_input_bindings, { workers_paid_plan: 'workers_paid_plan' });
    }
  }
  assert.equal(getStack('unknown'), undefined);
});

test('CLI lists and evaluates packs in text and JSON using both flag syntaxes', () => {
  accessSync(join(root, 'bin/cli.mjs'), constants.X_OK);
  assert.deepEqual(JSON.parse(succeed(cli('list', '--json'))), listPacks());
  assert.match(succeed(cli('list')), /cloudflare-workers  v1\.0\.1[\s\S]+exceeds_free_tier \(boolean\)/);
  const result = JSON.parse(succeed(cli('eval', '@77eggs/cloudflare-workers', '--monthly_requests=10500000', '--cpu_ms', '30500000', '--json')));
  assert.equal(result.monthly_cost, '5.16');
  assert.equal(result.outputs[0].exceeds_free_tier, true);
  assert.match(succeed(cli('eval', workers, '--workers_paid_plan=0')), /monthly_cost  0 USD/);
  const months = JSON.parse(succeed(cli('eval', workers, '--months=2', '--monthly_requests', '10000000,11000000', '--json')));
  assert.deepEqual(months.monthly_cost, ['5', '5.3']);
  assert.match(succeed(cli('eval', '--help')), /--start=YYYY-MM-DD/);
  const dated = JSON.parse(succeed(cli('eval', r2, '--start=2027-03-01', '--months', '2',
    '--storage_gb=1010', '--existing_payg_subscription', '1', '--json')));
  assert.equal(dated.start, '2027-03-01');
  assert.deepEqual(dated.monthly_cost, [marchCost, '18.5']);
  const invalidDate = cli('eval', r2, '--start', '2027-02-30');
  assert.equal(invalidDate.status, 1);
  assert.match(invalidDate.stderr, /start.*real YYYY-MM-DD.*2027-02-30/);
  const invalid = cli('eval', workers, '--cpu_ms', '--json');
  assert.equal(invalid.status, 1);
  assert.match(invalid.stderr, /--cpu_ms requires a value/);
});

test('CLI diffs package files, describes a stack, and validates every fixture', context => {
  const tmp = temporaryDirectory(context);
  const beforePath = join(root, `packs/${workers}/pack.json`);
  const afterPath = join(tmp, 'after.json');
  const after = getPack(workers);
  after.fragment.nodes.base_cost.expression.then.value = '6';
  writeFileSync(afterPath, JSON.stringify(after));
  const diff = JSON.parse(succeed(cli('diff', beforePath, afterPath, '--json')));
  assert.equal(diff.node_changes.changed[0].id, 'base_cost');
  assert.equal(diff.hash_after, hashPack(after));
  assert.match(succeed(cli('diff', beforePath, afterPath)), /5 \[usd\].*→.*6 \[usd\]/);
  const stack = JSON.parse(succeed(cli('stack', 'cloudflare-full-stack', '--json')));
  assert.equal(stack.stacks_url, 'https://77eggs.com/packs?tab=stacks');
  assert.equal(stack.packs[0].calculator_url, 'https://77eggs.com/packs/@77eggs/cloudflare-workers');
  assert.match(succeed(cli('stack', 'cloudflare-full-stack')), /Shared inputs[\s\S]+workers_paid_plan/);
  const packs = listPacks();
  const totals = { cases: 0, months: 0 };
  for (const { slug } of packs) {
    const { cases } = JSON.parse(read(`packs/${slug}/conformance.json`));
    totals.cases += cases.length;
    totals.months += cases.reduce((months, sample) => months + sample.periods, 0);
  }
  assert.equal(succeed(cli('validate')).trim(),
    `Validated ${packs.length} pricing packs, ${listStacks().length} stack presets, ${totals.cases} conformance cases, and ${totals.months} evaluated months.`);
});

test('documentation generation is idempotent and --check reports missing or stale files without writing', context => {
  succeed(run('scripts/build_docs.mjs', ['--check']));
  assert.match(read(`packs/${workers}/README.md`), /\| Input \| Title \| Role \| Unit \| Default \| Minimum \| Maximum \| Description \|/);
  assert.match(read(`packs/${workers}/README.md`), /\| `workers_paid_plan` \| Workers Paid plan \| `decision` \| `one` \|/);
  const r2Readme = read(`packs/${r2}/README.md`);
  assert.match(r2Readme, /### Scheduled rate transitions/);
  assert.match(r2Readme, /`0\.0185 \[usd\] from 2027-01-01`/);
  assert.match(r2Readme, /2027-03-15 \| `0\.0185` \| `usd` \| `days`/);
  assert.match(r2Readme, /\| `existing-payg-march-2027-prorated` \| 2026-12-01 \| 5 \|/);
  assert.match(read('stacks/README.md'), /\| Input \| Title \| Role \| Unit \| Default \| Minimum \| Maximum \| Description \|/);
  assert.match(read('stacks/README.md'), /\| `workers_paid_plan` \| Workers Paid plan \| `decision` \| `one` \|/);
  const tmp = temporaryDirectory(context);
  for (const entry of ['src', 'scripts', 'packs', 'stacks', 'manifest.json', 'README.md', 'llms.txt']) {
    cpSync(join(root, entry), join(tmp, entry), { recursive: true });
  }
  writeFileSync(join(tmp, 'llms.txt'), 'stale\n');
  rmSync(join(tmp, 'stacks/README.md'));
  const check = run('scripts/build_docs.mjs', ['--check'], tmp);
  assert.equal(check.status, 1);
  assert.match(check.stderr, /stacks\/README\.md, llms\.txt/);
  assert.equal(readFileSync(join(tmp, 'llms.txt'), 'utf8'), 'stale\n');
  assert.equal(existsSync(join(tmp, 'stacks/README.md')), false);
  assert.match(succeed(run('scripts/build_docs.mjs', [], tmp)), /2 files updated/);
  assert.match(succeed(run('scripts/build_docs.mjs', [], tmp)), /0 files updated/);
  succeed(run('scripts/build_docs.mjs', ['--check'], tmp));
});

test('evaluates, formats, and validates previous-period recurrences across months', () => {
  const doc = getPack(workers);
  doc.name = '@example/previous-carryover';
  doc.fragment.units.cents = { label: 'US cents', dimension: { currency: 1 }, scale: '0.01' };
  doc.fragment.nodes.balance = {
    title: 'Carried balance',
    value_type: 'quantity',
    unit: 'usd',
    tags: ['cost'],
    expression: {
      op: 'add',
      args: [
        { op: 'previous', node_id: 'balance', lag: 2, initial: { value: '500', unit: 'cents' } },
        literal('10', 'usd'),
      ],
    },
  };
  doc.fragment.output_ports.balance = 'balance';
  assert.equal(
    formatFormula(doc.fragment.nodes.balance.expression),
    'previous(balance, lag: 2, initial: 500 [cents]) + 10 [usd]',
  );
  const res = evaluatePack(doc, {}, { months: 5, start: '2026-12-01' });
  assert.deepEqual(res.outputs.map(month => month.balance), ['15', '15', '25', '25', '35']);

  const badLag = structuredClone(doc);
  badLag.fragment.nodes.balance.expression.args[0].lag = 0;
  assert.throws(() => validatePack(badLag), /lag/);

  const badUnit = structuredClone(doc);
  badUnit.fragment.nodes.balance.expression.args[0].initial.unit = 'one';
  assert.throws(() => validatePack(badUnit), /dimension|unit|type/i);
});
