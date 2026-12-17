# -*- coding: utf-8 -*-
from docx import Document
from docx.shared import Cm, Pt, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH, WD_LINE_SPACING
from docx.enum.table import WD_TABLE_ALIGNMENT, WD_ALIGN_VERTICAL
from docx.enum.section import WD_SECTION
from docx.enum.text import WD_BREAK
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.oxml.shared import qn as shared_qn
from docx.opc.constants import RELATIONSHIP_TYPE as RT
import datetime
import os

GREEN = "005A3C"
DARK_GREEN = "004631"
LIGHT_GREEN = "EDF6F0"
MID_GREEN = "D7E9DD"
GOLD = "B08A45"
DARK = "1F1F1F"
GRAY = "666666"
LIGHT_GRAY = "F2F2F2"
WHITE = "FFFFFF"

OUT = "东南大学_会计学+人工智能_2026级大一上笔试科目清单.docx"

def set_cell_shading(cell, fill):
    tcPr = cell._tc.get_or_add_tcPr()
    shd = tcPr.find(qn('w:shd'))
    if shd is None:
        shd = OxmlElement('w:shd')
        tcPr.append(shd)
    shd.set(qn('w:fill'), fill)
    shd.set(qn('w:val'), 'clear')

def set_cell_margins(cell, top=80, start=100, bottom=80, end=100):
    tc = cell._tc
    tcPr = tc.get_or_add_tcPr()
    tcMar = tcPr.find(qn('w:tcMar'))
    if tcMar is None:
        tcMar = OxmlElement('w:tcMar')
        tcPr.append(tcMar)
    for tag, value in [('w:top', top), ('w:start', start), ('w:bottom', bottom), ('w:end', end)]:
        node = tcMar.find(qn(tag))
        if node is None:
            node = OxmlElement(tag)
            tcMar.append(node)
        node.set(qn('w:w'), str(value))
        node.set(qn('w:type'), 'dxa')

def set_table_borders(table, color="C9D9CE", size="4", inside=True):
    tbl = table._tbl
    tblPr = tbl.tblPr
    borders = tblPr.find(qn('w:tblBorders'))
    if borders is None:
        borders = OxmlElement('w:tblBorders')
        tblPr.append(borders)
    edges = ['top', 'left', 'bottom', 'right']
    if inside:
        edges += ['insideH', 'insideV']
    for edge in edges:
        tag = 'w:' + edge
        element = borders.find(qn(tag))
        if element is None:
            element = OxmlElement(tag)
            borders.append(element)
        element.set(qn('w:val'), 'single')
        element.set(qn('w:sz'), size)
        element.set(qn('w:space'), '0')
        element.set(qn('w:color'), color)

def remove_table_borders(table):
    tbl = table._tbl
    tblPr = tbl.tblPr
    borders = tblPr.find(qn('w:tblBorders'))
    if borders is None:
        borders = OxmlElement('w:tblBorders')
        tblPr.append(borders)
    for edge in ['top', 'left', 'bottom', 'right', 'insideH', 'insideV']:
        element = borders.find(qn('w:' + edge))
        if element is None:
            element = OxmlElement('w:' + edge)
            borders.append(element)
        element.set(qn('w:val'), 'nil')

def set_cell_border(cell, edge, color, size=16):
    tcPr = cell._tc.get_or_add_tcPr()
    tcBorders = tcPr.find(qn('w:tcBorders'))
    if tcBorders is None:
        tcBorders = OxmlElement('w:tcBorders')
        tcPr.append(tcBorders)
    element = tcBorders.find(qn('w:' + edge))
    if element is None:
        element = OxmlElement('w:' + edge)
        tcBorders.append(element)
    element.set(qn('w:val'), 'single')
    element.set(qn('w:sz'), str(size))
    element.set(qn('w:space'), '0')
    element.set(qn('w:color'), color)

def set_col_widths(table, widths_cm):
    table.autofit = False
    table.allow_autofit = False
    tbl = table._tbl
    tblPr = tbl.tblPr
    tblW = tblPr.find(qn('w:tblW'))
    if tblW is None:
        tblW = OxmlElement('w:tblW')
        tblPr.append(tblW)
    tblW.set(qn('w:type'), 'dxa')
    tblW.set(qn('w:w'), str(sum(int(Cm(w).twips) for w in widths_cm)))
    layout = OxmlElement('w:tblLayout')
    layout.set(qn('w:type'), 'fixed')
    tblPr.append(layout)
    grid = tbl.tblGrid
    for i, w in enumerate(widths_cm):
        grid.gridCol_lst[i].set(qn('w:w'), str(int(Cm(w).twips)))
    for row in table.rows:
        for i, w in enumerate(widths_cm):
            row.cells[i].width = Cm(w)

def set_repeat_header(row):
    trPr = row._tr.get_or_add_trPr()
    tblHeader = OxmlElement('w:tblHeader')
    tblHeader.set(qn('w:val'), 'true')
    trPr.append(tblHeader)

def prevent_row_split(row):
    trPr = row._tr.get_or_add_trPr()
    cantSplit = OxmlElement('w:cantSplit')
    trPr.append(cantSplit)

def set_run_font(run, size=None, bold=None, color=None, name="微软雅黑", italic=None):
    run.font.name = name
    r = run._element
    rPr = r.get_or_add_rPr()
    rFonts = rPr.find(qn('w:rFonts'))
    if rFonts is None:
        rFonts = OxmlElement('w:rFonts')
        rPr.append(rFonts)
    rFonts.set(qn('w:ascii'), "Calibri")
    rFonts.set(qn('w:hAnsi'), "Calibri")
    rFonts.set(qn('w:eastAsia'), name)
    if size is not None:
        run.font.size = Pt(size)
    if bold is not None:
        run.font.bold = bold
    if italic is not None:
        run.font.italic = italic
    if color is not None:
        run.font.color.rgb = RGBColor.from_string(color)

def p_add(doc_or_cell, text="", style=None, size=10.5, color=DARK, bold=False,
          align=WD_ALIGN_PARAGRAPH.LEFT, space_before=0, space_after=0,
          line=1.35, first_indent=None, left_indent=None, keep_with_next=False):
    p = doc_or_cell.add_paragraph(style=style) if hasattr(doc_or_cell, 'add_paragraph') else doc_or_cell.add_paragraph()
    p.alignment = align
    pf = p.paragraph_format
    pf.space_before = Pt(space_before)
    pf.space_after = Pt(space_after)
    pf.line_spacing = line
    if first_indent is not None:
        pf.first_line_indent = Cm(first_indent)
    if left_indent is not None:
        pf.left_indent = Cm(left_indent)
    pf.keep_with_next = keep_with_next
    if text:
        run = p.add_run(text)
        set_run_font(run, size=size, bold=bold, color=color)
    return p

def add_hyperlink(paragraph, url, text, color=GREEN, underline=True, size=9):
    part = paragraph.part
    r_id = part.relate_to(url, RT.HYPERLINK, is_external=True)
    hyperlink = OxmlElement('w:hyperlink')
    hyperlink.set(qn('r:id'), r_id)
    new_run = OxmlElement('w:r')
    rPr = OxmlElement('w:rPr')
    rFonts = OxmlElement('w:rFonts')
    rFonts.set(qn('w:ascii'), 'Calibri')
    rFonts.set(qn('w:hAnsi'), 'Calibri')
    rFonts.set(qn('w:eastAsia'), '微软雅黑')
    rPr.append(rFonts)
    c = OxmlElement('w:color')
    c.set(qn('w:val'), color)
    rPr.append(c)
    sz = OxmlElement('w:sz')
    sz.set(qn('w:val'), str(int(size * 2)))
    rPr.append(sz)
    if underline:
        u = OxmlElement('w:u')
        u.set(qn('w:val'), 'single')
        rPr.append(u)
    new_run.append(rPr)
    t = OxmlElement('w:t')
    t.text = text
    t.set(qn('xml:space'), 'preserve')
    new_run.append(t)
    hyperlink.append(new_run)
    paragraph._p.append(hyperlink)
    return hyperlink

def add_bottom_border(paragraph, color=GREEN, size=12, space=4):
    pPr = paragraph._p.get_or_add_pPr()
    pBdr = pPr.find(qn('w:pBdr'))
    if pBdr is None:
        pBdr = OxmlElement('w:pBdr')
        pPr.append(pBdr)
    bottom = pBdr.find(qn('w:bottom'))
    if bottom is None:
        bottom = OxmlElement('w:bottom')
        pBdr.append(bottom)
    bottom.set(qn('w:val'), 'single')
    bottom.set(qn('w:sz'), str(size))
    bottom.set(qn('w:space'), str(space))
    bottom.set(qn('w:color'), color)

def add_page_number(paragraph):
    def field(instr):
        fldChar = OxmlElement('w:fldChar')
        fldChar.set(qn('w:fldCharType'), 'begin')
        instrText = OxmlElement('w:instrText')
        instrText.set(qn('xml:space'), 'preserve')
        instrText.text = instr
        fldChar2 = OxmlElement('w:fldChar')
        fldChar2.set(qn('w:fldCharType'), 'end')
        return fldChar, instrText, fldChar2

    run = paragraph.add_run()
    set_run_font(run, size=8.5, color=GRAY)
    fldChar1 = OxmlElement('w:fldChar')
    fldChar1.set(qn('w:fldCharType'), 'begin')
    instrText = OxmlElement('w:instrText')
    instrText.set(qn('xml:space'), 'preserve')
    instrText.text = 'PAGE'
    fldChar2 = OxmlElement('w:fldChar')
    fldChar2.set(qn('w:fldCharType'), 'end')
    run._r.append(fldChar1)
    run._r.append(instrText)
    run._r.append(fldChar2)

def shade_and_border_box(table, fill, border_color):
    set_table_borders(table, color=border_color, size="10", inside=False)
    cell = table.cell(0, 0)
    set_cell_shading(cell, fill)
    set_cell_border(cell, 'left', border_color, size=24)
    set_cell_margins(cell, top=150, start=260, bottom=150, end=260)

def add_section_heading(doc, number, title, subtitle=None):
    p = doc.add_paragraph()
    p.paragraph_format.space_before = Pt(14)
    p.paragraph_format.space_after = Pt(6)
    p.paragraph_format.keep_with_next = True
    r = p.add_run(f"{number}  ")
    set_run_font(r, size=11, bold=True, color=GOLD)
    r2 = p.add_run(title)
    set_run_font(r2, size=13, bold=True, color=GREEN)
    if subtitle:
        r3 = p.add_run(f"  {subtitle}")
        set_run_font(r3, size=9, color=GRAY)
    add_bottom_border(p, color="C9D9CE", size=4, space=2)
    return p

def add_body_bullet(doc, lead, text, marker="•"):
    p = doc.add_paragraph()
    p.paragraph_format.left_indent = Cm(0.2)
    p.paragraph_format.first_line_indent = Cm(-0.2)
    p.paragraph_format.space_before = Pt(0)
    p.paragraph_format.space_after = Pt(3)
    p.paragraph_format.line_spacing = 1.35
    r0 = p.add_run(marker + " ")
    set_run_font(r0, size=10.5, bold=True, color=GOLD)
    if lead:
        r1 = p.add_run(lead)
        set_run_font(r1, size=10.5, bold=True, color=DARK)
    r2 = p.add_run(text)
    set_run_font(r2, size=10.5, color=DARK)
    return p

# ---- document setup ----
doc = Document()
section = doc.sections[0]
section.page_height = Cm(29.7)
section.page_width = Cm(21.0)
section.top_margin = Cm(1.8)
section.bottom_margin = Cm(1.65)
section.left_margin = Cm(1.8)
section.right_margin = Cm(1.8)
section.header_distance = Cm(0.8)
section.footer_distance = Cm(0.8)

# default style
style = doc.styles['Normal']
style.font.name = 'Calibri'
style.font.size = Pt(10.5)
style._element.rPr.rFonts.set(qn('w:eastAsia'), '微软雅黑')
style.paragraph_format.line_spacing = 1.35

# header
header_p = section.header.paragraphs[0]
header_p.alignment = WD_ALIGN_PARAGRAPH.LEFT
hr = header_p.add_run("东南大学  ·  2026级 会计学+人工智能双学士学位")
set_run_font(hr, size=8.5, color=GRAY)
header_p.paragraph_format.space_after = Pt(0)
add_bottom_border(header_p, color="D7E9DD", size=4, space=2)

# footer
footer_p = section.footer.paragraphs[0]
footer_p.alignment = WD_ALIGN_PARAGRAPH.CENTER
fr = footer_p.add_run("期末笔试科目清单  ·  第 ")
set_run_font(fr, size=8.5, color=GRAY)
add_page_number(footer_p)
fr2 = footer_p.add_run(" 页")
set_run_font(fr2, size=8.5, color=GRAY)

# top label
p = doc.add_paragraph()
p.paragraph_format.space_before = Pt(10)
p.paragraph_format.space_after = Pt(2)
r = p.add_run("2026—2027 学年秋季学期  /  期末备考")
set_run_font(r, size=9, bold=True, color=GREEN)

# title
p = doc.add_paragraph()
p.paragraph_format.space_before = Pt(0)
p.paragraph_format.space_after = Pt(2)
r = p.add_run("大一上学期期末笔试科目清单")
set_run_font(r, size=23, bold=True, color=DARK_GREEN)

# subtitle
p = doc.add_paragraph()
p.paragraph_format.space_before = Pt(0)
p.paragraph_format.space_after = Pt(4)
r = p.add_run("会计学 + 人工智能双学士学位")
set_run_font(r, size=13, bold=True, color=GOLD)

# meta
p = doc.add_paragraph()
p.paragraph_format.space_before = Pt(0)
p.paragraph_format.space_after = Pt(2)
r = p.add_run("按学分从高到低  |  截至 2026年12月17日  |  考试周：2027年1月11日—1月24日")
set_run_font(r, size=9, color=GRAY)
add_bottom_border(p, color=GREEN, size=12, space=5)

# stat boxes
stat_table = doc.add_table(rows=1, cols=3)
stat_table.alignment = WD_TABLE_ALIGNMENT.CENTER
set_table_borders(stat_table, color=WHITE, size="6", inside=True)
set_col_widths(stat_table, [5.8, 5.8, 5.8])
stat_data = [
    ("6 门", "需按纸笔笔试准备"),
    ("19.5 学分", "主表科目合计"),
    ("0 门", "公开信息中明确为开卷"),
]
for i, (big, small) in enumerate(stat_data):
    cell = stat_table.cell(0, i)
    set_cell_shading(cell, LIGHT_GREEN)
    set_cell_margins(cell, top=140, start=160, bottom=140, end=160)
    p1 = cell.paragraphs[0]
    p1.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p1.paragraph_format.space_after = Pt(0)
    r = p1.add_run(big)
    set_run_font(r, size=17, bold=True, color=GREEN)
    p2 = cell.add_paragraph()
    p2.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p2.paragraph_format.space_before = Pt(2)
    p2.paragraph_format.space_after = Pt(0)
    r = p2.add_run(small)
    set_run_font(r, size=8.5, color=GRAY)
for row in stat_table.rows:
    prevent_row_split(row)

# summary box
summary = doc.add_table(rows=1, cols=1)
summary.alignment = WD_TABLE_ALIGNMENT.CENTER
shade_and_border_box(summary, "F4F8F5", GREEN)
set_col_widths(summary, [17.4])
cell = summary.cell(0, 0)
p = cell.paragraphs[0]
p.paragraph_format.space_after = Pt(3)
r = p.add_run("先看结论")
set_run_font(r, size=10, bold=True, color=GREEN)
p0 = cell.add_paragraph()
p0.paragraph_format.space_after = Pt(2)
r = p0.add_run("6 门课合计 19.5 学分，按“闭卷纸笔”准备；数学与线代合计 8.5 学分，占主表的 43.6%。")
set_run_font(r, size=10.5, bold=True, color=DARK)
p1 = cell.add_paragraph()
p1.paragraph_format.space_before = Pt(1)
p1.paragraph_format.space_after = Pt(0)
r = p1.add_run("人工智能通识导论没有笔试（平时 60% + 创意作品 40%）；Python 程序设计基础通常为机考/上机。具体开闭卷、课程全名和教学班安排，以任课教师考前通知为准。")
set_run_font(r, size=9, color=GRAY)

# section 1
add_section_heading(doc, "01", "需要纸笔笔试的科目", "按学分降序；同分时专业核心优先")

main_headers = ["序号", "科目", "学分", "开卷？", "考核形式", "公开依据（可靠度）"]
main_rows = [
    ("1", "工科数学分析 I", "5.0", "否", "闭卷笔试", "2026级理工类方案；高"),
    ("2", "线性代数", "3.5", "否", "闭卷笔试", "2026级理工类方案；高"),
    ("3", "会计学", "3.0", "否", "闭卷笔试", "2026秋经管开课；中"),
    ("4", "管理学", "3.0", "否", "闭卷笔试", "2026秋经管开课；中"),
    ("5", "思想政治理论课（“概论”）", "3.0", "否", "闭卷笔试", "2026级培养方案；中"),
    ("6", "通用英语 A/B", "2.0", "否", "闭卷笔试", "2026级外语类；高"),
]
table = doc.add_table(rows=1, cols=len(main_headers))
table.alignment = WD_TABLE_ALIGNMENT.CENTER
set_table_borders(table, color="D5E3D9", size="4", inside=True)
set_col_widths(table, [1.2, 5.0, 1.2, 1.3, 2.2, 6.5])
hdr = table.rows[0]
set_repeat_header(hdr)
prevent_row_split(hdr)
for i, h in enumerate(main_headers):
    cell = hdr.cells[i]
    set_cell_shading(cell, GREEN)
    set_cell_margins(cell, top=90, start=80, bottom=90, end=80)
    p = cell.paragraphs[0]
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER if i in [0, 2, 3, 4] else WD_ALIGN_PARAGRAPH.LEFT
    p.paragraph_format.space_after = Pt(0)
    r = p.add_run(h)
    set_run_font(r, size=9, bold=True, color=WHITE)
for ridx, rowdata in enumerate(main_rows):
    row = table.add_row()
    prevent_row_split(row)
    for i, val in enumerate(rowdata):
        cell = row.cells[i]
        set_cell_shading(cell, "FFFFFF" if ridx % 2 == 0 else "F7FBF8")
        set_cell_margins(cell, top=80, start=80, bottom=80, end=80)
        p = cell.paragraphs[0]
        p.alignment = WD_ALIGN_PARAGRAPH.CENTER if i in [0, 2, 3, 4] else WD_ALIGN_PARAGRAPH.LEFT
        p.paragraph_format.space_after = Pt(0)
        r = p.add_run(str(val))
        if i == 1:
            set_run_font(r, size=9.5, bold=True, color=DARK)
        elif i == 3 and val == "否":
            set_run_font(r, size=9, bold=True, color=GREEN)
        else:
            set_run_font(r, size=9, color=DARK)

# total row
row = table.add_row()
prevent_row_split(row)
for i in range(len(main_headers)):
    cell = row.cells[i]
    set_cell_shading(cell, MID_GREEN)
    set_cell_margins(cell, top=90, start=80, bottom=90, end=80)
    p = cell.paragraphs[0]
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER if i in [0, 2, 3] else WD_ALIGN_PARAGRAPH.LEFT
    p.paragraph_format.space_after = Pt(0)
    val = ["合计", "6 门", "19.5", "—", "—", "均为纸笔笔试"][i]
    r = p.add_run(val)
    set_run_font(r, size=9, bold=True, color=DARK_GREEN)

p = doc.add_paragraph()
p.paragraph_format.space_before = Pt(4)
p.paragraph_format.space_after = Pt(0)
r = p.add_run("注：主表 6 门合计 19.5 学分，其中工科数学分析 I + 线性代数 8.5 学分（占 43.6%）。“可靠度”高=校方文件直接写明；中=由 2026 秋季开课/教材清单与同课程历史安排推定。")
set_run_font(r, size=8, color=GRAY)

# textbook paragraph
p = doc.add_paragraph()
p.paragraph_format.space_before = Pt(8)
p.paragraph_format.space_after = Pt(0)
r = p.add_run("本学期经管教材清单中的相关教材：")
set_run_font(r, size=9, bold=True, color=GREEN)
p = doc.add_paragraph()
p.paragraph_format.space_before = Pt(0)
p.paragraph_format.space_after = Pt(0)
r = p.add_run("会计学《会计学原理与方法》（第3版，夏冬林、秦玉熙）；管理学《管理学》（第二版）；Python《Python程序设计基础》（马亚丽等）；AI 导论《人工智能引论》（吴飞、潘云鹤）；领导力《领导力开发》（吕鸿江）。具体以任课教师指定版本为准。")
set_run_font(r, size=8.5, color=GRAY)

# section 2
add_section_heading(doc, "02", "不按纸笔笔试、但仍要完成的考核", "别把“没有笔试”误当成“没有考核”")

sec_headers = ["课程", "学分", "实际考核形态", "提醒"]
sec_rows = [
    ("人工智能通识导论", "1.0", "无笔试：平时 60% + 创意作品 40%", "创意作品占 40%，尽量提前 2 周启动"),
    ("Python 程序设计基础", "2.0", "机考/上机为主（以教学班为准）", "若教学班是纸笔考试，则补入上表"),
    ("体育 I", "0.5", "专项测试 + 过程考核", "按体育部通知，不是纸笔"),
    ("军训", "2.0", "军事技能 + 日常考核", "与“军事理论”不是同一门"),
    ("领导力素养", "0.5", "过程性/项目考核", "按课程组要求提交"),
]
table2 = doc.add_table(rows=1, cols=len(sec_headers))
table2.alignment = WD_TABLE_ALIGNMENT.CENTER
set_table_borders(table2, color="D5E3D9", size="4", inside=True)
set_col_widths(table2, [4.4, 1.2, 6.1, 5.7])
hdr2 = table2.rows[0]
set_repeat_header(hdr2)
prevent_row_split(hdr2)
for i, h in enumerate(sec_headers):
    cell = hdr2.cells[i]
    set_cell_shading(cell, "5B4A2F")
    set_cell_margins(cell, top=85, start=80, bottom=85, end=80)
    p = cell.paragraphs[0]
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER if i == 1 else WD_ALIGN_PARAGRAPH.LEFT
    p.paragraph_format.space_after = Pt(0)
    r = p.add_run(h)
    set_run_font(r, size=9, bold=True, color=WHITE)
for ridx, rowdata in enumerate(sec_rows):
    row = table2.add_row()
    prevent_row_split(row)
    for i, val in enumerate(rowdata):
        cell = row.cells[i]
        set_cell_shading(cell, "FFFFFF" if ridx % 2 == 0 else "FBF8F2")
        set_cell_margins(cell, top=75, start=80, bottom=75, end=80)
        p = cell.paragraphs[0]
        p.alignment = WD_ALIGN_PARAGRAPH.CENTER if i == 1 else WD_ALIGN_PARAGRAPH.LEFT
        p.paragraph_format.space_after = Pt(0)
        r = p.add_run(val)
        if i == 0:
            set_run_font(r, size=9, bold=True, color=DARK)
        else:
            set_run_font(r, size=8.8, color=DARK)

# section 3
add_section_heading(doc, "03", "考试周与核对方法", "先看自己的系统，再决定复习顺序")

add_body_bullet(doc, "考试周：", "2027 年 1 月 11 日—1 月 24 日；当前学期 1 月 24 日结束，1 月 25 日起放寒假。")
add_body_bullet(doc, "查个人安排：", "登录 i.seu.edu.cn，搜索“我的考试安排”；或打开“数智东南”里的“考试信息”。考试时间、地点以系统为准。")
add_body_bullet(doc, "冲突处理：", "同一时间段撞车，尽快联系九龙湖教五 101 或四牌楼微波楼 100、教务科 52090218 / 52090053。登记截止日（12 月 12 日）已过，如确有冲突不要拖。")
add_body_bullet(doc, "开闭卷：", "学校规定考试形式由课程负责人在开课时公布；本表公开信息未发现明确开卷的笔试科目，一律先按闭卷准备。若老师在课程群明确“开卷/半开卷”，以老师为准。")
add_body_bullet(doc, "考场规则：", "闭卷不得带书包、书籍、笔记、纸张、通讯设备；开卷/半开卷只能带教师指定的资料。")

# checklist
p = doc.add_paragraph()
p.paragraph_format.space_before = Pt(8)
p.paragraph_format.space_after = Pt(3)
r = p.add_run("你的 4 项核对")
set_run_font(r, size=10, bold=True, color=GREEN)

check_table = doc.add_table(rows=2, cols=2)
check_table.alignment = WD_TABLE_ALIGNMENT.CENTER
set_table_borders(check_table, color="FFFFFF", size="4", inside=True)
set_col_widths(check_table, [8.7, 8.7])
checks = [
    "课表里是否同时有“会计学”和“管理学”？还有没有其他专业必修？",
    "“概论”在你课表上的全名是什么？是否与“思想道德与法治”混淆？",
    "Python 教学班是机考，还是纸笔考试？",
    "任课教师是否在课程群发布“开卷/半开卷”？没有就按闭卷。",
]
for idx, txt in enumerate(checks):
    r_idx, c_idx = divmod(idx, 2)
    cell = check_table.cell(r_idx, c_idx)
    set_cell_shading(cell, "F7FBF8")
    set_cell_margins(cell, top=90, start=100, bottom=90, end=100)
    p = cell.paragraphs[0]
    p.paragraph_format.space_after = Pt(0)
    r = p.add_run("□  ")
    set_run_font(r, size=12, bold=True, color=GOLD)
    r = p.add_run(txt)
    set_run_font(r, size=8.8, color=DARK)
for row in check_table.rows:
    prevent_row_split(row)

# section 4
add_section_heading(doc, "04", "复习顺序建议", "学分高不等于一定更难，但值得先投入")

add_body_bullet(doc, "先保数学（8.5 学分，43.6%）：", "工科数学分析 I 和线性代数优先安排固定时段；先过概念、例题、作业错题，再做综合题。数学拉分最直接。")
add_body_bullet(doc, "再攻会计 + 管理（6 学分）：", "会计学抓“分录—报表”主线；管理学抓“计划、组织、领导、控制”框架和案例。两门都按闭卷背诵 + 应用准备。")
add_body_bullet(doc, "思政（3 学分）：", "背框架、记关键词、关注本学期重要时政；不要只等最后两天。")
add_body_bullet(doc, "英语（2 学分）：", "每天听力 + 阅读，保持手感；作文准备 3—4 个通用结构。")
add_body_bullet(doc, "机考/作品（Python 2 学分、AI 导论 1 学分）：", "Python 每周动手写代码；AI 导论的创意作品占 40%，先完成再谈优化。")

# appendix schedule
p = doc.add_paragraph()
p.paragraph_format.space_before = Pt(10)
p.paragraph_format.space_after = Pt(4)
r = p.add_run("附录｜从现在到考试周的节奏")
set_run_font(r, size=11, bold=True, color=GREEN)
r = p.add_run("（建议，不是学校安排）")
set_run_font(r, size=8.5, color=GRAY)

plan_headers = ["时间", "主线", "具体动作"]
plan_rows = [
    ("12月17—20日", "数学打底", "工数/线代过一遍概念与例题；确认会计、管理学的考核形式"),
    ("12月21—27日", "数学 + 会计", "数学专题与错题；会计学分录/报表主线；Python 至少上机一次"),
    ("12月28日—1月3日", "会计 + 管理 + 思政", "会计/管理各做一套综合题；思政搭框架；英语保持听力"),
    ("1月4—10日", "模拟 + 背诵", "数学限时模拟；错题回看；思政/管理背诵；AI 创意作品收尾"),
    ("1月11—24日", "考试周", "只看错题和框架，按个人考试安排调整"),
]
plan_table = doc.add_table(rows=1, cols=len(plan_headers))
plan_table.alignment = WD_TABLE_ALIGNMENT.CENTER
set_table_borders(plan_table, color="D5E3D9", size="4", inside=True)
set_col_widths(plan_table, [3.0, 4.2, 10.2])
hdr3 = plan_table.rows[0]
set_repeat_header(hdr3)
prevent_row_split(hdr3)
for i, h in enumerate(plan_headers):
    cell = hdr3.cells[i]
    set_cell_shading(cell, GREEN)
    set_cell_margins(cell, top=75, start=80, bottom=75, end=80)
    p = cell.paragraphs[0]
    p.paragraph_format.space_after = Pt(0)
    r = p.add_run(h)
    set_run_font(r, size=8.5, bold=True, color=WHITE)
for ridx, rowdata in enumerate(plan_rows):
    row = plan_table.add_row()
    prevent_row_split(row)
    for i, val in enumerate(rowdata):
        cell = row.cells[i]
        set_cell_shading(cell, "FFFFFF" if ridx % 2 == 0 else "F7FBF8")
        set_cell_margins(cell, top=65, start=80, bottom=65, end=80)
        p = cell.paragraphs[0]
        p.paragraph_format.space_after = Pt(0)
        r = p.add_run(val)
        if i == 1:
            set_run_font(r, size=8.2, bold=True, color=DARK)
        else:
            set_run_font(r, size=8.2, color=DARK)

# section 5
add_section_heading(doc, "05", "依据与限制", "可公开核验的信息 + 必要的说明")

p = doc.add_paragraph()
p.paragraph_format.space_before = Pt(0)
p.paragraph_format.space_after = Pt(3)
r = p.add_run("截至 2026 年 12 月 17 日，公开网页可核验到校历、考试周、2026 级部分培养方案、2026 秋季经管开课/教材清单和课程网站；但“会计学+人工智能”2026 级完整培养方案、个人课表、考试时间地点和最终开闭卷未公开。主表中会计学、管理学的考试属性由开课清单 + 同课程历史安排推定，故标为“中”；请用个人课表做最后确认。")
set_run_font(r, size=8.8, color=GRAY)

sources = [
    ("教务处：关于查询2026-2027学年秋季学期期末考试安排的通知（2026-12-01）", "https://jwc.seu.edu.cn/2026/1124/c71422a590662/page.htm"),
    ("教务处：东南大学2026-2027学年校历", "https://jwc.seu.edu.cn/dndx2026w2027xnxl/list.htm"),
    ("教务处：东南大学2026级本科新生二次选拔公告（含会计学+人工智能项目简介，2026-08-10）", "https://jwc.seu.edu.cn/2026/0810/c21676a578974/page.psp"),
    ("经管学院：2025-2026学年春季学期、2026-2027学年暑期学校和2026-2027学年秋季学期课程教材选用审核结果公示（2026-10-20）", "https://em.seu.edu.cn/2026/1020/c57191a586869/page.htm"),
    ("网络空间安全学院：2026级本科人才培养方案（2026-11-17，用于对照2026级公共基础课学分）", "https://cyber.seu.edu.cn/2026/1117/c18206a589774/page.htm"),
    ("人工智能通识导论（理工版）2026年秋季学期课程页", "https://palm.seu.edu.cn/wangdb/introAI/"),
    ("教务处：东南大学本科课程考核管理条例（修订）", "https://jwc.seu.edu.cn/_upload/article/files/e2/b3/3e6a134c4b139727811b35704f33/6c1325a0-6378-4240-883a-7613ef2d7eae.pdf"),
    ("经管学院：2025级文科试验班类（数智经济与智能管理）分流方案（用于对照第一学期课程结构）", "https://em.seu.edu.cn/_upload/article/files/5c/ca/0110e691473badb6715980f9b079/05a4e9f3-a136-41f2-9548-9f8a574cf0c3.pdf"),
    ("教务处：2026级新生2026-2027学年秋季学期课程及军训选课通知（个人培养方案查询入口说明）", "https://jwc.seu.edu.cn/2026/0827/c21678a580570/page.htm"),
]
for idx, (label, url) in enumerate(sources, 1):
    p = doc.add_paragraph()
    p.paragraph_format.left_indent = Cm(0.35)
    p.paragraph_format.first_line_indent = Cm(-0.35)
    p.paragraph_format.space_before = Pt(1)
    p.paragraph_format.space_after = Pt(1)
    p.paragraph_format.line_spacing = 1.15
    r = p.add_run(f"[{idx}]  ")
    set_run_font(r, size=8.2, color=GRAY)
    add_hyperlink(p, url, label, size=8.2)

p = doc.add_paragraph()
p.paragraph_format.space_before = Pt(8)
p.paragraph_format.space_after = Pt(0)
p.alignment = WD_ALIGN_PARAGRAPH.LEFT
r = p.add_run("本表是“公开信息交叉核对版”，不替代教务系统个人方案和任课教师通知。若你的课表与本表有出入，以你的课表为准。")
set_run_font(r, size=8.2, color=GRAY, italic=True)

# closing
p = doc.add_paragraph()
p.paragraph_format.space_before = Pt(10)
p.paragraph_format.space_after = Pt(0)
p.alignment = WD_ALIGN_PARAGRAPH.RIGHT
r = p.add_run("祝期末顺利。")
set_run_font(r, size=10, bold=True, color=GREEN)

# document properties
doc.core_properties.title = "东南大学2026级会计学+人工智能双学士学位大一上学期期末笔试科目清单"
doc.core_properties.subject = "按学分降序整理需笔试科目及开卷情况"
doc.core_properties.author = "期末备考整理"
doc.core_properties.comments = "基于公开信息交叉核对；具体以个人课表和任课教师通知为准。"

doc.save(OUT)
print("saved", os.path.abspath(OUT))
