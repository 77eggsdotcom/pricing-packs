export type DecimalString = string;
export type PackageHash = `sha256:${string}`;
export type PackInputs = Readonly<Record<string, DecimalString | readonly DecimalString[]>>;
export type PortValue = DecimalString | boolean;
export type PackOutputs = Record<string, PortValue> & { monthly_cost: DecimalString };

export interface UnitDefinition {
  dimension: Record<string, number>;
  scale: DecimalString;
}

export interface Unit extends UnitDefinition {
  label: string;
}

export interface InputContract {
  title: string;
  definition: string;
  unit: string;
  shape: 'scalar';
  role: 'decision' | 'assumption' | 'reference';
  scope: 'shared';
  default: { kind: 'scalar'; value: DecimalString } | null;
  minimum?: DecimalString;
  maximum?: DecimalString;
  candidate_ids?: string[];
  population: string;
  aggregation: string;
  locked: boolean;
}

export interface ChargeExpression {
  op: 'charge';
  quantity: Expression;
  included: Expression;
  base: Expression;
  minimum: Expression;
  mode: 'graduated' | 'volume';
  bands: Array<{ up_to: DecimalString | null; rate: Expression }>;
  billing_key: string;
  quantity_unit: string;
}

export interface RateScheduleExpression {
  op: 'rate_schedule';
  unit: string;
  prorate?: 'days' | 'none';
  entries: Array<{ effective_from: string; value: DecimalString }>;
}

export type Expression =
  | { op: 'literal'; value: DecimalString; unit: string }
  | { op: 'year' }
  | { op: 'boolean'; value: boolean }
  | { op: 'input'; input_id: string }
  | { op: 'ref'; node_id: string }
  | { op: 'previous'; node_id: string; lag: number; initial: { value: DecimalString; unit: string } }
  | { op: 'add' | 'multiply' | 'min' | 'max' | 'and' | 'or'; args: Expression[] }
  | { op: 'subtract' | 'divide' | 'eq' | 'gt' | 'gte' | 'lt' | 'lte'; left: Expression; right: Expression }
  | { op: 'abs' | 'ceil' | 'floor' | 'negate' | 'not'; arg: Expression }
  | { op: 'if'; condition: Expression; then: Expression; else: Expression }
  | { op: 'window_aggregate'; node_id: string; kind: 'sum' | 'avg' | 'min' | 'max'; window?: number }
  | ChargeExpression
  | RateScheduleExpression;

export interface FormulaNode {
  title: string;
  unit: string;
  value_type: 'quantity' | 'boolean';
  tags: string[];
  expression: Expression;
}

export interface PackFragment {
  units: Record<string, Unit>;
  inputs: Record<string, InputContract>;
  nodes: Record<string, FormulaNode>;
  output_ports: Record<string, string> & { monthly_cost: string };
  node_ports: Record<string, never>;
}

export interface PackDocument {
  schema_version: '1.0.0';
  name: string;
  version: string;
  publisher: string;
  kind: 'pricing_pack';
  description: string;
  license: string;
  source_references: string[];
  engine_compatibility: string[];
  fragment: PackFragment;
  execution: 'declarative';
  permissions: [];
  conformance_cases: string[];
  tags?: string[];
  effective_from?: string;
  effective_until?: string;
  instructions?: string;
}

export interface OutputPort {
  node_id: string;
  title: string;
  unit: string;
  value_type: FormulaNode['value_type'];
}

export interface PackSummary {
  slug: string;
  name: string;
  version: string;
  package_hash: PackageHash;
  description: string;
  output_ports: Record<string, OutputPort> & { monthly_cost: OutputPort };
}

export interface StackComponent {
  name: string;
  namespace: string;
  shared_input_bindings?: Record<string, string>;
}

export interface StackPreset {
  id: string;
  title: string;
  category: string;
  description: string;
  packs: StackComponent[];
  shared_inputs?: Record<string, InputContract>;
}

export interface EvaluationOptions {
  /** Number of modeled calendar months, from 1 through 366. Defaults to 1. */
  months?: number;
  /** YYYY-MM-DD. Evaluation defaults to the first day of the current UTC month. */
  start?: string;
}

export interface EvaluationResult<Months extends number = number> {
  pack: string;
  version: string;
  package_hash: PackageHash;
  /** Calendar date on which the first modeled period begins. */
  start?: string;
  months: Months;
  /** One output map per month, ordered from the first month. */
  outputs: Months extends 1 ? [PackOutputs] : PackOutputs[];
  /** One scalar for a single month or one entry per month for a projection. */
  monthly_cost: number extends Months ? DecimalString | DecimalString[] : Months extends 1 ? DecimalString : DecimalString[];
}

export interface FieldChange<Value> {
  before: NonNullable<Value> | null;
  after: NonNullable<Value> | null;
}

export type ChangedFields<Fields> = { [Field in keyof Fields]?: FieldChange<Fields[Field]> };

export interface CollectionChanges<Fields> {
  added: string[];
  removed: string[];
  changed: Array<{ id: string } & ChangedFields<Fields>>;
}

export interface DiffSample extends EvaluationOptions {
  id?: string;
  description?: string;
  inputs?: PackInputs;
}

export interface DiffOptions {
  samples?: readonly DiffSample[];
}

export interface PortDelta {
  before: PortValue | null;
  after: PortValue | null;
  /** The exact difference for quantity ports with compatible units. */
  delta?: DecimalString;
}

export type SampleEvaluation = { outputs: PackOutputs[] } | { error: string };

export type SampleComparison = { id: string; description?: string; inputs: PackInputs; months: number; start?: string } & (
  | { periods: Array<Record<string, PortDelta>> }
  | { before: SampleEvaluation; after: SampleEvaluation }
);

export interface PackDiff {
  metadata_changes: ChangedFields<Omit<PackDocument, 'fragment' | 'source_references'>> & {
    source_references: { added: string[]; removed: string[] };
  };
  input_changes: CollectionChanges<InputContract & { unit_definition: UnitDefinition }>;
  node_changes: CollectionChanges<FormulaNode & { unit_definition: UnitDefinition }>;
  output_port_changes: CollectionChanges<OutputPort & { unit_definition: UnitDefinition }>;
  hash_before: PackageHash;
  hash_after: PackageHash;
  has_breaking_changes: boolean;
  samples: SampleComparison[];
}

/** Evaluate a catalog pack or a validated package document. Invalid inputs throw an error. */
export function evaluatePack(packOrSlug: PackDocument | string, inputs?: PackInputs, options?: { months?: 1; start?: string }): EvaluationResult<1>;
export function evaluatePack<Months extends number>(packOrSlug: PackDocument | string, inputs: PackInputs | undefined, options: { months: Months; start?: string }): EvaluationResult<Months>;
export function evaluatePack(packOrSlug: PackDocument | string, inputs?: PackInputs, options?: EvaluationOptions): EvaluationResult;
export function listPacks(): PackSummary[];
/** Looks up a bundled package document by slug or scoped name. */
export function getPack(slugOrName: string): PackDocument | undefined;
export function diffPacks(beforeDoc: PackDocument, afterDoc: PackDocument, options?: DiffOptions): PackDiff;
export function listStacks(): StackPreset[];
export function getStack(id: string): StackPreset | undefined;
/** Returns the document and throws with its field path when validation fails. */
export function validatePack(doc: unknown, path?: string): PackDocument;
/** Returns sorted, compact JSON for a JSON-compatible value. */
export function canonicalJson(value: unknown): string;
export function hashPack(doc: PackDocument): PackageHash;
