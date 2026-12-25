#!/usr/bin/env python3
"""Post-process docx for cross-engine page numbering (per docx skill toc.md):
1. Strip empty <w:pgNumType/> elements (confuses WPS).
2. Patch footer PAGE fields with format switches matching their section:
   upperRoman -> PAGE \\* ROMAN \\* MERGEFORMAT ; decimal -> PAGE \\* arabic \\* MERGEFORMAT.
"""
import sys, zipfile, shutil, re
from lxml import etree

NS = {'w': 'http://schemas.openxmlformats.org/wordprocessingml/2006/main',
      'r': 'http://schemas.openxmlformats.org/officeDocument/2006/relationships'}
RELNS = {'r': NS['r']}

def main(path):
    tmp = path + '.tmp'
    shutil.copy(path, tmp)
    zin = zipfile.ZipFile(tmp)
    doc = etree.fromstring(zin.read('word/document.xml'))
    rels = etree.fromstring(zin.read('word/_rels/document.xml.rels'))
    rid_to_target = {rel.get('Id'): rel.get('Target') for rel in rels}

    # 1. strip empty pgNumType
    for pg in doc.iter('{%s}pgNumType' % NS['w']):
        if not pg.attrib:
            pg.getparent().remove(pg)

    # 2. map each sectPr's footer rIds -> desired format
    footer_fmt = {}   # footer filename -> 'roman'|'arabic'
    for sect in doc.iter('{%s}sectPr' % NS['w']):
        pg = sect.find('w:pgNumType', NS)
        fmt = pg.get('{%s}fmt' % NS['w']) if pg is not None else None
        want = 'roman' if fmt == 'upperRoman' else 'arabic'
        for fr in sect.findall('w:footerReference', NS):
            rid = fr.get('{%s}id' % RELNS['r'])
            target = rid_to_target.get(rid, '')
            if target:
                footer_fmt['word/' + target.lstrip('/')] = want

    out_files = {}
    for name in zin.namelist():
        data = zin.read(name)
        if name == 'word/document.xml':
            data = etree.tostring(doc, xml_declaration=True, encoding='UTF-8', standalone=True)
        elif name in footer_fmt:
            fx = etree.fromstring(data)
            want = footer_fmt[name]
            for instr in fx.iter('{%s}instrText' % NS['w']):
                if 'PAGE' in (instr.text or '') and 'MERGEFORMAT' not in (instr.text or ''):
                    switch = 'ROMAN' if want == 'roman' else 'arabic'
                    instr.text = f' PAGE \\* {switch} \\* MERGEFORMAT '
            data = etree.tostring(fx, xml_declaration=True, encoding='UTF-8', standalone=True)
        out_files[name] = data
    zin.close()

    with zipfile.ZipFile(path, 'w', zipfile.ZIP_DEFLATED) as zout:
        for name, data in out_files.items():
            zout.writestr(name, data)
    import os
    os.remove(tmp)
    print(f'postprocessed {path}: footers={footer_fmt}')

if __name__ == '__main__':
    for p in sys.argv[1:]:
        main(p)
