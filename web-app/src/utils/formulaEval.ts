/**
 * Safe recursive-descent arithmetic evaluator (no eval / new Function).
 * Supports +, -, *, /, ^, parentheses, decimal numbers, and named variables.
 */
export function evaluateFormula(expression: string, variables: Record<string, number>): number {
  const sanitized = expression.replace(/×/g, '*').replace(/÷/g, '/').replace(/\^/g, '**');
  const tokens: string[] = [];
  let i = 0;

  while (i < sanitized.length) {
    const ch = sanitized[i];
    if (/\s/.test(ch)) {
      i += 1;
      continue;
    }
    if (ch === '*' && sanitized[i + 1] === '*') {
      tokens.push('^');
      i += 2;
      continue;
    }
    if ('+-*/()^'.includes(ch)) {
      tokens.push(ch);
      i += 1;
      continue;
    }
    if (/[0-9.]/.test(ch)) {
      let num = '';
      while (i < sanitized.length && /[0-9.]/.test(sanitized[i])) {
        num += sanitized[i++];
      }
      tokens.push(num);
      continue;
    }
    if (/[A-Za-z_]/.test(ch)) {
      let ident = '';
      while (i < sanitized.length && /[A-Za-z0-9_]/.test(sanitized[i])) {
        ident += sanitized[i++];
      }
      if (!(ident in variables)) {
        throw new Error(`Unknown variable: ${ident}`);
      }
      tokens.push(String(variables[ident]));
      continue;
    }
    throw new Error(`Unsupported token: ${ch}`);
  }

  let pos = 0;
  const peek = () => tokens[pos];
  const consume = () => tokens[pos++];

  function parseExpression(): number {
    let left = parseTerm();
    while (peek() === '+' || peek() === '-') {
      const op = consume();
      const right = parseTerm();
      left = op === '+' ? left + right : left - right;
    }
    return left;
  }

  function parseTerm(): number {
    let left = parsePower();
    while (peek() === '*' || peek() === '/') {
      const op = consume();
      const right = parsePower();
      if (op === '/') {
        left = right === 0 ? 0 : left / right;
      } else {
        left = left * right;
      }
    }
    return left;
  }

  function parsePower(): number {
    let base = parseUnary();
    if (peek() === '^') {
      consume();
      const exp = parsePower();
      base = Math.pow(base, exp);
    }
    return base;
  }

  function parseUnary(): number {
    if (peek() === '+') {
      consume();
      return parseUnary();
    }
    if (peek() === '-') {
      consume();
      return -parseUnary();
    }
    return parsePrimary();
  }

  function parsePrimary(): number {
    const tok = peek();
    if (tok === undefined) {
      throw new Error('Unexpected end of expression');
    }
    if (tok === '(') {
      consume();
      const val = parseExpression();
      if (peek() !== ')') {
        throw new Error('Missing closing parenthesis');
      }
      consume();
      return val;
    }
    consume();
    const num = Number(tok);
    if (Number.isNaN(num)) {
      throw new Error(`Invalid number: ${tok}`);
    }
    return num;
  }

  const result = parseExpression();
  if (pos < tokens.length) {
    throw new Error(`Unexpected trailing token: ${tokens[pos]}`);
  }
  return Number.isFinite(result) ? result : 0;
}

export function formatFormulaNumber(val: number): string {
  if (Math.abs(val) >= 100) return val.toFixed(0);
  if (Number.isInteger(val)) return String(val);
  return val.toFixed(2).replace(/\.?0+$/, '');
}
