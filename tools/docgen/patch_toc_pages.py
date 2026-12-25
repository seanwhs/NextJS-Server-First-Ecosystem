#!/usr/bin/env python3
"""Two-pass TOC page-number fixer.

Pass 1 (caller): docx → PDF via LibreOffice; extract real heading pages from the PDF text.
This script then patches the docx TOC field's cached entries:
  1. removes duplicated TOC entry paragraphs (same entry text, consecutive),
  2. replaces each entry's cached page number with the real body page number
     (body numbering restarts at 1 in the Arabic section, per the 3-section layout).
Pass 2 (caller): re-convert the patched docx → PDF.

Usage: patch_toc_pages.py <docx> <first-pass-pdf>
"""
import sys, zipfile, shutil, os, re
from lxml import etree

W = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main'
NS = {'w': W}

def para_text(p):
    return ''.join(t.text or '' for t in p.findall('.//w:t', NS))

def main(docx_path, pdf_path):
    import subprocess
    txt = subprocess.run(['pdftotext', pdf_path, '-'], capture_output=True, text=True).stdout
    pages = txt.split('\f')

    # Real body-page map: body page 1 = the page holding the first TOC entry text as a real heading.
    tmp = zipfile.ZipFile(docx_path)
    doc = etree.fromstring(tmp.read('word/document.xml'))

    toc_paras = []
    for p in doc.iter('{%s}p' % W):
        style = p.find('.//w:pStyle', NS)
        if style is not None and style.get('{%s}val' % W) in ('TOC1', 'TOC2'):
            toc_paras.append(p)
    if not toc_paras:
        print('no TOC entries found'); return

    def entry_text(p):
        # text before the tab / PAGEREF field: concat w:t up to the first tab run
        parts = []
        for r in p.findall('.//w:r', NS):
            if r.find('w:tab', NS) is not None:
                break
            t = r.find('w:t', NS)
            if t is not None and t.text:
                parts.append(t.text)
        return ''.join(parts).strip()

    entries = [entry_text(p) for p in toc_paras]
    first = entries[0]

    body_start = None  # PDF page index (1-based) where body page 1 begins
    for i, page in enumerate(pages, 1):
        if re.search(r'^%s\s*$' % re.escape(first), page, re.M):
            body_start = i
            break
    if body_start is None:
        # fall back: first page containing the text without dot leaders
        for i, page in enumerate(pages, 1):
            if first in page and '....' not in page:
                body_start = i
                break
    if body_start is None:
        print('could not locate body start'); return

    real = {}
    for i, page in enumerate(pages[body_start - 1:], 1):
        for line in page.split('\n'):
            line = line.strip()
            if line in entries and line not in real:
                real[line] = i
    # headings may wrap across lines in extraction — fall back to prefix match
    for i, page in enumerate(pages[body_start - 1:], 1):
        for line in page.split('\n'):
            line = line.strip()
            for e in entries:
                if e not in real and e.startswith(line[:40]) and '...' not in line:
                    real[e] = i

    patched, removed = 0, 0
    prev_text = None
    for p in toc_paras:
        text = entry_text(p)
        if text == prev_text and text:
            p.getparent().remove(p)   # drop duplicated entry paragraph
            removed += 1
            continue
        prev_text = text
        page_no = real.get(text)
        if page_no is None:
            continue
        # locate the PAGEREF cached result (w:t between separate and end) or a trailing literal number
        runs = p.findall('.//w:r', NS)
        seen_sep = False
        target = None
        for r in runs:
            fld = r.find('w:fldChar', NS)
            if fld is not None:
                kind = fld.get('{%s}fldCharType' % W)
                if kind == 'separate':
                    seen_sep = True
                    continue
                if kind == 'end' and seen_sep:
                    break
            if seen_sep:
                t = r.find('w:t', NS)
                if t is not None:
                    target = t
        if target is None:
            # literal number: last w:t that is all digits
            for r in reversed(runs):
                t = r.find('w:t', NS)
                if t is not None and t.text and t.text.strip().isdigit():
                    target = t
                    break
        if target is None:
            # empty PAGEREF: insert a result run before the field end
            for r in runs:
                fld = r.find('w:fldChar', NS)
                if fld is not None and fld.get('{%s}fldCharType' % W) == 'end':
                    new_r = etree.SubElement(p, '{%s}r' % W)
                    new_t = etree.SubElement(new_r, '{%s}t' % W)
                    new_t.text = str(page_no)
                    r.addprevious(new_r)
                    patched += 1
                    break
        else:
            if target.text != str(page_no):
                target.text = str(page_no)
                patched += 1

    out_files = {}
    for name in tmp.namelist():
        data = tmp.read(name)
        if name == 'word/document.xml':
            data = etree.tostring(doc, xml_declaration=True, encoding='UTF-8', standalone=True)
        out_files[name] = data
    tmp.close()
    tmpfile = docx_path + '.tmp'
    with zipfile.ZipFile(tmpfile, 'w', zipfile.ZIP_DEFLATED) as z:
        for name, data in out_files.items():
            z.writestr(name, data)
    shutil.move(tmpfile, docx_path)
    print(f'{os.path.basename(docx_path)}: body starts at PDF page {body_start}; patched {patched} numbers, removed {removed} duplicates')

if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2])
