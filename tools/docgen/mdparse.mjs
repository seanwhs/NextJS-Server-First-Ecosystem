// Minimal markdown parser for the ecosystem's authored content.
// Supports: #/##/### headings, paragraphs, - bullets, N. ordered, | tables,
// ``` fences, > quote boxes, :::deep blocks, ![caption](path) images, inline ** * `.
export function parseMd(src) {
  const lines = src.split('\n');
  const blocks = [];
  let i = 0;
  const inline = (s) => parseInline(s);

  while (i < lines.length) {
    const line = lines[i];

    if (!line.trim()) { i++; continue; }

    if (line.startsWith('```')) {
      const lang = line.slice(3).trim();
      const buf = [];
      i++;
      while (i < lines.length && !lines[i].startsWith('```')) { buf.push(lines[i]); i++; }
      i++; // closing fence
      blocks.push({ type: 'code', lang, lines: buf });
      continue;
    }

    if (line.startsWith(':::')) {
      const kind = line.slice(3).trim() || 'deep';
      const buf = [];
      i++;
      while (i < lines.length && !lines[i].startsWith(':::')) { buf.push(lines[i]); i++; }
      i++;
      blocks.push({ type: 'deep', kind, text: buf.join(' ') });
      continue;
    }

    if (line.startsWith('|')) {
      const rows = [];
      while (i < lines.length && lines[i].startsWith('|')) {
        const cells = lines[i].split('|').slice(1, -1).map(c => c.trim());
        if (!cells.every(c => /^:?-{2,}:?$/.test(c) || c === '')) rows.push(cells);
        i++;
      }
      if (rows.length >= 2) blocks.push({ type: 'table', header: rows[0], rows: rows.slice(1) });
      continue;
    }

    const img = line.match(/^!\[(.*)\]\((.*)\)$/);
    if (img) { blocks.push({ type: 'image', caption: img[1], src: img[2] }); i++; continue; }

    const h = line.match(/^(#{1,4})\s+(.*)$/);
    if (h) { blocks.push({ type: 'heading', level: h[1].length, text: h[2].replace(/[*`]/g, '') }); i++; continue; }

    if (line.startsWith('> ')) {
      const buf = [];
      while (i < lines.length && lines[i].startsWith('>')) { buf.push(lines[i].replace(/^>\s?/, '')); i++; }
      blocks.push({ type: 'quote', lines: buf });
      continue;
    }

    if (/^[-*]\s+/.test(line)) {
      const items = [];
      while (i < lines.length && /^[-*]\s+/.test(lines[i])) { items.push(lines[i].replace(/^[-*]\s+/, '')); i++; }
      blocks.push({ type: 'bullet', items });
      continue;
    }

    if (/^\d+\.\s+/.test(line)) {
      const items = [];
      while (i < lines.length && /^\d+\.\s+/.test(lines[i])) { items.push(lines[i].replace(/^\d+\.\s+/, '')); i++; }
      blocks.push({ type: 'number', items });
      continue;
    }

    if (/^---+\s*$/.test(line)) { blocks.push({ type: 'hr' }); i++; continue; }

    // paragraph: gather until blank line or a block starter
    const buf = [line];
    i++;
    while (i < lines.length && lines[i].trim() && !/^(```|:::|\||#|> |- |\* |\d+\. |!\[|---)/.test(lines[i])) {
      buf.push(lines[i]); i++;
    }
    blocks.push({ type: 'para', text: buf.join(' ') });
  }

  function parseInline(s) {
    const runs = [];
    const re = /(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`)/g;
    let last = 0, m;
    while ((m = re.exec(s))) {
      if (m.index > last) runs.push({ t: s.slice(last, m.index) });
      const tok = m[0];
      if (tok.startsWith('**')) runs.push({ t: tok.slice(2, -2), b: true });
      else if (tok.startsWith('`')) runs.push({ t: tok.slice(1, -1), code: true });
      else runs.push({ t: tok.slice(1, -1), i: true });
      last = m.index + tok.length;
    }
    if (last < s.length) runs.push({ t: s.slice(last) });
    return runs;
  }

  // attach inline runs
  for (const b of blocks) {
    if (b.type === 'para') b.runs = inline(b.text);
    if (b.type === 'heading') b.runs = [{ t: b.text, b: true }];
    if (b.type === 'bullet' || b.type === 'number') b.items = b.items.map(x => ({ runs: inline(x) }));
    if (b.type === 'table') {
      b.headerRuns = b.header.map(inline);
      b.rows = b.rows.map(r => r.map(inline));
    }
    if (b.type === 'quote') {
      const joined = b.lines.join(' ');
      const mLabel = joined.match(/^\*\*(.+?)\*\*\s*[—-]\s*(.*)$/s);
      b.label = mLabel ? mLabel[1] : '';
      b.text = mLabel ? mLabel[2] : joined;
      b.runs = inline(b.text);
    }
    if (b.type === 'deep') b.runs = inline(b.text);
  }
  return blocks;
}
