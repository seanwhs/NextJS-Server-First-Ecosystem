// docx builders: R1 cover recipe (design-system.md), styled block builders, 3-section assembly.
import {
  Document, Packer, Paragraph, TextRun, HeadingLevel, AlignmentType, BorderStyle,
  ShadingType, WidthType, TableLayoutType, Table, TableRow, TableCell, ImageRun,
  Header, Footer, PageNumber, NumberFormat, SectionType, TableOfContents, PageBreak,
} from 'docx';
import fs from 'node:fs';
import path from 'node:path';
import { imageSize } from 'image-size';

// ── palettes (coverPalettes, design-system.md) ──────────────────────────────
export const PALETTES = {
  'DM-1': { bg: '162235', accent: '37DCF2', cover: { titleColor: 'FFFFFF', subtitleColor: 'B0B8C0', metaColor: '90989F', footerColor: '687078' }, table: { headerBg: '1B6B7A', headerText: 'FFFFFF', innerLine: 'C8DDE2', surface: 'EDF3F5' }, primary: '0A1628', body: '1A2B40', secondary: '6878A0' },
  'WM-1': { bg: 'F4F1E9', accent: 'FF6A3B', cover: { titleColor: '15857A', subtitleColor: '606060', metaColor: '707070', footerColor: 'A0A0A0' }, table: { headerBg: '15857A', headerText: 'FFFFFF', innerLine: 'D5D0C8', surface: 'F0EDE5' }, primary: '15857A', body: '1A1A1A', secondary: '5B6B7D' },
  'MIN-1': { bg: 'F3F1ED', accent: 'D6C096', cover: { titleColor: '000000', subtitleColor: '606060', metaColor: '707070', footerColor: 'A0A0A0' }, table: { headerBg: 'D6C096', headerText: '1A1A1A', innerLine: 'DDD8CC', surface: 'F5F3ED' }, primary: '000000', body: '1A1A1A', secondary: '68605A' },
};

const NB = { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' };
const noBorders = { top: NB, bottom: NB, left: NB, right: NB };
const allNoBorders = { top: NB, bottom: NB, left: NB, right: NB, insideHorizontal: NB, insideVertical: NB };

// ── width-aware title layout (Latin-heavy titles) ───────────────────────────
function estimateTextWidth(text, pt) {
  let w = 0;
  for (const ch of text) {
    const code = ch.codePointAt(0);
    const cjk = (code >= 0x4e00 && code <= 0x9fff) || (code >= 0x3000 && code <= 0x303f) || (code >= 0xff00 && code <= 0xffef);
    w += cjk ? pt * 20 : pt * 11;
  }
  return w;
}
function splitTitleLines(title, maxWidthTw, pt) {
  const words = title.split(/\s+/);
  const lines = [];
  let cur = '';
  for (const word of words) {
    const cand = cur ? `${cur} ${word}` : word;
    if (estimateTextWidth(cand, pt) <= maxWidthTw || !cur) cur = cand;
    else { lines.push(cur); cur = word; }
  }
  if (cur) lines.push(cur);
  if (lines.length > 1 && lines[lines.length - 1].split(/\s+/).length === 1 && lines[lines.length - 1].length <= 10) {
    const last = lines.pop();
    lines[lines.length - 1] += ` ${last}`;
  }
  return lines;
}
export function calcTitleLayout(title, maxWidthTw, preferredPt = 40, minPt = 24) {
  let pt = preferredPt, lines;
  while (pt >= minPt) {
    lines = splitTitleLines(title, maxWidthTw, pt);
    if (lines.length <= 3) break;
    pt -= 2;
  }
  if (!lines || lines.length > 3) { lines = splitTitleLines(title, maxWidthTw, minPt); pt = minPt; }
  return { titlePt: pt, titleLines: lines };
}
function calcCoverSpacing(p) {
  const { titleLineCount = 1, titlePt = 36, hasSubtitle = false, hasEnglishLabel = false, metaLineCount = 0, fixedHeight = 400, pageHeight = 16838 } = p;
  const SAFETY = 1200;
  const usable = pageHeight - SAFETY;
  const titleH = titleLineCount * (titlePt * 23 + 200);
  const subH = hasSubtitle ? (12 * 23 + 600) : 0;
  const lblH = hasEnglishLabel ? (9 * 23 + 600) : 0;
  const metaH = metaLineCount * (10 * 23 + 100);
  const implicit = 3 * 300;
  const content = titleH + subH + lblH + metaH + fixedHeight + implicit;
  const remaining = Math.max(usable - content, 400);
  const FOOTER_MIN = 800;
  const rawTop = Math.floor(remaining * 0.45);
  const rawBottom = Math.floor(remaining * 0.45);
  const bottomSpacing = Math.max(rawBottom, FOOTER_MIN);
  const topSpacing = Math.max(rawTop - Math.max(0, FOOTER_MIN - rawBottom), 400);
  return { topSpacing, bottomSpacing };
}

// ── Cover recipe R1 (Pure Paragraph Left) ───────────────────────────────────
export function buildCoverR1(config) {
  const P = config.palette;
  const C = P.cover;
  const padL = 1200, padR = 800;
  const availableWidth = 11906 - padL - padR - 300;
  const { titlePt, titleLines } = calcTitleLayout(config.title, availableWidth, 40, 24);
  const titleSize = titlePt * 2;
  const spacing = calcCoverSpacing({
    titleLineCount: titleLines.length, titlePt,
    hasSubtitle: !!config.subtitle, hasEnglishLabel: !!config.englishLabel,
    metaLineCount: (config.metaLines || []).length, fixedHeight: 400,
  });
  const accentLeft = { style: BorderStyle.SINGLE, size: 8, color: P.accent, space: 12 };
  const children = [];
  children.push(new Paragraph({ spacing: { before: spacing.topSpacing } }));
  if (config.englishLabel) {
    children.push(new Paragraph({
      indent: { left: padL, right: padR }, spacing: { after: 500 },
      border: { bottom: { style: BorderStyle.SINGLE, size: 6, color: P.accent, space: 8 } },
      children: [new TextRun({ text: config.englishLabel.split('').join('  '), size: 18, color: P.accent, font: { ascii: 'Arial', eastAsia: 'SimHei' }, characterSpacing: 40 })],
    }));
  }
  for (let i = 0; i < titleLines.length; i++) {
    children.push(new Paragraph({
      indent: { left: padL },
      spacing: { after: i < titleLines.length - 1 ? 100 : 300, line: Math.ceil(titlePt * 23), lineRule: 'atLeast' },
      children: [new TextRun({ text: titleLines[i], size: titleSize, bold: true, color: C.titleColor, font: { ascii: 'Arial', eastAsia: 'SimHei' } })],
    }));
  }
  if (config.subtitle) {
    children.push(new Paragraph({
      indent: { left: padL, right: padR }, spacing: { after: 800, line: 320, lineRule: 'atLeast' },
      children: [new TextRun({ text: config.subtitle, size: 24, color: C.subtitleColor, font: { ascii: 'Arial', eastAsia: 'Microsoft YaHei' } })],
    }));
  }
  for (const line of (config.metaLines || [])) {
    children.push(new Paragraph({
      indent: { left: padL + 200 }, spacing: { after: 80 },
      border: { left: accentLeft },
      children: [new TextRun({ text: line, size: 24, color: C.metaColor, font: { ascii: 'Arial', eastAsia: 'Microsoft YaHei' } })],
    }));
  }
  children.push(new Paragraph({ spacing: { before: spacing.bottomSpacing } }));
  children.push(new Paragraph({
    indent: { left: padL, right: padR },
    border: { top: { style: BorderStyle.SINGLE, size: 2, color: P.accent, space: 8 } },
    spacing: { before: 200 },
    children: [
      new TextRun({ text: config.footerLeft || '', size: 16, color: C.footerColor, font: { ascii: 'Arial' } }),
      new TextRun({ text: '                                        ' }),
      new TextRun({ text: config.footerRight || '', size: 16, color: C.footerColor, font: { ascii: 'Arial' } }),
    ],
  }));
  return [new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    layout: TableLayoutType.FIXED,
    borders: allNoBorders,
    rows: [new TableRow({
      height: { value: 16838, rule: 'exact' },
      children: [new TableCell({ shading: { type: ShadingType.CLEAR, fill: P.bg }, borders: noBorders, verticalAlign: 'top', children })],
    })],
  })];
}

// ── fonts/colors for body (English document profile) ────────────────────────
const BODY_FONT = { ascii: 'Times New Roman', eastAsia: 'SimSun' };
const HEAD_FONT = { ascii: 'Times New Roman', eastAsia: 'SimHei' };
const MONO_FONT = { ascii: 'Courier New', eastAsia: 'SimSun' };

function runs(runsArr, base = {}) {
  return runsArr.map(r => new TextRun({
    text: r.t, bold: r.b || base.bold, italics: r.i, size: base.size ?? 24,
    color: base.color ?? '000000',
    font: r.code ? MONO_FONT : base.font ?? BODY_FONT,
    shading: r.code ? { type: ShadingType.CLEAR, fill: 'EEF2F6' } : undefined,
  }));
}

export function buildBlocks(blocks, P, mdDir, opts = {}) {
  const out = [];
  let figCounter = opts.figStart || 0;
  for (const b of blocks) {
    if (b.type === 'heading') {
      const map = { 1: HeadingLevel.HEADING_1, 2: HeadingLevel.HEADING_2, 3: HeadingLevel.HEADING_3, 4: HeadingLevel.HEADING_4 };
      const sizes = { 1: 32, 2: 28, 3: 26, 4: 24 };
      out.push(new Paragraph({
        heading: map[b.level] ?? HeadingLevel.HEADING_3,
        spacing: { before: b.level === 1 ? 400 : 280, after: 140, line: 340, lineRule: 'atLeast' },
        keepNext: true,
        children: [new TextRun({ text: b.text, bold: true, size: sizes[b.level] ?? 24, color: P.primary, font: HEAD_FONT })],
      }));
    } else if (b.type === 'para') {
      out.push(new Paragraph({
        alignment: AlignmentType.LEFT,
        spacing: { line: 312, after: 120 },
        children: runs(b.runs),
      }));
    } else if (b.type === 'bullet' || b.type === 'number') {
      for (const item of b.items) {
        out.push(new Paragraph({
          alignment: AlignmentType.LEFT,
          bullet: b.type === 'bullet' ? { level: 0 } : undefined,
          numbering: b.type === 'number' ? { reference: 'ordered-list', level: 0 } : undefined,
          spacing: { line: 312, after: 80 },
          children: runs(item.runs),
        }));
      }
    } else if (b.type === 'table') {
      const n = b.header.length;
      const widths = Array.from({ length: n }, () => Math.floor(100 / n));
      widths[n - 1] = 100 - widths.slice(0, -1).reduce((a, c) => a + c, 0);
      const headerRow = new TableRow({
        tableHeader: true, cantSplit: true,
        children: b.headerRuns.map((hr, idx) => new TableCell({
          width: { size: widths[idx], type: WidthType.PERCENTAGE },
          shading: { type: ShadingType.CLEAR, fill: P.table.headerBg },
          margins: { top: 80, bottom: 80, left: 120, right: 120 },
          children: [new Paragraph({ spacing: { line: 276 }, children: runs(hr, { size: 21, color: P.table.headerText, bold: true, font: { ascii: 'Arial', eastAsia: 'SimHei' } }) })],
        })),
      });
      const dataRows = b.rows.map((row, rIdx) => new TableRow({
        cantSplit: true,
        children: row.map((cellRuns, idx) => new TableCell({
          width: { size: widths[idx], type: WidthType.PERCENTAGE },
          shading: rIdx % 2 === 0 ? { type: ShadingType.CLEAR, fill: P.table.surface } : { type: ShadingType.CLEAR, fill: 'FFFFFF' },
          margins: { top: 60, bottom: 60, left: 120, right: 120 },
          children: [new Paragraph({ spacing: { line: 276 }, children: runs(cellRuns, { size: 21 }) })],
        })),
      }));
      out.push(new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        borders: {
          top: { style: BorderStyle.SINGLE, size: 4, color: P.table.headerBg },
          bottom: { style: BorderStyle.SINGLE, size: 4, color: P.table.headerBg },
          left: NB, right: NB,
          insideHorizontal: { style: BorderStyle.SINGLE, size: 1, color: P.table.innerLine },
          insideVertical: NB,
        },
        rows: [headerRow, ...dataRows],
      }));
      out.push(new Paragraph({ spacing: { after: 120 }, children: [] }));
    } else if (b.type === 'code') {
      for (const line of b.lines) {
        out.push(new Paragraph({
          shading: { type: ShadingType.CLEAR, fill: 'F1F5F9' },
          spacing: { line: 252, lineRule: 'atLeast', before: 0, after: 0 },
          indent: { left: 240, right: 240 },
          keepLines: true,
          children: [new TextRun({ text: line.length ? line : ' ', size: 18, color: '1F2937', font: MONO_FONT })],
        }));
      }
      out.push(new Paragraph({ spacing: { after: 140 }, children: [] }));
    } else if (b.type === 'quote') {
      const isConcept = /Key Concept/i.test(b.label);
      const isPitfall = /Pitfall/i.test(b.label);
      const fill = isPitfall ? 'FFF4EC' : isConcept ? 'EFF6FF' : 'F0FDF4';
      const border = isPitfall ? 'C2530B' : isConcept ? '1D4ED8' : '0F766E';
      out.push(new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        borders: { ...allNoBorders, left: { style: BorderStyle.SINGLE, size: 16, color: border } },
        rows: [new TableRow({
          children: [new TableCell({
            shading: { type: ShadingType.CLEAR, fill },
            margins: { top: 120, bottom: 120, left: 200, right: 200 },
            children: [
              new Paragraph({ spacing: { line: 300, after: 60 }, children: [new TextRun({ text: b.label || 'Note', bold: true, size: 22, color: border, font: { ascii: 'Arial', eastAsia: 'SimHei' } })] }),
              new Paragraph({ spacing: { line: 300 }, children: runs(b.runs, { size: 22 }) }),
            ],
          })],
        })],
      }));
      out.push(new Paragraph({ spacing: { after: 140 }, children: [] }));
    } else if (b.type === 'deep') {
      out.push(new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        borders: { ...allNoBorders, left: { style: BorderStyle.SINGLE, size: 16, color: '7C3AED' } },
        rows: [new TableRow({
          children: [new TableCell({
            shading: { type: ShadingType.CLEAR, fill: 'F5F3FF' },
            margins: { top: 120, bottom: 120, left: 200, right: 200 },
            children: [
              new Paragraph({ spacing: { line: 300, after: 60 }, children: [new TextRun({ text: 'Deep Dive', bold: true, size: 22, color: '6D28D9', font: { ascii: 'Arial', eastAsia: 'SimHei' } })] }),
              new Paragraph({ spacing: { line: 300 }, children: runs(b.runs, { size: 22 }) }),
            ],
          })],
        })],
      }));
      out.push(new Paragraph({ spacing: { after: 140 }, children: [] }));
    } else if (b.type === 'image') {
      const abs = path.resolve(b._dir || mdDir, b.src);
      const buf = fs.readFileSync(abs);
      const dim = imageSize(buf);
      const displayWidth = 580;
      const displayHeight = Math.round(displayWidth * (dim.height / dim.width));
      out.push(new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { before: 160, after: 60 },
        children: [new ImageRun({ type: 'png', data: buf, transformation: { width: displayWidth, height: displayHeight } })],
      }));
      if (b.caption) {
        out.push(new Paragraph({
          alignment: AlignmentType.CENTER,
          spacing: { after: 200 },
          children: [new TextRun({ text: b.caption, size: 20, italics: true, color: '475569', font: BODY_FONT })],
        }));
      }
    } else if (b.type === 'hr') {
      out.push(new Paragraph({ spacing: { after: 100 }, border: { bottom: { style: BorderStyle.SINGLE, size: 2, color: 'CBD5E1' } }, children: [] }));
    }
  }
  return out;
}

// ── document assembly ───────────────────────────────────────────────────────
export async function buildDocument({ config, blocks, outputPath }) {
  const P = config.palette;

  const headerCommon = new Header({
    children: [new Paragraph({
      alignment: AlignmentType.CENTER,
      border: { bottom: { style: BorderStyle.SINGLE, size: 2, color: P.accent, space: 4 } },
      children: [
        new TextRun({ text: config.headerText, size: 18, color: P.secondary, font: { ascii: 'Arial', eastAsia: 'SimSun' } }),
        new TextRun({ text: '  ·  Draft Edition', size: 18, bold: true, color: P.accent === '37DCF2' ? '1B6B7A' : P.primary, font: { ascii: 'Arial' } }),
      ],
    })],
  });

  const footerFor = () => new Footer({
    children: [new Paragraph({
      alignment: AlignmentType.CENTER,
      children: [new TextRun({ children: [PageNumber.CURRENT], size: 18, color: P.secondary, font: { ascii: 'Arial' } })],
    })],
  });

  const frontMatter = [];
  frontMatter.push(new Paragraph({
    alignment: AlignmentType.CENTER, spacing: { before: 200, after: 300 },
    children: [new TextRun({ text: 'Table of Contents', bold: true, size: 32, color: P.primary, font: HEAD_FONT })],
  }));
  frontMatter.push(new TableOfContents('Table of Contents', { hyperlink: true, headingStyleRange: '1-2' }));
  frontMatter.push(new Paragraph({
    spacing: { before: 200 },
    children: [
      new TextRun({ text: 'Note: page numbers refresh in Word — right-click the table and choose "Update Field".', italics: true, size: 18, color: '8A8F98', font: BODY_FONT }),
      ...((config.frontMatterBlocks || []).length > 0 ? [new PageBreak()] : []),
    ],
  }));
  for (const fm of config.frontMatterBlocks || []) frontMatter.push(...buildBlocks(fm.blocks, P, fm.dir));

  const bodyChildren = buildBlocks(blocks, P, config.mdDir);

  const doc = new Document({
    styles: {
      default: {
        document: { run: { font: BODY_FONT, size: 24, color: '000000' }, paragraph: { spacing: { line: 312 } } },
        heading1: { run: { font: HEAD_FONT, size: 32, bold: true, color: P.primary } },
        heading2: { run: { font: HEAD_FONT, size: 28, bold: true, color: P.primary } },
        heading3: { run: { font: HEAD_FONT, size: 26, bold: true, color: P.primary } },
      },
    },
    numbering: { config: [{ reference: 'ordered-list', levels: [{ level: 0, format: 'decimal', text: '%1.', alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 480, hanging: 360 } } } }] }] },
    features: { updateFields: true },
    sections: [
      {
        properties: { page: { size: { width: 11906, height: 16838 }, margin: { top: 0, bottom: 0, left: 0, right: 0 } } },
        children: buildCoverR1({ ...config.cover, palette: P }),
      },
      {
        properties: {
          type: SectionType.NEXT_PAGE,
          page: { size: { width: 11906, height: 16838 }, margin: { top: 1440, bottom: 1440, left: 1701, right: 1417 }, pageNumbers: { start: 1, formatType: NumberFormat.UPPER_ROMAN } },
        },
        headers: { default: headerCommon },
        footers: { default: footerFor() },
        children: frontMatter,
      },
      {
        properties: {
          type: SectionType.NEXT_PAGE,
          page: { size: { width: 11906, height: 16838 }, margin: { top: 1440, bottom: 1440, left: 1701, right: 1417 }, pageNumbers: { start: 1, formatType: NumberFormat.DECIMAL } },
        },
        headers: { default: headerCommon },
        footers: { default: footerFor() },
        children: bodyChildren,
      },
    ],
  });

  const buf = await Packer.toBuffer(doc);
  fs.writeFileSync(outputPath, buf);
  return outputPath;
}
