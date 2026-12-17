# -*- coding: utf-8 -*-
from docx import Document
from docx.shared import Cm, Pt, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.enum.table import WD_TABLE_ALIGNMENT
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.opc.constants import RELATIONSHIP_TYPE as RT
import os

GREEN = "005A3C"
DARK_GREEN = "004631"
GOLD = "B08A45"
DARK = "1F1F1F"
GRAY = "666666"
LIGHT = "F4F8F5"
LIGHT2 = "F7FBF8"
WHITE = "FFFFFF"

OUT = "东南大学_四门课免费网课推荐_速通版.docx"

def shading(cell, fill):
    tcPr = cell._tc.get_or_add_tcPr()
    shd = tcPr.find(qn('w:shd'))
    if shd is None:
        shd = OxmlElement('w:shd')
        tcPr.append(shd)
    shd.set(qn('w:val'), 'clear')
    shd.set(qn('w:fill'), fill)

def cell_margins(cell, top=70, start=80, bottom=70, end=80):
    tcPr = cell._tc.get_or_add_tcPr()
    tcMar = tcPr.find(qn('w:tcMar'))
    if tcMar is None:
        tcMar = OxmlElement('w:tcMar')
        tcPr.append(tcMar)
    for tag, val in [('w:top', top), ('w:start', start), ('w:bottom', bottom), ('w:end', end)]:
        node = tcMar.find(qn(tag))
        if node is None:
            node = OxmlElement(tag)
            tcMar.append(node)
        node.set(qn('w:w'), str(val))
        node.set(qn('w:type'), 'dxa')

def table_borders(table, color="D5E3D9", size="4", inside=True):
    tblPr = table._tbl.tblPr
    borders = tblPr.find(qn('w:tblBorders'))
    if borders is None:
        borders = OxmlElement('w:tblBorders')
        tblPr.append(borders)
    edges = ['top', 'left', 'bottom', 'right']
    if inside:
        edges += ['insideH', 'insideV']
    for edge in edges:
        el = borders.find(qn('w:' + edge))
        if el is None:
            el = OxmlElement('w:' + edge)
            borders.append(el)
        el.set(qn('w:val'), 'single')
        el.set(qn('w:sz'), size)
        el.set(qn('w:space'), '0')
        el.set(qn('w:color'), color)

def no_borders(table):
    tblPr = table._tbl.tblPr
    borders = tblPr.find(qn('w:tblBorders'))
    if borders is None:
        borders = OxmlElement('w:tblBorders')
        tblPr.append(borders)
    for edge in ['top', 'left', 'bottom', 'right', 'insideH', 'insideV']:
        el = borders.find(qn('w:' + edge))
        if el is None:
            el = OxmlElement('w:' + edge)
            borders.append(el)
        el.set(qn('w:val'), 'nil')

def cell_border(cell, edge, color, size=20):
    tcPr = cell._tc.get_or_add_tcPr()
    tcBorders = tcPr.find(qn('w:tcBorders'))
    if tcBorders is None:
        tcBorders = OxmlElement('w:tcBorders')
        tcPr.append(tcBorders)
    el = tcBorders.find(qn('w:' + edge))
    if el is None:
        el = OxmlElement('w:' + edge)
        tcBorders.append(el)
    el.set(qn('w:val'), 'single')
    el.set(qn('w:sz'), str(size))
    el.set(qn('w:space'), '0')
    el.set(qn('w:color'), color)

def col_widths(table, widths):
    table.autofit = False
    table.allow_autofit = False
    tblPr = table._tbl.tblPr
    tblW = tblPr.find(qn('w:tblW'))
    if tblW is None:
        tblW = OxmlElement('w:tblW')
        tblPr.append(tblW)
    tblW.set(qn('w:type'), 'dxa')
    tblW.set(qn('w:w'), str(sum(int(Cm(w).twips) for w in widths)))
    layout = OxmlElement('w:tblLayout')
    layout.set(qn('w:type'), 'fixed')
    tblPr.append(layout)
    for i, w in enumerate(widths):
        table._tbl.tblGrid.gridCol_lst[i].set(qn('w:w'), str(int(Cm(w).twips)))
    for row in table.rows:
        for i, w in enumerate(widths):
            row.cells[i].width = Cm(w)

def repeat_header(row):
    trPr = row._tr.get_or_add_trPr()
    el = OxmlElement('w:tblHeader')
    el.set(qn('w:val'), 'true')
    trPr.append(el)

def no_split(row):
    trPr = row._tr.get_or_add_trPr()
    trPr.append(OxmlElement('w:cantSplit'))

def font(run, size=None, bold=None, color=None, italic=None):
    run.font.name = 'Calibri'
    rPr = run._element.get_or_add_rPr()
    rFonts = rPr.find(qn('w:rFonts'))
    if rFonts is None:
        rFonts = OxmlElement('w:rFonts')
        rPr.append(rFonts)
    rFonts.set(qn('w:ascii'), 'Calibri')
    rFonts.set(qn('w:hAnsi'), 'Calibri')
    rFonts.set(qn('w:eastAsia'), '微软雅黑')
    if size is not None:
        run.font.size = Pt(size)
    if bold is not None:
        run.font.bold = bold
    if italic is not None:
        run.font.italic = italic
    if color is not None:
        run.font.color.rgb = RGBColor.from_string(color)

def para(container, text="", size=10.3, color=DARK, bold=False, align=WD_ALIGN_PARAGRAPH.LEFT,
         before=0, after=0, line=1.32, left=0, first=0, keep=False):
    p = container.add_paragraph()
    p.alignment = align
    pf = p.paragraph_format
    pf.space_before = Pt(before)
    pf.space_after = Pt(after)
    pf.line_spacing = line
    pf.left_indent = Cm(left)
    pf.first_line_indent = Cm(first)
    pf.keep_with_next = keep
    if text:
        r = p.add_run(text)
        font(r, size=size, bold=bold, color=color)
    return p

def hyperlink(paragraph, url, text, size=8.0, color=GREEN):
    r_id = paragraph.part.relate_to(url, RT.HYPERLINK, is_external=True)
    h = OxmlElement('w:hyperlink')
    h.set(qn('r:id'), r_id)
    r = OxmlElement('w:r')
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
    u = OxmlElement('w:u')
    u.set(qn('w:val'), 'single')
    rPr.append(u)
    r.append(rPr)
    t = OxmlElement('w:t')
    t.set(qn('xml:space'), 'preserve')
    t.text = text
    r.append(t)
    h.append(r)
    paragraph._p.append(h)

def bottom_border(paragraph, color=GREEN, size=10, space=4):
    pPr = paragraph._p.get_or_add_pPr()
    pBdr = pPr.find(qn('w:pBdr'))
    if pBdr is None:
        pBdr = OxmlElement('w:pBdr')
        pPr.append(pBdr)
    b = pBdr.find(qn('w:bottom'))
    if b is None:
        b = OxmlElement('w:bottom')
        pBdr.append(b)
    b.set(qn('w:val'), 'single')
    b.set(qn('w:sz'), str(size))
    b.set(qn('w:space'), str(space))
    b.set(qn('w:color'), color)

def page_number(paragraph):
    r = paragraph.add_run()
    font(r, size=8.5, color=GRAY)
    f1 = OxmlElement('w:fldChar')
    f1.set(qn('w:fldCharType'), 'begin')
    it = OxmlElement('w:instrText')
    it.set(qn('xml:space'), 'preserve')
    it.text = 'PAGE'
    f2 = OxmlElement('w:fldChar')
    f2.set(qn('w:fldCharType'), 'end')
    r._r.append(f1)
    r._r.append(it)
    r._r.append(f2)

def section_heading(doc, number, title, subtitle=None):
    p = doc.add_paragraph()
    p.paragraph_format.space_before = Pt(12)
    p.paragraph_format.space_after = Pt(5)
    p.paragraph_format.keep_with_next = True
    r = p.add_run(number + "  ")
    font(r, size=10.5, bold=True, color=GOLD)
    r = p.add_run(title)
    font(r, size=13, bold=True, color=GREEN)
    if subtitle:
        r = p.add_run("  " + subtitle)
        font(r, size=8.8, color=GRAY)
    bottom_border(p, color="C9D9CE", size=4, space=2)

def bullet(doc, lead, text, size=9.9):
    p = doc.add_paragraph()
    p.paragraph_format.left_indent = Cm(0.2)
    p.paragraph_format.first_line_indent = Cm(-0.2)
    p.paragraph_format.space_before = Pt(0)
    p.paragraph_format.space_after = Pt(2.5)
    p.paragraph_format.line_spacing = 1.3
    r = p.add_run("• ")
    font(r, size=size, bold=True, color=GOLD)
    if lead:
        r = p.add_run(lead)
        font(r, size=size, bold=True, color=DARK)
    r = p.add_run(text)
    font(r, size=size, color=DARK)

def course_table(doc, rows):
    headers = ["定位", "课程 / UP主", "分集 · 实际时长 · 折合课时", "平台 / 链接"]
    t = doc.add_table(rows=1, cols=4)
    t.alignment = WD_TABLE_ALIGNMENT.CENTER
    table_borders(t, color="D5E3D9", size="4", inside=True)
    col_widths(t, [1.5, 6.6, 4.0, 5.3])
    hdr = t.rows[0]
    repeat_header(hdr)
    no_split(hdr)
    for i, h in enumerate(headers):
        c = hdr.cells[i]
        shading(c, GREEN)
        cell_margins(c, top=80, start=65, bottom=80, end=65)
        p = c.paragraphs[0]
        p.paragraph_format.space_after = Pt(0)
        r = p.add_run(h)
        font(r, size=8.5, bold=True, color=WHITE)
    for ridx, (pos, course, length, link_label, link_url, note) in enumerate(rows):
        row = t.add_row()
        no_split(row)
        vals = [pos, course, length, ""]
        for i, val in enumerate(vals):
            c = row.cells[i]
            shading(c, WHITE if ridx % 2 == 0 else LIGHT2)
            cell_margins(c, top=70, start=65, bottom=70, end=65)
            p = c.paragraphs[0]
            p.paragraph_format.space_after = Pt(0)
            if val:
                r = p.add_run(val)
                if i == 0:
                    font(r, size=8.5, bold=True, color=GREEN)
                elif i == 1:
                    font(r, size=8.8, bold=True, color=DARK)
                else:
                    font(r, size=8.2, color=DARK)
        # platform link
        c = row.cells[3]
        shading(c, WHITE if ridx % 2 == 0 else LIGHT2)
        cell_margins(c, top=70, start=65, bottom=70, end=65)
        p = c.paragraphs[0]
        p.paragraph_format.space_after = Pt(0)
        r = p.add_run("B站（免费）")
        font(r, size=8.5, bold=True, color=GREEN)
        p2 = c.add_paragraph()
        p2.paragraph_format.space_before = Pt(1)
        p2.paragraph_format.space_after = Pt(0)
        hyperlink(p2, link_url, link_label, size=7.8)
        if note:
            p3 = c.add_paragraph()
            p3.paragraph_format.space_before = Pt(1)
            p3.paragraph_format.space_after = Pt(0)
            r = p3.add_run(note)
            font(r, size=7.6, color=GRAY)
    return t

# ---- setup ----
doc = Document()
sec = doc.sections[0]
sec.page_height = Cm(29.7)
sec.page_width = Cm(21.0)
sec.top_margin = Cm(1.75)
sec.bottom_margin = Cm(1.6)
sec.left_margin = Cm(1.8)
sec.right_margin = Cm(1.8)
sec.header_distance = Cm(0.75)
sec.footer_distance = Cm(0.75)

style = doc.styles['Normal']
style.font.name = 'Calibri'
style.font.size = Pt(10.3)
style._element.rPr.rFonts.set(qn('w:eastAsia'), '微软雅黑')
style.paragraph_format.line_spacing = 1.32

# header
hp = sec.header.paragraphs[0]
r = hp.add_run("东南大学  ·  2026级 会计学+人工智能  |  四门课免费网课推荐")
font(r, size=8.3, color=GRAY)
hp.paragraph_format.space_after = Pt(0)
bottom_border(hp, color="D7E9DD", size=4, space=2)

# footer
fp = sec.footer.paragraphs[0]
fp.alignment = WD_ALIGN_PARAGRAPH.CENTER
r = fp.add_run("免费网课推荐  ·  第 ")
font(r, size=8.3, color=GRAY)
page_number(fp)
r = fp.add_run(" 页")
font(r, size=8.3, color=GRAY)

# title
p = doc.add_paragraph()
p.paragraph_format.space_before = Pt(8)
p.paragraph_format.space_after = Pt(2)
r = p.add_run("2026—2027 学年秋季学期  /  期末备考")
font(r, size=8.8, bold=True, color=GREEN)

p = doc.add_paragraph()
p.paragraph_format.space_before = Pt(0)
p.paragraph_format.space_after = Pt(2)
r = p.add_run("四门课免费网课推荐")
font(r, size=22, bold=True, color=DARK_GREEN)

p = doc.add_paragraph()
p.paragraph_format.space_before = Pt(0)
p.paragraph_format.space_after = Pt(3)
r = p.add_run("会计学 + 人工智能  ·  按你手中的教材逐门核对  ·  速通版")
font(r, size=12.5, bold=True, color=GOLD)

p = doc.add_paragraph()
p.paragraph_format.space_before = Pt(0)
p.paragraph_format.space_after = Pt(2)
r = p.add_run("截至 2026年12月17日  |  全部为 B 站普通投稿（非付费课堂）  |  时长按分P实际合计")
font(r, size=8.7, color=GRAY)
bottom_border(p, color=GREEN, size=12, space=4)

# stats
st = doc.add_table(rows=1, cols=3)
st.alignment = WD_TABLE_ALIGNMENT.CENTER
no_borders(st)
col_widths(st, [5.8, 5.8, 5.8])
data = [("4 门", "教材全部核对"), ("8 个", "主推 + 补弱课程"), ("33–42h", "建议总投入（含1.25x）")]
for i, (big, small) in enumerate(data):
    c = st.cell(0, i)
    shading(c, LIGHT)
    cell_margins(c, top=120, start=140, bottom=120, end=140)
    p1 = c.paragraphs[0]
    p1.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p1.paragraph_format.space_after = Pt(0)
    r = p1.add_run(big)
    font(r, size=16.5, bold=True, color=GREEN)
    p2 = c.add_paragraph()
    p2.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p2.paragraph_format.space_before = Pt(2)
    p2.paragraph_format.space_after = Pt(0)
    r = p2.add_run(small)
    font(r, size=8.2, color=GRAY)
for row in st.rows:
    no_split(row)

# summary box
box = doc.add_table(rows=1, cols=1)
box.alignment = WD_TABLE_ALIGNMENT.CENTER
no_borders(box)
col_widths(box, [17.4])
c = box.cell(0, 0)
shading(c, LIGHT)
cell_margins(c, top=130, start=220, bottom=130, end=220)
cell_border(c, 'left', GREEN, size=22)
p = c.paragraphs[0]
p.paragraph_format.space_after = Pt(3)
r = p.add_run("先看结论")
font(r, size=9.8, bold=True, color=GREEN)
p = c.add_paragraph()
p.paragraph_format.space_after = Pt(2)
r = p.add_run("数学：框框 7h16m + 教材第1章 3h38m；线代：框框 4h53m + 张小向 51讲；管理学：5h38m 带背 + 江哥 7h22m 精讲；会计：5h02m 速成 + 马勇 46集选章。")
font(r, size=9.7, bold=True, color=DARK)
p = c.add_paragraph()
p.paragraph_format.space_before = Pt(0)
p.paragraph_format.space_after = Pt(0)
r = p.add_run("零基础不要只刷“带背/速成”：每门至少配一个精讲。视频本体免费；若评论区卖资料或“完整版”，不是必需。总时长是页面实际合计，不是标题标称。")
font(r, size=8.5, color=GRAY)

# overview
section_heading(doc, "00", "一页总览", "先看这张表，再往下翻")
ov_headers = ["课程", "主推速通", "补弱 / 精讲", "建议投入"]
ov_rows = [
    ("工科数学分析（上）", "框框 7h16m / 12P", "教材第1章 3h38m / 10P", "10–11h"),
    ("线性代数", "框框 4h53m / 10P", "张小向 51讲 / 15h06m", "8–12h"),
    ("管理学", "5h38m 带背 / 18P", "江哥 7h22m / 26P", "8–10h"),
    ("会计学基础", "5h02m 速成 / 10P", "马勇 46集 / 35h12m", "7–9h"),
]
ot = doc.add_table(rows=1, cols=4)
ot.alignment = WD_TABLE_ALIGNMENT.CENTER
table_borders(ot, color="D5E3D9", size="4", inside=True)
col_widths(ot, [3.6, 4.5, 5.0, 2.3])
hdr = ot.rows[0]
repeat_header(hdr)
no_split(hdr)
for i, h in enumerate(ov_headers):
    c = hdr.cells[i]
    shading(c, GREEN)
    cell_margins(c, top=80, start=65, bottom=80, end=65)
    p = c.paragraphs[0]
    p.paragraph_format.space_after = Pt(0)
    r = p.add_run(h)
    font(r, size=8.6, bold=True, color=WHITE)
for ridx, rowdata in enumerate(ov_rows):
    row = ot.add_row()
    no_split(row)
    for i, val in enumerate(rowdata):
        c = row.cells[i]
        shading(c, WHITE if ridx % 2 == 0 else LIGHT2)
        cell_margins(c, top=75, start=65, bottom=75, end=65)
        p = c.paragraphs[0]
        p.alignment = WD_ALIGN_PARAGRAPH.CENTER if i == 3 else WD_ALIGN_PARAGRAPH.LEFT
        p.paragraph_format.space_after = Pt(0)
        r = p.add_run(val)
        if i == 0:
            font(r, size=8.8, bold=True, color=DARK)
        elif i == 3:
            font(r, size=8.8, bold=True, color=GREEN)
        else:
            font(r, size=8.5, color=DARK)

p = doc.add_paragraph()
p.paragraph_format.space_before = Pt(4)
p.paragraph_format.space_after = Pt(0)
r = p.add_run("建议投入按 1.25 倍速 + 选看 + 做题估算，不是把视频总时长简单相加。")
font(r, size=7.8, color=GRAY)

# how to use
section_heading(doc, "使用说明", "为什么这样配", "速通建立地图，精讲补漏洞")
bullet(doc, "免费：", "表内 8 门都是 B 站普通投稿，非“课堂/充电专属”。网页和 App 都能看；页面出现“¥”“课堂”或“购买”的不要点错。")
bullet(doc, "时长：", "按 2026-12-17 页面分P合计。标题写“6小时/4小时/5.5小时”的，实际分别是 7h16m / 4h53m / 5h38m。")
bullet(doc, "零基础：", "先速通看“考什么”，再回精讲补“为什么”。不要一上来只看带背，也不要从头到尾刷两套完整课。")
bullet(doc, "做题：", "视频只解决“听懂”，分数靠“会写”。每门至少做教材章末题/书内模拟卷/老师作业。")

# textbook verification
section_heading(doc, "教材核对", "你给的四本，网上都能对上", "2026-12-17 检索")
tb_headers = ["课程", "你提供的信息", "核对结果"]
tb_rows = [
    ("工科数学分析（上）", "潮小李、李慧玲、周吴杰", "准确。高等教育出版社，2023-06，ISBN 978-7-04-059748-6，344页，江苏省重点教材。上册4章：极限与连续、微分学、积分学、常微分方程；附录含实数、数学归纳法、Mathematica。"),
    ("线性代数（第三版）", "张小向领衔主编", "基本准确。科学出版社，2023-12，ISBN 978-7-03-077238-1，243页。作者署名：陈建龙、周建华、张小向、韩瑞珠、周后翌；张小向是核心作者，B站51讲由他主讲。书内有90+讲解视频、20个案例、6套模拟卷。"),
    ("管理学（第二版）", "《管理学》编写组", "准确。马工程重点教材，高等教育出版社，2025-07，ISBN 978-7-04-063588-1，49.60元。绪论+16章，6篇。"),
    ("会计学基础（第9版）", "陈爱玲、崔智敏", "准确。中国人民大学出版社，2026-07，ISBN 978-7-300-35388-3，12章。第9版按最新增值税税率和报表格式修订，每章新增“即测即评”，书后附“会计单项模拟实验”。"),
]
tt = doc.add_table(rows=1, cols=3)
tt.alignment = WD_TABLE_ALIGNMENT.CENTER
table_borders(tt, color="D5E3D9", size="4", inside=True)
col_widths(tt, [3.5, 3.5, 10.4])
hdr = tt.rows[0]
repeat_header(hdr)
no_split(hdr)
for i, h in enumerate(tb_headers):
    c = hdr.cells[i]
    shading(c, "5B4A2F")
    cell_margins(c, top=80, start=65, bottom=80, end=65)
    p = c.paragraphs[0]
    p.paragraph_format.space_after = Pt(0)
    r = p.add_run(h)
    font(r, size=8.6, bold=True, color=WHITE)
for ridx, rowdata in enumerate(tb_rows):
    row = tt.add_row()
    no_split(row)
    for i, val in enumerate(rowdata):
        c = row.cells[i]
        shading(c, WHITE if ridx % 2 == 0 else "FBF8F2")
        cell_margins(c, top=75, start=65, bottom=75, end=65)
        p = c.paragraphs[0]
        p.paragraph_format.space_after = Pt(0)
        r = p.add_run(val)
        if i == 0:
            font(r, size=8.7, bold=True, color=DARK)
        elif i == 1:
            font(r, size=8.2, color=GRAY)
        else:
            font(r, size=8.1, color=DARK)

p = doc.add_paragraph()
p.paragraph_format.space_before = Pt(4)
p.paragraph_format.space_after = Pt(0)
r = p.add_run("两点说明：① 线性代数版权页第一作者是陈建龙，不是张小向；你记的“张小向线代”对应的是他主讲的课程和团队。② 学校 2026 秋经管教材公示中，会计曾列夏冬林《会计学原理与方法》第3版；不同教学班版本可能不同，本表按你手中的第9版。")
font(r, size=7.8, color=GRAY)

# ===== course 1 =====
section_heading(doc, "01", "工科数学分析（上册）", "5学分 · 最该先补")
p = doc.add_paragraph()
p.paragraph_format.space_before = Pt(0)
p.paragraph_format.space_after = Pt(2)
r = p.add_run("潮小李、李慧玲、周吴杰  |  高教社 2023  |  ISBN 978-7-04-059748-6")
font(r, size=8.5, color=GRAY)
bullet(doc, "教材结构：", "4章 + 附录。第1章的实数完备性、一致连续是“工科数分”区别于普通高数的部分，也是速成课最容易漏的证明题来源。")
bullet(doc, "考试重点：", "极限与连续、导数与中值定理、不定积分/定积分、定积分应用、常微分方程。")
course_table(doc, [
    ("主推速通", "《高等数学(上)》6小时速成课\n框框老师", "12P / 7h16m / 9.7课时", "BV1mN411r7VM", "https://www.bilibili.com/video/BV1mN411r7VM", "标题6h，实际7h16m；高数，不含实数完备性证明"),
    ("教材补丁", "《工科数学分析》第1章逐节精讲\nBa1Ch3ngKSW", "10P / 3h38m / 4.8课时", "BV1nc41147yF", "https://www.bilibili.com/video/BV1nc41147yF", "严格用你的教材；只有第1章，不是全册"),
])
p = doc.add_paragraph()
p.paragraph_format.space_before = Pt(6)
p.paragraph_format.space_after = Pt(2)
r = p.add_run("零基础路线（约 10–11h）")
font(r, size=10, bold=True, color=GREEN)
bullet(doc, "先建地图：", "框框第1–2讲（极限与连续，约 1h08m）→ 教材第1章 10P（3h38m，1.25x）→ 回框框第3–8讲（导数、中值、积分、微分方程）。")
bullet(doc, "补证明：", "第1章重点看 1.1 实数完备性、1.5 连续/一致连续；这些框框不讲。证明题不要求全会，但定义、定理条件、典型反例要能写。")
bullet(doc, "练习：", "教材章末题至少做一遍；计算题按“极限—导数—积分—微分方程”四类整理错题。时间只有8h时，框框P1–P8 + 教材1.1/1.5 是最低配置。")
p = doc.add_paragraph()
p.paragraph_format.space_before = Pt(4)
p.paragraph_format.space_after = Pt(0)
r = p.add_run("避坑：不要用普通高数速成替代数分证明；不要只看视频不做积分计算；框框标题6h，实际7h16m，预留时间。")
font(r, size=8.2, color=GRAY)

# ===== course 2 =====
section_heading(doc, "02", "线性代数（第三版）", "3.5学分 · 题型最固定")
p = doc.add_paragraph()
p.paragraph_format.space_before = Pt(0)
p.paragraph_format.space_after = Pt(2)
r = p.add_run("陈建龙、周建华、张小向、韩瑞珠、周后翌  |  科学出版社 2023  |  ISBN 978-7-03-077238-1")
font(r, size=8.5, color=GRAY)
bullet(doc, "教材结构：", "矩阵 → n维向量 → 线性方程组 → 特征值与特征向量 → 二次型。书内二维码有90+讲解视频、20个案例、6套综合模拟卷。")
bullet(doc, "考试重点：", "矩阵运算/初等变换/秩、线性方程组解的结构、特征值与相似对角化、二次型；注意代数概念的几何背景与实际应用背景题。")
course_table(doc, [
    ("主推速通", "《线性代数》4小时速成课（不挂科）\n框框老师", "10P / 4h53m / 6.5课时", "BV1Ey4y147xn", "https://www.bilibili.com/video/BV1Ey4y147xn", "标题4h，实际4h53m；从行列式讲起"),
    ("教材精讲", "【东南大学】张小向·线性代数（51课时）\n东南大学", "51P / 15h06m / 20.1课时", "BV18h411U7hQ", "https://www.bilibili.com/video/BV18h411U7hQ", "教材作者主讲；2021年录制，细节以第三版为准"),
])
p = doc.add_paragraph()
p.paragraph_format.space_before = Pt(6)
p.paragraph_format.space_after = Pt(2)
r = p.add_run("零基础路线（约 8–12h）")
font(r, size=10, bold=True, color=GREEN)
bullet(doc, "先速通：", "框框 4h53m（1.25x ≈ 4h）先建立题型地图：行列式、矩阵、向量/秩、方程组、特征值、二次型。")
bullet(doc, "再精讲：", "按教材章节看张小向，1.5–2x，只补不会的章。顺序：第1章矩阵 → 第2章向量/秩 → 第3章方程组 → 第4章特征值 → 第5章二次型。")
bullet(doc, "做卷：", "书内 6 套综合模拟卷至少做 2 套；扫书内二维码看难点视频。51讲不必全看，2倍速全看约7.5h。")
p = doc.add_paragraph()
p.paragraph_format.space_before = Pt(4)
p.paragraph_format.space_after = Pt(0)
r = p.add_run("避坑：框框从行列式开始，你的教材从矩阵开始，顺序不同不代表不配套；官方51讲录制早于第三版，核心内容一致，表述以书为准。")
font(r, size=8.2, color=GRAY)

# ===== course 3 =====
section_heading(doc, "03", "管理学（第二版）", "3学分 · 背诵+案例")
p = doc.add_paragraph()
p.paragraph_format.space_before = Pt(0)
p.paragraph_format.space_after = Pt(2)
r = p.add_run("《管理学》编写组  |  高等教育出版社 2025-07 第2版  |  ISBN 978-7-04-063588-1")
font(r, size=8.5, color=GRAY)
bullet(doc, "教材结构：", "绪论 + 16章，6篇；马工程重点教材。第二版有更新，老版视频会漏新表述。")
bullet(doc, "考试重点：", "管理职能与理论演变、决策、组织设计、领导/激励/沟通、控制/风险、创新；案例题重框架和术语。")
course_table(doc, [
    ("主推速通", "马工程-管理学2025年7月第2版 考点挖空带背 5.5小时刷完\n考研你终硕", "18P / 5h38m / 7.5课时", "BV1LvywBVEgu", "https://www.bilibili.com/video/BV1LvywBVEgu", "严格按第2版；是带背，不是零基础精讲"),
    ("系统精讲", "【马工程第2版管理学】\n江哥讲管理", "26P / 7h22m / 9.8课时", "BV1EzXZB4EVq", "https://www.bilibili.com/video/BV1EzXZB4EVq", "按章精讲；先看第1–2、9–14章"),
])
p = doc.add_paragraph()
p.paragraph_format.space_before = Pt(6)
p.paragraph_format.space_after = Pt(2)
r = p.add_run("零基础路线（约 8–10h）")
font(r, size=10, bold=True, color=GREEN)
bullet(doc, "先理解：", "江哥第1–2章（管理、理论演变）+ 第9–14章（领导、激励、沟通、控制、风险）；其他章可先用教材目录搭框架。")
bullet(doc, "再带背：", "5h38m 带背（1.25x ≈ 4.5h），边看边填挖空；这是二刷工具，不是第一遍。")
bullet(doc, "练案例：", "用第2版目录回忆“计划—组织—领导—控制—创新”，练2–3道案例；答题先写理论，再结合材料。")
p = doc.add_paragraph()
p.paragraph_format.space_before = Pt(4)
p.paragraph_format.space_after = Pt(0)
r = p.add_run("避坑：不要只背“计划组织领导控制”；第2版有更新，老版（第1版/罗宾斯/周三多）不能完全替代；5.5h 带背零基础单刷会听不懂。")
font(r, size=8.2, color=GRAY)

# ===== course 4 =====
section_heading(doc, "04", "会计学基础（第9版）", "3学分 · 分录和报表")
p = doc.add_paragraph()
p.paragraph_format.space_before = Pt(0)
p.paragraph_format.space_after = Pt(2)
r = p.add_run("陈爱玲、崔智敏  |  中国人民大学出版社 2026-07 第9版  |  ISBN 978-7-300-35388-3")
font(r, size=8.5, color=GRAY)
bullet(doc, "教材结构：", "12章；第9版按最新增值税税率和财务报表格式修订，每章有“即测即评”，书后附“会计单项模拟实验”。")
bullet(doc, "考试重点：", "借贷记账法、企业主要经济业务核算、会计凭证/账簿、财产清查、资产负债表/利润表。")
course_table(doc, [
    ("主推速通", "《基础会计学》5小时复习速成资源\n一只淮南的橘子", "10P / 5h02m / 6.7课时", "BV1Bz2HYUE1D", "https://www.bilibili.com/video/BV1Bz2HYUE1D", "覆盖9大模块；第5/11/12章覆盖弱"),
    ("系统补课", "财会大学生期末救急速通《基础会计学》\n马勇老师讲会计", "46P / 35h12m / 46.9课时", "BV11t7A6aELy", "https://www.bilibili.com/video/BV11t7A6aELy", "不要从头刷；只补薄弱章"),
])
p = doc.add_paragraph()
p.paragraph_format.space_before = Pt(6)
p.paragraph_format.space_after = Pt(2)
r = p.add_run("零基础路线（约 7–9h）")
font(r, size=10, bold=True, color=GREEN)
bullet(doc, "先速通：", "5h02m 速成（1.25x ≈ 4h）；第4章“主要经济业务的核算”1h57m 不要倍速，跟着手写会计分录。")
bullet(doc, "再补弱：", "马勇只补：借贷记账法（1h37）、会计凭证/账簿、报表；跳过成本核算/政府会计（超出第9版）。")
bullet(doc, "必做：", "第5章账户分类、第11章会计工作组织、第12章会计职业道德，视频覆盖弱，直接看教材；每章“即测即评”做完，书后模拟实验完整做1遍。")
p = doc.add_paragraph()
p.paragraph_format.space_before = Pt(4)
p.paragraph_format.space_after = Pt(0)
r = p.add_run("避坑：视频是通用基础会计，不是第9版逐页配套；最新税率/报表格式按教材；评论区“完整版/资料”不是必需，别付费。")
font(r, size=8.2, color=GRAY)

# ===== schedule =====
section_heading(doc, "时间分配", "按 3 周半、每天 1.5–2h 安排")
bullet(doc, "总量：", "四门约 33–42h（含1.25倍速、选看、做题）。数学和线代优先，管理/会计放在周末整块时间。")
bullet(doc, "顺序：", "先数学（最难且5学分）→ 线代（题型固定）→ 会计（要动手）→ 管理（背诵可后置）。每天至少留30分钟做题/默写。")
bullet(doc, "最低配置：", "数学：框框P1–P8 + 教材1.1/1.5；线代：框框4h53m + 书内2套模拟卷；管理：5h38m带背；会计：5h02m速成 + 第4章。")

# ===== sources =====
section_heading(doc, "来源与说明", "教材信息 + 课程链接", "2026-12-17")
p = doc.add_paragraph()
p.paragraph_format.space_before = Pt(0)
p.paragraph_format.space_after = Pt(2)
r = p.add_run("教材信息（出版社/官方页面）：")
font(r, size=9.2, bold=True, color=GREEN)
textbook_sources = [
    ("高教社：工科数学分析（上册），潮小李、李慧玲、周吴杰，ISBN 978-7-04-059748-6", "https://xuanshu.hep.com.cn/front/book/findBookDetails?bookId=63a73159938b7cc2960ef629"),
    ("科学出版社：线性代数（第三版），陈建龙等，ISBN 978-7-03-077238-1", "https://shop.sciencepress.cn/goods.php?id=223804"),
    ("高教社：管理学（第二版），《管理学》编写组，ISBN 978-7-04-063588-1", "https://xuanshu.hep.com.cn/front/book/findBookDetails?bookId=6745feb5e4efbc722ba48898"),
    ("人大社：会计学基础（第9版），陈爱玲、崔智敏，ISBN 978-7-300-35388-3", "http://crup.com.cn/Book/TextDetail?Doi=0bcc9681-8cf1-4bb0-8fa3-91f0b5253443"),
]
for i, (label, url) in enumerate(textbook_sources, 1):
    p = doc.add_paragraph()
    p.paragraph_format.left_indent = Cm(0.3)
    p.paragraph_format.first_line_indent = Cm(-0.3)
    p.paragraph_format.space_before = Pt(1)
    p.paragraph_format.space_after = Pt(1)
    p.paragraph_format.line_spacing = 1.15
    r = p.add_run(f"[{i}]  ")
    font(r, size=8.0, color=GRAY)
    hyperlink(p, url, label, size=8.0)

p = doc.add_paragraph()
p.paragraph_format.space_before = Pt(4)
p.paragraph_format.space_after = Pt(0)
r = p.add_run("B站课程链接已放在每门课的表格里；时长为页面分P实际合计，播放量/分集会变动，失效时按“UP主 + 标题”搜索。全部为普通投稿，非付费课堂。除“东南大学”官方账号的51讲外，其余为个人UP内容，不代表学校官方推荐；最终以任课教师划的重点和教材为准。")
font(r, size=7.6, color=GRAY)

p = doc.add_paragraph()
p.paragraph_format.space_before = Pt(8)
p.paragraph_format.space_after = Pt(0)
p.alignment = WD_ALIGN_PARAGRAPH.RIGHT
r = p.add_run("祝期末顺利。")
font(r, size=9.5, bold=True, color=GREEN)

doc.core_properties.title = "东南大学2026级会计学+人工智能四门课免费网课推荐（速通版）"
doc.core_properties.subject = "工科数学分析、线性代数、管理学、会计学基础的免费网课与教材核对"
doc.core_properties.author = "期末备考整理"
doc.core_properties.comments = "时长为2026-12-17 B站页面分P实际合计；教材信息按用户提供版本核对。"

doc.save(OUT)
print("saved", os.path.abspath(OUT))
