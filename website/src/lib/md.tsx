// Markdown → React renderer with rigor-tier filtering.
// Author once, filter at render: `:::deep` / `:::analytical` blocks carry the
// deeper layers; the persisted rigor mode decides what is shown.
import type { ReactNode } from 'react';
import { tokenize, TOKEN_COLORS } from './highlight';

export type RigorMode = 'applied' | 'analytical' | 'deep';
export const RIGOR_ORDER: Record<RigorMode, number> = { applied: 0, analytical: 1, deep: 2 };

type Inline = { text: string; b?: boolean; i?: boolean; code?: boolean };
type Block =
  | { kind: 'heading'; level: number; text: string; id: string }
  | { kind: 'para'; runs: Inline[] }
  | { kind: 'list'; ordered: boolean; items: Inline[][] }
  | { kind: 'table'; header: string[]; rows: string[][] }
  | { kind: 'code'; lang: string; lines: string[] }
  | { kind: 'quote'; label: string; runs: Inline[] }
  | { kind: 'rigor'; tier: RigorMode; runs: Inline[] }
  | { kind: 'image'; caption: string; src: string };

function slugOf(text: string): string {
  return text.toLowerCase().replace(/[^\w\s-]/g, '').trim().replace(/\s+/g, '-');
}

export function parseInline(s: string): Inline[] {
  const runs: Inline[] = [];
  const re = /(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`)/g;
  let last = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(s))) {
    if (m.index > last) runs.push({ text: s.slice(last, m.index) });
    const tok = m[0];
    if (tok.startsWith('**')) runs.push({ text: tok.slice(2, -2), b: true });
    else if (tok.startsWith('`')) runs.push({ text: tok.slice(1, -1), code: true });
    else runs.push({ text: tok.slice(1, -1), i: true });
    last = m.index + tok.length;
  }
  if (last < s.length) runs.push({ text: s.slice(last) });
  return runs;
}

export function parseMd(src: string): Block[] {
  const lines = src.split('\n');
  const blocks: Block[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];
    if (!line.trim()) { i++; continue; }

    if (line.startsWith('```')) {
      const lang = line.slice(3).trim();
      const buf: string[] = [];
      i++;
      while (i < lines.length && !lines[i].startsWith('```')) { buf.push(lines[i]); i++; }
      i++;
      blocks.push({ kind: 'code', lang, lines: buf });
      continue;
    }

    if (line.startsWith(':::')) {
      const tierRaw = line.slice(3).trim() || 'deep';
      const tier: RigorMode = tierRaw === 'analytical' ? 'analytical' : 'deep';
      const buf: string[] = [];
      i++;
      while (i < lines.length && !lines[i].startsWith(':::')) { buf.push(lines[i]); i++; }
      i++;
      blocks.push({ kind: 'rigor', tier, runs: parseInline(buf.join(' ')) });
      continue;
    }

    if (line.startsWith('|')) {
      const rows: string[][] = [];
      while (i < lines.length && lines[i].startsWith('|')) {
        const cells = lines[i].split('|').slice(1, -1).map((c) => c.trim());
        if (!cells.every((c) => /^:?-{2,}:?$/.test(c) || c === '')) rows.push(cells);
        i++;
      }
      if (rows.length >= 2) blocks.push({ kind: 'table', header: rows[0], rows: rows.slice(1) });
      continue;
    }

    const img = line.match(/^!\[(.*)\]\((.*)\)$/);
    if (img) { blocks.push({ kind: 'image', caption: img[1], src: img[2] }); i++; continue; }

    const h = line.match(/^(#{1,4})\s+(.*)$/);
    if (h) { blocks.push({ kind: 'heading', level: h[1].length, text: h[2].replace(/[*`]/g, ''), id: slugOf(h[2]) }); i++; continue; }

    if (line.startsWith('>')) {
      const buf: string[] = [];
      while (i < lines.length && lines[i].startsWith('>')) { buf.push(lines[i].replace(/^>\s?/, '')); i++; }
      const joined = buf.join(' ');
      const labelMatch = joined.match(/^\*\*(.+?)\*\*\s*[—-]\s*(.*)$/s);
      blocks.push({ kind: 'quote', label: labelMatch ? labelMatch[1] : 'Note', runs: parseInline(labelMatch ? labelMatch[2] : joined) });
      continue;
    }

    if (/^[-*]\s+/.test(line)) {
      const items: Inline[][] = [];
      while (i < lines.length && /^[-*]\s+/.test(lines[i])) { items.push(parseInline(lines[i].replace(/^[-*]\s+/, ''))); i++; }
      blocks.push({ kind: 'list', ordered: false, items });
      continue;
    }

    if (/^\d+\.\s+/.test(line)) {
      const items: Inline[][] = [];
      while (i < lines.length && /^\d+\.\s+/.test(lines[i])) { items.push(parseInline(lines[i].replace(/^\d+\.\s+/, ''))); i++; }
      blocks.push({ kind: 'list', ordered: true, items });
      continue;
    }

    if (/^---+\s*$/.test(line)) { i++; continue; }

    const buf = [line];
    i++;
    while (i < lines.length && lines[i].trim() && !/^(```|:::|\||#|> |- |\* |\d+\. |!\[|---)/.test(lines[i])) {
      buf.push(lines[i]); i++;
    }
    blocks.push({ kind: 'para', runs: parseInline(buf.join(' ')) });
  }
  return blocks;
}

function inlineToNode(runs: Inline[], key: string): ReactNode {
  return runs.map((r, idx) => {
    if (r.code) return <code key={`${key}-${idx}`}>{r.text}</code>;
    if (r.b) return <strong key={`${key}-${idx}`}>{r.text}</strong>;
    if (r.i) return <em key={`${key}-${idx}`}>{r.text}</em>;
    return <span key={`${key}-${idx}`}>{r.text}</span>;
  });
}

function escapeHtml(text: string): string {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function CodeBlock({ lang, lines }: { lang: string; lines: string[] }) {
  const code = lines.join('\n');
  const tokens = tokenize(code, lang);
  return (
    <pre><code>{tokens.map((t, i) => (
      <span key={i} style={{ color: TOKEN_COLORS[t.kind] }}>{escapeHtml(t.text)}</span>
    ))}</code></pre>
  );
}

const QUOTE_STYLES: Record<string, string> = {
  'Key Concept': 'border-cyan-400/70 bg-cyan-500/10',
  Pitfall: 'border-amber-500/70 bg-amber-500/10',
  'Field Note': 'border-emerald-500/70 bg-emerald-500/10',
  'Trainer note': 'border-violet-400/70 bg-violet-500/10',
};

export function renderBlocks(blocks: Block[], mode: RigorMode, resolveImage: (src: string) => string): ReactNode[] {
  const out: ReactNode[] = [];
  let key = 0;
  for (const b of blocks) {
    const k = `b${key++}`;
    if (b.kind === 'heading') {
      const Tag = (['h1', 'h2', 'h3', 'h4'][b.level - 1] ?? 'h3') as 'h1' | 'h2' | 'h3' | 'h4';
      out.push(<Tag key={k} id={b.id}>{b.text}</Tag>);
    } else if (b.kind === 'para') {
      out.push(<p key={k}>{inlineToNode(b.runs, k)}</p>);
    } else if (b.kind === 'list') {
      const items = b.items.map((item, idx) => <li key={`${k}-${idx}`}>{inlineToNode(item, `${k}-${idx}`)}</li>);
      out.push(b.ordered ? <ol key={k}>{items}</ol> : <ul key={k}>{items}</ul>);
    } else if (b.kind === 'table') {
      out.push(
        <div key={k} className="overflow-x-auto my-4">
          <table>
            <thead><tr>{b.header.map((h, idx) => <th key={idx}>{h}</th>)}</tr></thead>
            <tbody>
              {b.rows.map((row, rIdx) => (
                <tr key={rIdx}>{row.map((cell, cIdx) => <td key={cIdx}>{inlineToNode(parseInline(cell), `${k}-${rIdx}-${cIdx}`)}</td>)}</tr>
              ))}
            </tbody>
          </table>
        </div>,
      );
    } else if (b.kind === 'code') {
      out.push(<CodeBlock key={k} lang={b.lang} lines={b.lines} />);
    } else if (b.kind === 'quote') {
      const style = QUOTE_STYLES[b.label] ?? 'border-slate-400/60 bg-slate-500/10';
      out.push(
        <blockquote key={k} className={`${style} border-l-4`} data-quote={b.label}>
          <p className="!my-0"><span className="font-bold">{b.label}</span> — {inlineToNode(b.runs, k)}</p>
        </blockquote>,
      );
    } else if (b.kind === 'rigor') {
      if (RIGOR_ORDER[mode] < RIGOR_ORDER[b.tier]) continue; // filtered by the persisted rigor mode
      out.push(
        <div key={k} className="my-4 rounded-r-lg border-l-4 border-violet-400/80 bg-violet-500/10 px-4 py-3" data-rigor={b.tier}>
          <p className="text-xs font-bold uppercase tracking-widest text-violet-300 mb-1 !my-0">{b.tier === 'deep' ? 'Deep Dive' : 'Analytical'}</p>
          <p className="!my-0">{inlineToNode(b.runs, k)}</p>
        </div>,
      );
    } else if (b.kind === 'image') {
      out.push(
        <figure key={k} className="my-6 text-center">
          <img src={resolveImage(b.src)} alt={b.caption} loading="lazy" />
          {b.caption && <figcaption className="mt-2 text-sm text-slate-400">{b.caption}</figcaption>}
        </figure>,
      );
    }
  }
  return out;
}
