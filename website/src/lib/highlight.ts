// Lightweight syntax highlighter (zero dependencies, FOSS pipeline).
// Tokenizes a small set of languages into spans; content is authored in this
// repository, and every token is escaped before highlighting.
export type Token = { text: string; kind: 'plain' | 'keyword' | 'string' | 'comment' | 'number' | 'fn' };

const KEYWORDS = new Set([
  'import', 'from', 'export', 'default', 'const', 'let', 'var', 'function', 'return', 'async', 'await',
  'if', 'else', 'for', 'while', 'new', 'class', 'extends', 'interface', 'type', 'enum', 'try', 'catch',
  'finally', 'throw', 'switch', 'case', 'break', 'continue', 'of', 'in', 'as', 'this', 'super', 'void',
  'true', 'false', 'null', 'undefined', 'npm', 'npx', 'node', 'cd', 'ls', 'mkdir', 'git', 'curl', 'use',
  'cache', 'server', 'client',
]);

export function tokenize(code: string, lang: string): Token[] {
  const tokens: Token[] = [];
  const isShell = lang === 'bash' || lang === 'sh' || lang === 'shell' || lang === 'terminal';
  const re = new RegExp(
    [
      isShell ? '(^#.*$)' : '(\\/\\/.*$)',
      "('(?:[^'\\\\]|\\\\.)*'|\"(?:[^\"\\\\]|\\\\.)*\"|`(?:[^`\\\\]|\\\\.)*`)",
      '(\\b\\d+(?:\\.\\d+)?\\b)',
      '([A-Za-z_$][\\w$]*)',
    ].join('|'),
    'gm',
  );

  let last = 0;
  let match: RegExpExecArray | null;
  while ((match = re.exec(code))) {
    if (match.index > last) tokens.push({ text: code.slice(last, match.index), kind: 'plain' });
    if (match[1]) tokens.push({ text: match[1], kind: 'comment' });
    else if (match[2]) tokens.push({ text: match[2], kind: 'string' });
    else if (match[3]) tokens.push({ text: match[3], kind: 'number' });
    else if (match[4]) {
      const after = code.slice(match.index + match[4].length, match.index + match[4].length + 1);
      const kind = KEYWORDS.has(match[4]) ? 'keyword' : after === '(' ? 'fn' : 'plain';
      tokens.push({ text: match[4], kind });
    }
    last = match.index + match[0].length;
  }
  if (last < code.length) tokens.push({ text: code.slice(last), kind: 'plain' });
  return tokens;
}

export const TOKEN_COLORS: Record<Token['kind'], string> = {
  plain: '#dbe7f2',
  keyword: '#7dd3fc',
  string: '#fbbf77',
  comment: '#6b8aa5',
  number: '#c4b5fd',
  fn: '#93e0cf',
};
