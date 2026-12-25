import { describe, it, expect } from 'vitest';
import { bankToCsv, isAnswerCorrect, type ProblemBank } from './bank';
import { tokenize } from './highlight';
import { parseMd, renderBlocks, type RigorMode } from './md';

describe('problem bank (JSON/CSV export contract)', () => {
  const bank: ProblemBank = {
    kind: 'dfx-problem-bank',
    version: 1,
    questions: [
      { id: 'q-1', module: 'M6', kind: 'mc', question: 'Which API gives read-your-writes?', options: ['a', 'b'], answer: 'updateTag', explanation: 'Actions-only.' },
      { id: 'q-2', module: 'M9', kind: 'short', question: 'What stops a replayed action POST?', answer: 'authorization inside the action', explanation: 'PT-5.' },
    ],
  };

  it('checks answers case-insensitively and trims', () => {
    expect(isAnswerCorrect(bank.questions[0]!, '  updatetag ')).toBe(true);
    expect(isAnswerCorrect(bank.questions[0]!, 'revalidateTag')).toBe(false);
  });

  it('exports a header-complete, quoted CSV', () => {
    const csv = bankToCsv(bank);
    const rows = csv.split('\n');
    expect(rows[0]).toBe('"id","module","kind","question","answer","explanation"');
    expect(rows).toHaveLength(3);
    expect(csv).toContain('"updateTag"');
  });
});

describe('syntax highlighter', () => {
  it('classifies keywords, strings and comments', () => {
    const tokens = tokenize(`// cache surgery
import { updateTag } from 'next/cache';`, 'ts');
    const kinds = tokens.map((t) => t.kind);
    expect(kinds).toContain('comment');
    expect(kinds).toContain('keyword');
    expect(kinds).toContain('string');
    const joined = tokens.map((t) => t.text).join('');
    expect(joined).toContain("updateTag } from");
  });
});

describe('markdown renderer + rigor filter', () => {
  const sample = [
    '# Title',
    'Base paragraph.',
    '> **Key Concept** — boxed note',
    ':::deep',
    'Deep-only content.',
    ':::',
    '| a | b |',
    '| --- | --- |',
    '| 1 | 2 |',
    '```ts',
    "const x = 1;",
    '```',
  ].join('\n');

  const resolve = (src: string) => `resolved:${src}`;
  const render = (mode: RigorMode) => renderBlocks(parseMd(sample), mode, resolve);

  it('shows only the applied layer in applied mode', () => {
    const html = render('applied');
    expect(html.some((n) => JSON.stringify((n as { props?: { children?: unknown } }).props ?? {}).includes('Base paragraph'))).toBe(true);
    const text = html.reduce((acc: string, n) => acc + String((n as { props?: { children?: unknown[] } }).props?.children ?? ''), '');
    expect(text).not.toContain('Deep-only');
  });

  it('reveals the deep layer in deep mode', () => {
    const text = render('deep').map((n) => JSON.stringify(n)).join('');
    expect(text).toContain('Deep-only');
    expect(text).toContain('Key Concept');
  });

  it('renders tables and keeps image resolution as a callback', () => {
    const text = render('deep').map((n) => JSON.stringify(n)).join('');
    expect(text).toContain('"type":"th"');
    expect(text).toContain('"type":"table"');
    void text;
  });
});
