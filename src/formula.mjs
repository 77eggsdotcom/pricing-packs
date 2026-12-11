const infix = new Map([
  ['or', ['OR', 1]], ['and', ['AND', 2]],
  ['eq', ['=', 4]], ['gt', ['>', 4]], ['gte', ['>=', 4]], ['lt', ['<', 4]], ['lte', ['<=', 4]],
  ['add', ['+', 5]], ['subtract', ['-', 5]], ['multiply', ['*', 6]], ['divide', ['/', 6]],
]);

export function formatFormula(expression, minimumPrecedence = 0) {
  const { op } = expression;
  const group = (text, precedence) => precedence < minimumPrecedence ? `(${text})` : text;
  const operator = infix.get(op);
  if (operator) {
    const [symbol, precedence] = operator;
    const args = expression.args ?? [expression.left, expression.right];
    const terms = args.map((arg, index) => {
      const needsGrouping = index > 0 || (expression.args ? arg.op === op : precedence === 4);
      return formatFormula(arg, precedence + Number(needsGrouping));
    });
    return group(terms.join(` ${symbol} `), precedence);
  }

  switch (op) {
    case 'literal': return group(`${expression.value} [${expression.unit}]`, expression.value.startsWith('-') ? 7 : 9);
    case 'year': return 'year()';
    case 'rate_schedule': {
      const entries = expression.entries.map(entry => `{effective_from: ${JSON.stringify(entry.effective_from)}, value: ${entry.value}}`);
      const mode = expression.prorate === undefined ? '' : `, prorate: ${expression.prorate}`;
      return `rate_schedule(unit: ${expression.unit}, entries: [${entries.join(', ')}]${mode})`;
    }
    case 'boolean': return String(expression.value);
    case 'input': return `input(${expression.input_id})`;
    case 'ref': return `ref(${expression.node_id})`;
    case 'previous': {
      const { node_id, lag, initial } = expression;
      return `previous(${node_id}, lag: ${lag}, initial: ${formatFormula({ op: 'literal', ...initial })})`;
    }
    case 'negate': {
      const term = expression.arg.op === 'literal' ? `(${formatFormula(expression.arg)})` : formatFormula(expression.arg, 8);
      return group(`-${term}`, 7);
    }
    case 'not': return group(`NOT ${formatFormula(expression.arg, 3)}`, 3);
    case 'abs':
    case 'ceil':
    case 'floor': return `${op}(${formatFormula(expression.arg)})`;
    case 'max':
    case 'min': return `${op}(${expression.args.map(arg => formatFormula(arg)).join(', ')})`;
    case 'if': return `if(${formatFormula(expression.condition)}, ${formatFormula(expression.then)}, ${formatFormula(expression.else)})`;
    case 'charge': {
      const bands = expression.bands.map(band => `{up_to: ${band.up_to ?? 'unbounded'}, rate: ${formatFormula(band.rate)}}`);
      const operands = ['quantity', 'included', 'base', 'minimum'].map(key => `${key}: ${formatFormula(expression[key])}`);
      return `charge(${[...operands, `mode: ${expression.mode}`, `bands: [${bands.join(', ')}]`,
        `billing_key: ${expression.billing_key}`, `quantity_unit: ${expression.quantity_unit}`].join(', ')})`;
    }
    case 'window_aggregate': {
      const { node_id, kind, window } = expression;
      if (window !== undefined) return `rolling_${kind}(${node_id}, ${window})`;
      return `${kind === 'sum' ? 'cumulative_sum' : `running_${kind}`}(${node_id})`;
    }
    default: throw new Error(`Cannot document formula operator ${op}`);
  }
}
