export interface ParsedCommand {
  raw: string;
  name: string;
  args: string[];
  flags: Record<string, string | boolean>;
}

/**
 * Split a shell line on `;` or `&&` while respecting single & double quotes.
 */
export function splitCommandChain(input: string): string[] {
  const segments: string[] = [];
  let current = '';
  let quote: "'" | '"' | null = null;

  for (let i = 0; i < input.length; i += 1) {
    const ch = input[i];
    const next = input[i + 1];

    if (quote) {
      if (ch === '\\' && quote === '"' && next) {
        current += ch + next;
        i += 1;
        continue;
      }
      if (ch === quote) quote = null;
      current += ch;
      continue;
    }

    if (ch === "'" || ch === '"') {
      quote = ch;
      current += ch;
      continue;
    }

    if (ch === ';') {
      if (current.trim()) segments.push(current.trim());
      current = '';
      continue;
    }

    if (ch === '&' && next === '&') {
      if (current.trim()) segments.push(current.trim());
      current = '';
      i += 1;
      continue;
    }

    current += ch;
  }

  if (current.trim()) segments.push(current.trim());
  return segments;
}

/**
 * Tokenize a single command string respecting quotes and escapes.
 */
export function tokenize(input: string): string[] {
  const tokens: string[] = [];
  let current = '';
  let quote: "'" | '"' | null = null;

  for (let i = 0; i < input.length; i += 1) {
    const ch = input[i];
    const next = input[i + 1];

    if (quote) {
      if (ch === '\\' && quote === '"' && next) {
        current += next;
        i += 1;
        continue;
      }
      if (ch === quote) {
        quote = null;
        continue;
      }
      current += ch;
      continue;
    }

    if (ch === "'" || ch === '"') {
      quote = ch;
      continue;
    }

    if (/\s/.test(ch)) {
      if (current.length > 0) {
        tokens.push(current);
        current = '';
      }
      continue;
    }

    current += ch;
  }

  if (current.length > 0) {
    tokens.push(current);
  }

  return tokens;
}

export function parseCommand(raw: string): ParsedCommand | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;

  const tokens = tokenize(trimmed);
  if (tokens.length === 0) return null;

  const [cmd, ...rest] = tokens;
  const args: string[] = [];
  const flags: Record<string, string | boolean> = {};

  for (let i = 0; i < rest.length; i += 1) {
    const token = rest[i];
    if (token.startsWith('--') && token.length > 2) {
      const eqIdx = token.indexOf('=');
      if (eqIdx !== -1) {
        const key = token.slice(2, eqIdx);
        const value = token.slice(eqIdx + 1);
        flags[key] = value;
      } else {
        const key = token.slice(2);
        flags[key] = true;
      }
    } else if (token.startsWith('-') && token.length > 1 && !/^-\d+$/.test(token)) {
      const chars = token.slice(1);
      if (chars.length === 1 && rest[i + 1] && !rest[i + 1].startsWith('-') && (chars === 'n' || chars === 'l')) {
        flags[chars] = rest[i + 1];
        i += 1;
      } else {
        for (const ch of chars) {
          flags[ch] = true;
        }
      }
    } else {
      args.push(token);
    }
  }

  return {
    raw: trimmed,
    name: cmd.toLowerCase(),
    args,
    flags,
  };
}
