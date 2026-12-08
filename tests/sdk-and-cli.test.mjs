import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { constants, accessSync, cpSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import {
  canonicalJson, diffPacks, evaluatePack, getPack, getStack, hashPack, listPacks, listStacks, validatePack,
} from '@77eggs/pricing-packs';

const root = fileURLToPath(new URL('../', import.meta.url));
const read = file => readFileSync(join(root, file), 'utf8');
const workers = 'cloudflare-workers';
const workersHash = 'sha256:c4187505405da2ca63edc67ed55ed99b5042c8c5e6d9304a09d55c3cef55b973';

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

test('lists all 53 packs and reproduces their canonical bytes and manifest hashes', () => {
  const manifest = JSON.parse(read('manifest.json'));
  const entries = listPacks();
  assert.equal(entries.length, 53);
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
  const result = evaluatePack('@77eggs/cloudflare-workers', { monthly_requests: '10500000', cpu_ms: '30500000' });
  assert.deepEqual(result, {
    pack: '@77eggs/cloudflare-workers', version: '1.0.1', package_hash: workersHash, months: 1,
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
