# -*- coding: utf-8 -*-
import sys
from pathlib import Path

from docx import Document
from docx.enum.section import WD_SECTION
from docx.enum.table import WD_ALIGN_VERTICAL, WD_TABLE_ALIGNMENT
from docx.enum.text import WD_ALIGN_PARAGRAPH, WD_BREAK
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.shared import Cm, Pt, RGBColor

sys.stdout.reconfigure(encoding="utf-8", errors="replace")

WORKSPACE = Path(r"C:\Users\SEZ\Documents\deepseek-harness\default-workspace")
ASSETS = WORKSPACE / "report_assets"
OUT = WORKSPACE / "一块钱的两万种人生_v94_程序测试报告.docx"

# --- palette ---
INK = "2B241D"
ORANGE = "9A5B22"
AMBER = "B57932"
DARK = "1A1511"
MUTED = "70665B"
LIGHT = "F7F2E9"
HEADER = "2C241C"
WHITE = "FFFFFF"
GREEN = "E6F4EA"
GREEN_TXT = "1E6B35"
AMBER_BG = "FFF1D6"
AMBER_TXT = "8A5A00"
RED_BG = "FDE8E8"
RED_TXT = "A82828"
GRAY_BG = "EEEEEE"
GRAY_TXT = "555555"
GRID = "D9D0C3"


def set_run_font(run, name="等线", size=10.5, bold=None, color=None, italic=None):
    run.font.name = name
    run.font.size = Pt(size)
    if bold is not None:
        run.font.bold = bold
    if italic is not None:
        run.font.italic = italic
    if color:
        run.font.color.rgb = RGBColor.from_string(color)
    rpr = run._element.get_or_add_rPr()
    rfonts = rpr.find(qn("w:rFonts"))
    if rfonts is None:
        rfonts = OxmlElement("w:rFonts")
        rpr.append(rfonts)
    rfonts.set(qn("w:ascii"), name)
    rfonts.set(qn("w:hAnsi"), name)
    rfonts.set(qn("w:eastAsia"), name)


def style_font(style, name="等线", size=10.5, bold=None, color=None, italic=None):
    style.font.name = name
    style.font.size = Pt(size)
    if bold is not None:
        style.font.bold = bold
    if italic is not None:
        style.font.italic = italic
    if color:
        style.font.color.rgb = RGBColor.from_string(color)
    rpr = style.element.get_or_add_rPr()
    rfonts = rpr.find(qn("w:rFonts"))
    if rfonts is None:
        rfonts = OxmlElement("w:rFonts")
        rpr.append(rfonts)
    for attr in ("w:ascii", "w:hAnsi", "w:eastAsia"):
        rfonts.set(qn(attr), name)


def shade(cell, color):
    tc_pr = cell._tc.get_or_add_tcPr()
    old = tc_pr.find(qn("w:shd"))
    if old is not None:
        tc_pr.remove(old)
    shd = OxmlElement("w:shd")
    shd.set(qn("w:val"), "clear")
    shd.set(qn("w:color"), "auto")
    shd.set(qn("w:fill"), color)
    tc_pr.append(shd)


def cell_margins(cell, top=70, bottom=70, left=95, right=95):
    tc_pr = cell._tc.get_or_add_tcPr()
    mar = tc_pr.find(qn("w:tcMar"))
    if mar is None:
        mar = OxmlElement("w:tcMar")
        tc_pr.append(mar)
    for k, v in (("top", top), ("bottom", bottom), ("left", left), ("right", right)):
        el = mar.find(qn("w:" + k))
        if el is None:
            el = OxmlElement("w:" + k)
            mar.append(el)
        el.set(qn("w:w"), str(v))
        el.set(qn("w:type"), "dxa")


def set_cell_width(cell, width_cm):
    cell.width = Cm(width_cm)
    tc_pr = cell._tc.get_or_add_tcPr()
    tc_w = tc_pr.find(qn("w:tcW"))
    if tc_w is None:
        tc_w = OxmlElement("w:tcW")
        tc_pr.append(tc_w)
    tc_w.set(qn("w:w"), str(int(width_cm * 567)))
    tc_w.set(qn("w:type"), "dxa")


def no_split(row):
    tr_pr = row._tr.get_or_add_trPr()
    if tr_pr.find(qn("w:cantSplit")) is None:
        tr_pr.append(OxmlElement("w:cantSplit"))


def repeat_header(row):
    tr_pr = row._tr.get_or_add_trPr()
    if tr_pr.find(qn("w:tblHeader")) is None:
        tr_pr.append(OxmlElement("w:tblHeader"))


def set_table_borders(table, color=GRID, sz=4):
    tbl_pr = table._tbl.tblPr
    borders = OxmlElement("w:tblBorders")
    for edge in ("top", "left", "bottom", "right", "insideH", "insideV"):
        el = OxmlElement("w:" + edge)
        el.set(qn("w:val"), "single")
        el.set(qn("w:sz"), str(sz))
        el.set(qn("w:space"), "0")
        el.set(qn("w:color"), color)
        borders.append(el)
    old = tbl_pr.find(qn("w:tblBorders"))
    if old is not None:
        tbl_pr.remove(old)
    tbl_pr.append(borders)


def cell_text(cell, text, size=8.4, bold=False, color=INK, align=WD_ALIGN_PARAGRAPH.LEFT):
    cell.text = ""
    p = cell.paragraphs[0]
    p.alignment = align
    p.paragraph_format.space_before = Pt(1)
    p.paragraph_format.space_after = Pt(1)
    p.paragraph_format.line_spacing = 1.05
    run = p.add_run(str(text))
    set_run_font(run, "等线", size, bold=bold, color=color)
    cell.vertical_alignment = WD_ALIGN_VERTICAL.CENTER
    cell_margins(cell)


def status_style(text):
    if text == "通过":
        return GREEN, GREEN_TXT
    if text == "部分通过":
        return AMBER_BG, AMBER_TXT
    if text == "未通过":
        return RED_BG, RED_TXT
    if text == "未覆盖":
        return GRAY_BG, GRAY_TXT
    return None, INK


def add_table(headers, rows, widths, font_size=8.3, status_col=None, caption=None):
    table = doc.add_table(rows=1, cols=len(headers))
    table.style = "Table Grid"
    table.alignment = WD_TABLE_ALIGNMENT.CENTER
    table.autofit = False
    set_table_borders(table)
    hdr = table.rows[0]
    repeat_header(hdr)
    no_split(hdr)
    for i, text in enumerate(headers):
        c = hdr.cells[i]
        shade(c, HEADER)
        cell_text(c, text, size=font_size + 0.2, bold=True, color=WHITE,
                  align=WD_ALIGN_PARAGRAPH.CENTER if i == 0 or (status_col is not None and i == status_col) else WD_ALIGN_PARAGRAPH.LEFT)
        set_cell_width(c, widths[i])
    for ri, row in enumerate(rows):
        tr = table.add_row()
        no_split(tr)
        for ci, text in enumerate(row):
            c = tr.cells[ci]
            fill = "FBF8F2" if ri % 2 == 0 else WHITE
            color = INK
            bold = False
            align = WD_ALIGN_PARAGRAPH.LEFT
            if status_col is not None and ci == status_col:
                fill, color = status_style(str(text))
                if fill is None:
                    fill, color = ("FBF8F2" if ri % 2 == 0 else WHITE), INK
                bold = True
                align = WD_ALIGN_PARAGRAPH.CENTER
            if ci == 0:
                align = WD_ALIGN_PARAGRAPH.CENTER
            shade(c, fill)
            cell_text(c, text, size=font_size, bold=bold, color=color, align=align)
            set_cell_width(c, widths[ci])
        # style status column by value
    if caption:
        p = doc.add_paragraph(style="Caption")
        p.add_run(caption)
    return table


def para(text="", style=None, size=None, bold=None, color=None, align=None, before=None, after=None, keep=False):
    p = doc.add_paragraph(style=style) if style else doc.add_paragraph()
    if text:
        run = p.add_run(text)
        set_run_font(run, "等线", size or 10.5, bold=bold, color=color)
    if align is not None:
        p.alignment = align
    if before is not None:
        p.paragraph_format.space_before = Pt(before)
    if after is not None:
        p.paragraph_format.space_after = Pt(after)
    if keep:
        p.paragraph_format.keep_with_next = True
    return p


def bullet(text, level=0):
    p = doc.add_paragraph(style="List Bullet" if level == 0 else "List Bullet 2")
    run = p.add_run(text)
    set_run_font(run, "等线", 10.2)
    p.paragraph_format.space_after = Pt(2)
    return p


def numbered(text):
    p = doc.add_paragraph(style="List Number")
    run = p.add_run(text)
    set_run_font(run, "等线", 10.2)
    p.paragraph_format.space_after = Pt(2)
    return p


def callout(title, text, fill=LIGHT, title_color=ORANGE):
    t = doc.add_table(rows=1, cols=1)
    t.alignment = WD_TABLE_ALIGNMENT.CENTER
    t.autofit = False
    set_table_borders(t, color="E7DAC5", sz=6)
    c = t.rows[0].cells[0]
    shade(c, fill)
    cell_margins(c, 140, 140, 170, 170)
    c.text = ""
    p = c.paragraphs[0]
    p.paragraph_format.space_after = Pt(2)
    r = p.add_run(title)
    set_run_font(r, "微软雅黑", 10.5, bold=True, color=title_color)
    p2 = c.add_paragraph()
    p2.paragraph_format.space_after = Pt(0)
    r2 = p2.add_run(text)
    set_run_font(r2, "等线", 9.8, color=INK)
    doc.add_paragraph().paragraph_format.space_after = Pt(2)
    return t


def add_page_field(paragraph, code):
    run = paragraph.add_run()
    fld_begin = OxmlElement("w:fldChar")
    fld_begin.set(qn("w:fldCharType"), "begin")
    instr = OxmlElement("w:instrText")
    instr.set(qn("xml:space"), "preserve")
    instr.text = code
    fld_sep = OxmlElement("w:fldChar")
    fld_sep.set(qn("w:fldCharType"), "separate")
    fld_end = OxmlElement("w:fldChar")
    fld_end.set(qn("w:fldCharType"), "end")
    run._r.append(fld_begin)
    run._r.append(instr)
    run._r.append(fld_sep)
    run._r.append(fld_end)
    return run


def add_picture(path, width_cm, caption):
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p.paragraph_format.space_before = Pt(6)
    p.paragraph_format.space_after = Pt(3)
    run = p.add_run()
    run.add_picture(str(path), width=Cm(width_cm))
    cap = doc.add_paragraph(style="Caption")
    r = cap.add_run(caption)
    set_run_font(r, "等线", 8.8, italic=True, color=MUTED)
    return cap


doc = Document()

# base styles
normal = doc.styles["Normal"]
style_font(normal, "等线", 10.5, color=INK)
normal.paragraph_format.space_after = Pt(5)
normal.paragraph_format.line_spacing = 1.38

for name, size, color, before, after in (
    ("Heading 1", 18, ORANGE, 20, 9),
    ("Heading 2", 13.5, INK, 14, 5),
    ("Heading 3", 11.5, "6B4A2F", 10, 3),
):
    st = doc.styles[name]
    style_font(st, "微软雅黑", size, bold=True, color=color)
    st.paragraph_format.space_before = Pt(before)
    st.paragraph_format.space_after = Pt(after)
    st.paragraph_format.keep_with_next = True
    st.paragraph_format.line_spacing = 1.2

cap_style = doc.styles["Caption"]
style_font(cap_style, "等线", 8.8, italic=True, color=MUTED)
cap_style.paragraph_format.alignment = WD_ALIGN_PARAGRAPH.CENTER

section = doc.sections[0]
section.page_width = Cm(21)
section.page_height = Cm(29.7)
section.top_margin = Cm(2.0)
section.bottom_margin = Cm(1.9)
section.left_margin = Cm(2.1)
section.right_margin = Cm(2.1)
section.header_distance = Cm(0.9)
section.footer_distance = Cm(0.9)
section.different_first_page_header_footer = True

# header / footer
hp = section.header.paragraphs[0]
hp.alignment = WD_ALIGN_PARAGRAPH.RIGHT
hr = hp.add_run("一块钱的两万种人生  ·  v94 程序测试报告")
set_run_font(hr, "等线", 8.2, color=MUTED)
fp = section.footer.paragraphs[0]
fp.alignment = WD_ALIGN_PARAGRAPH.CENTER
fr = fp.add_run("第 ")
set_run_font(fr, "等线", 8.2, color=MUTED)
add_page_field(fp, "PAGE")
fr2 = fp.add_run(" 页  ·  共 ")
set_run_font(fr2, "等线", 8.2, color=MUTED)
add_page_field(fp, "NUMPAGES")
fr3 = fp.add_run(" 页")
set_run_font(fr3, "等线", 8.2, color=MUTED)

# ---------------- COVER ----------------
p = doc.add_paragraph()
p.paragraph_format.space_before = Pt(20)
p.paragraph_format.space_after = Pt(4)
r = p.add_run("AI 创客大赛 · 数字内容与创意表达类  /  独立测试报告")
set_run_font(r, "等线", 9.5, color=MUTED)

p = doc.add_paragraph()
p.paragraph_format.space_before = Pt(10)
p.paragraph_format.space_after = Pt(2)
r = p.add_run("一块钱")
set_run_font(r, "微软雅黑", 30, bold=True, color=INK)

p = doc.add_paragraph()
p.paragraph_format.space_before = Pt(0)
p.paragraph_format.space_after = Pt(7)
r = p.add_run("的两万种人生")
set_run_font(r, "微软雅黑", 30, bold=True, color=AMBER)

p = doc.add_paragraph()
p.paragraph_format.space_before = Pt(4)
p.paragraph_format.space_after = Pt(4)
r = p.add_run("v94 程序测试报告")
set_run_font(r, "微软雅黑", 16, bold=True, color=INK)

p = doc.add_paragraph()
p.paragraph_format.space_after = Pt(12)
r = p.add_run("M1–M4：钱系统补洞 · 朋友线 · 玩法深度 · 内容与素材")
set_run_font(r, "等线", 10.8, color=MUTED)

p = doc.add_paragraph()
p.paragraph_format.space_before = Pt(0)
p.paragraph_format.space_after = Pt(14)
pPr = p._p.get_or_add_pPr()
pBdr = OxmlElement("w:pBdr")
bottom = OxmlElement("w:bottom")
bottom.set(qn("w:val"), "single")
bottom.set(qn("w:sz"), "18")
bottom.set(qn("w:space"), "1")
bottom.set(qn("w:color"), AMBER)
pBdr.append(bottom)
pPr.append(pBdr)

# dark quote panel
q = doc.add_table(rows=1, cols=1)
q.alignment = WD_TABLE_ALIGNMENT.CENTER
q.autofit = False
set_table_borders(q, color=DARK, sz=2)
qc = q.rows[0].cells[0]
shade(qc, DARK)
cell_margins(qc, 125, 125, 190, 190)
qc.text = ""
qp = qc.paragraphs[0]
qp.paragraph_format.space_after = Pt(8)
qr = qp.add_run("「同一笔钱，五种活法。\n你只走了其中一种。」")
set_run_font(qr, "微软雅黑", 13.5, bold=True, color="F4E7D2")
qp2 = qc.add_paragraph()
qp2.paragraph_format.space_after = Pt(0)
qr2 = qp2.add_run("一块钱的两万种人生  ·  封面文案")
set_run_font(qr2, "等线", 8.5, color="BFAE96")
doc.add_paragraph().paragraph_format.space_after = Pt(4)

# metadata table
meta_rows = [
    ("测试对象", "https://one-yuan-lives.poteto.best  ·  app.js?v=94，data/*.js?v=87"),
    ("依据文档", "《M1-M4改动说明与测试指引_v94.docx》"),
    ("测试日期", "2026-12-16（Asia/Shanghai）"),
    ("测试方式", "无头 Edge + CDP；本地镜像仅注入 __probe 测试探针；真实 UI 交互与自动 84 月跑测"),
    ("覆盖范围", "M1 钱系统 / M2 朋友线 / M3 玩法深度 / M4 内容与素材；三挑战、分享、成就"),
    ("报告结论", "核心机制多数落地；但仍有 5 类高影响问题，建议修复后再做最终验收"),
]
mt = doc.add_table(rows=0, cols=2)
mt.alignment = WD_TABLE_ALIGNMENT.CENTER
mt.autofit = False
set_table_borders(mt, color="E7DAC5", sz=4)
for idx, (k, v) in enumerate(meta_rows):
    tr = mt.add_row()
    no_split(tr)
    c0, c1 = tr.cells
    shade(c0, "F1E8DA")
    shade(c1, WHITE)
    cell_text(c0, k, size=8.6, bold=True, color="6B4A2F")
    cell_text(c1, v, size=9.0, color=INK)
    cell_margins(c0, 45, 45, 95, 95)
    cell_margins(c1, 45, 45, 95, 95)
    set_cell_width(c0, 3.4)
    set_cell_width(c1, 13.0)

p = doc.add_paragraph()
p.paragraph_format.space_before = Pt(10)
p.paragraph_format.space_after = Pt(0)
r = p.add_run("本报告未修改线上或线下游戏逻辑；所有结论来自 v94 的公开页面、调试接口与本地镜像测试。")
set_run_font(r, "等线", 8.6, italic=True, color=MUTED)

doc.add_page_break()

# ---------------- SUMMARY ----------------
doc.add_heading("摘要", level=1)

para(
    "v94 的 M1–M4 主干功能已经明显成形：毕业后去向、持续承诺、借钱与分期、1200 档、朋友线、"
    "分配器、挑战模式、分享、超支危机、限时窗口、事件上下文、恋爱/朋友结局、88 个成就和照片选图，"
    "都不是空壳。线上无参数页面没有挂载 __oyl / __sim；本轮在测试范围内未发现未捕获的 JavaScript 异常。",
)
para(
    "但本次测试发现：分享回放会多跑一个月，导致现金/恋爱花销/结局数字与原始局不一致；毕业后去向、"
    "相机、实习提前批等一次性事件会被高优先级事件吞掉；借钱来源选择没有进入回放决策；默认 1200/1800 "
    "档案下现金为负而月账单仍显示正结余。它们直接冲击两个核心体验：账本是否可信，以及玩家的选择是否被尊重。",
)

callout(
    "总体判断",
    "功能丰富度已到位，财务叙事的可信度是当前最大风险。先把“分享、事件保证、借钱来源、现金/账单口径”"
    "修到可复现，再讨论评分和成就的精细调优。",
)

para("测试快照", style="Heading 2")
snap_rows = [
    ("测试清单", "30 项：通过 16 / 部分通过 13 / 未通过 1（另有跨项问题）"),
    ("84 月自动局", "4 种：1800 普通、1200 生存挑战、1500 逆袭挑战、2500 平衡挑战"),
    ("成就 / 结局", "成就 88；当前图鉴 17 个结局（指南文件地图写 16，需同步）"),
    ("关键实测", "分享回放 2500：现金 10,050 → 7,435、恋爱花销 12,389 → 12,689；1200 首月现金 −420 / 账单 +30"),
    ("运行时", "线上无参数页与本地测试路径均未见未捕获 JS 异常；坏分享链接返回封面"),
    ("测试限制", "未做三个人工 84 月全流程、真机/无障碍专项、价格双人复核与低分挑战样本"),
]
add_table(["维度", "结果"], snap_rows, [3.6, 13.0], font_size=9.0, caption="表 0　测试快照")

doc.add_page_break()
para("五个先修项", style="Heading 2")
pri_rows = [
    ("P0", "分享回放多一个月", "loadShared 在 slider=83 时 runNearTo(84)，原始局/分享局结尾现金与恋爱花销不一致", "先修，见 §5.1"),
    ("P0", "一次性事件可被吞", "1500 局 m46 危机抢占毕业去向，afterGrad 永远为空；2500 局相机事件未出现", "先修，见 §5.2"),
    ("P0", "借钱来源不生效", "弹窗点“网贷”，实际债务落在“家里”；来源选择没有进入回放决策", "先修，见 §5.3"),
    ("P1", "现金为负、账单仍正结余", "默认 1200/1800 档案自动每天省下 450 元，现金 −420/−20，但月账单 +30/+430", "先修/明示，见 §5.4"),
    ("P1", "还款/共同储蓄口径", "自动还款只还 max(200, 15%)，指南写“余钱按顺序还”；joint 分手时全额拆回两个口袋", "先确认设计，见 §5.5"),
]
add_table(["优先级", "问题", "实测证据", "建议"], pri_rows, [1.2, 4.0, 8.5, 3.0], font_size=8.5, caption="表 1　本轮高影响问题")

para("报告结构", style="Heading 2")
bullet("§1 测试范围与方法：版本、环境、测试入口、限制。")
bullet("§2–§4 M1/M2/M3/M4 清单结果：按 A/B/C 组逐项给出通过/部分/未通过。")
bullet("§5 关键问题与证据：分享、事件保证、借钱来源、现金/账单、还款与共同储蓄。")
bullet("§6 分维度评价：功能、财务真实性、交互、内容、元游戏与可测试性、发布就绪度。")
bullet("§7–§10 改进建议、指南第 8 章复核、附录数据与复现、局限性。")

doc.add_page_break()

# ---------------- METHOD ----------------
doc.add_heading("1　测试范围与方法", level=1)

env_rows = [
    ("线上版本", "app.js?v=94；data/prices.js?v=87、data/romance.js?v=87、data/achievements.js?v=87"),
    ("浏览器", "Microsoft Edge（headless=new）+ Chrome DevTools Protocol；主视口 1000×900，另做 390×844 窄屏"),
    ("本地镜像", "本地 8124 端口代理线上资源；仅在 app.js IIFE 收尾处注入只读/测试探针 __probe，不改游戏逻辑"),
    ("线上隔离检查", "无参数页 __oyl / __sim 均为 undefined；?debug=1 时才挂载（与指南 6.2 一致）"),
    ("控制台检查", "线上无参数加载、分享回放、坏分享链接；未捕获 Runtime exception 为 0"),
    ("测试方式", "真实 UI 点击（建档、分配器、借钱弹窗、分享、重开）＋ __oyl.auto/decide ＋ 直接状态/函数级测试"),
]
add_table(["项目", "设置"], env_rows, [3.1, 13.5], font_size=9.0, caption="表 2　测试环境")

para(
    "测试入口使用 ?debug=1 打开 __oyl（auto、decide、state、ach、share 等）与 __sim；"
    "为核对事件优先级、借钱来源、回放和账单，另在本地镜像中注入 __probe 读取内部状态与函数。"
    "游戏本身未改动，线上版本也未写入任何测试数据。",
)

para("覆盖与限制", style="Heading 2")
bullet("覆盖：A/B/C 清单 30 项；4 条 84 月自动局；4 种对象性别；三挑战；分享前后对照；坏分享；借钱弹窗；分配器；成就图鉴。")
bullet("限制：未做三个人工 84 月全流程；未做真实手机/触摸/读屏；未完成价格表双人复核；未完成“低结局+高负债”挑战梯度样本。")
bullet("auto 限制：__oyl.auto 不处理 askBorrow 弹窗；1800 普通局留下 1 个、1200 生存局留下 2 个弹窗，C8 成就数与指南的 32 可能因此不同。")
bullet("行号说明：下文以函数名/关键代码行为主；代码级结论均可用仓库中的 v94 app.js 复核。")

para("结果判读", style="Heading 2")
status_defs = [
    ("通过", "在本次测试路径/数据下满足预期，未发现阻断问题。"),
    ("部分通过", "主功能可用，但存在条件性失败、口径不一致、规格/文档不符或未覆盖分支。"),
    ("未通过", "在明确测试路径下与预期直接矛盾。"),
]
add_table(["状态", "含义"], status_defs, [2.6, 14.0], font_size=9.0, caption="表 3　结果判读")

doc.add_page_break()

# ---------------- M1 ----------------
doc.add_heading("2　M1 钱系统测试（A1–A8）", level=1)
para(
    "M1 的数值方案大体实现：afterGrad 6200/2000/1500 等收入、持续性承诺、分期、借钱弹窗、1200 封顶、"
    "月账单七行都在。主要问题集中在“事件保证”和“账务口径”：默认档案下自动储蓄会让现金变负，"
    "账单却不含这笔转移；借钱来源和毕业后去向会被回放/优先级吞掉。",
)

a_rows = [
    ("A1", "毕业后收入/固定支出", "部分通过",
     "工作 6200、读研 2000、备考 1500 与 base 4100/1640/1120 正确；但 1500 逆袭局 m46 被危机抢占，afterGrad 为空、末期收入仍 1500。事件实际在 m46（第 5 年 7 月），收入切换在 m48；指南写“大四 4 月/下月”。",
     "事件加优先级或顺延窗口；更新指南时间点。"),
    ("A2", "持续承诺进账本", "部分通过",
     "正常 84 月局 recurring=800（车票 300+共同存 500）、joint=8500；月账单有“持续承诺”。分手后 stop 生效、recurring 清空；但 joint=8500 时 cash+4250、money+4250，合计拿回 8500，不是“平分”4250。",
     "明确 joint 是个人还是共同账户；共同账户只退一半。"),
    ("A3", "借钱弹窗/来源", "部分通过",
     "弹窗列出家里 3600/朋友 1000（信任 2）/网贷 1000；但点击“网贷”后 debt.family=50、debt.online=0——来源选择未持久化。",
     "把 borrow 存进 decision 并回放；或直接应用选中来源。"),
    ("A4", "自动还款/逾期", "部分通过",
     "settleDebt 会先计 2% 月息再还，但只还 min(可用现金, max(200, 总负债15%))；现金 1000、网贷 1000 时变成现金 800/负债 820，而非指南的“留 200、余钱还”。逾期路径因 A3 来源 bug 未能在正常 UI 中直接触发。",
     "确认 15% 是否为最低还款；与指南/界面统一。"),
    ("A5", "手机分期", "通过",
     "2500 局 auto(24)：big-phone 在 m13，installments=[手机 420×left2]；m14 起逐月 420，月事件记“还剩 11/10… 期”；auto84 后清空。机制通过，left 数与指南的 1 差异是事件月份不同。",
     "无阻断问题。"),
    ("A6", "电脑/相机", "部分通过",
     "2500 局 auto84：big-phone m13、big-pc m30；big-camera 全程未出现。相机 4 个月窗口（大三 4/5/10/11）可被其他高优先事件完全占满。",
     "给相机/一次性大额事件加兜底或最后窗口优先级。"),
    ("A7", "1200 月光", "部分通过",
     "1200 首月：收入 1200、固定 1170、账单结余 +30；但现金 −420、钱袋 450。1800 首月同样现金 −20、账单 +430。自动“每天省下”450 元绕过现金约束；截图见 §5.4。",
     "现金不足时限制自动储蓄，或把储蓄/负现金明示为规则。"),
    ("A8", "本月账单", "部分通过",
     "七项（收入/固定/承诺/分期/事件/结余/负债）都有；但“本月结余”不含自动储蓄 450，导致账单 +30、实际现金 −420；A8 的“与操作联动”在储蓄维度不成立。",
     "账单加“每天省下”行，或把结余定义为可支配现金。"),
]
add_table(["编号", "测试点", "结果", "本次实测 / 证据", "建议"], a_rows,
          [1.0, 3.0, 1.3, 8.7, 2.8], font_size=8.0, status_col=2, caption="表 4　M1 清单结果")

para("M1 主要观察", style="Heading 2")
bullet("A1 的数值方案与 1200 封顶本身是对的；问题是事件调度与时间文案。")
bullet("借钱来源选择丢失是 A3 最直接的失败点；它还阻塞了 A4 的“网贷逾期”验收路径。")
bullet("1200/1800 的负现金来自自动习惯投入，不是普通事件支出；账单又只显示不含储蓄的结余，用户会看到两个互相矛盾的数字。")
bullet("相机、毕业后去向、实习提前批等一次性事件都处在高优先事件之后，缺少“没出现就顺延”的兜底。")

doc.add_page_break()

# ---------------- M2/M3 ----------------
doc.add_heading("3　M2–M3 朋友线与玩法测试（B1–B13）", level=1)
para(
    "朋友线的数值与叙事基本可用：小郑选课、小张内推、还人情、关系衰减、朋友额度、结局朋友副线均能在正常 84 月局中走通；"
    "分配器、挑战入口/规则、评分卡、重开与窗口事件的主路径也存在。风险在“事件优先级”和“分享/成就回放”。",
)

b_rows = [
    ("B1", "小郑选课", "通过", "正常 84 月局 friendLog：小郑：听了小郑的选课建议；仅一次，亲近/信任 +1。", "—"),
    ("B2", "小张内推", "通过", "friendLog：小张：收下内推码、请咖啡；favor 入列表，owed=true。", "—"),
    ("B3", "还人情", "通过", "friend-favor 在两月后出现；帮助/请饭/拖着三选一；owed 清为 false，friendLog 记录。", "—"),
    ("B4", "关系衰减", "通过", "代码在 gap=2 亲近 −1、gap=4 信任 −1（各一次，最低 1/0）；正常局最终状态与衰减逻辑一致。", "—"),
    ("B5", "朋友额度", "通过", "maxFriendTrust=2 时朋友额度 1000；提到 4 时为 2000（min(2000, trust×500)）；弹窗显示 1000/3600/1000。", "—"),
    ("B6", "朋友年表/结局", "通过", "结局 later 出现“朋友：小张（很久没联系了）、小郑（很久没联系了）”；与 friends 状态一致。", "—"),
    ("B7", "分配器", "通过", "2500 局：free=290，money=30 + skill=20；“已分 50/共 290”；确定后 cash 290→240、money 450→480、skill 0→20。清零/按钮逻辑正常。", "—"),
    ("B8", "挑战入口/规则", "通过", "1200 预算锁定、借款额度 0；1500 强制存 100（首月 money=550=450+100）；2500 可借额度减半；入口与描述正确。", "0 额度弹窗可再优化。"),
    ("B9", "挑战评分/重开", "通过", "ending 出现挑战得分卡；93/94/94；restart() 清空 challenge，重开不再带挑战（代码/按钮路径一致）。", "评分梯度见 C9。"),
    ("B10", "分享回放", "未通过", "2500 正常局分享前后：现金 10050→7435、恋爱花销 12389→12689、成就 27→24；lifeLater 从 1.2 万变 1.3 万。loadShared 在 slider=83 时 runNearTo(84)，多跑一个月。", "见 §5.1，最高优先级。"),
    ("B11", "超支危机", "部分通过", "1500 逆袭局出现危机 m46/m81；1200 生存局解锁 crisis-survive；4 个月冷却代码存在。但危机在 m46 会抢占毕业后去向（A1），且现金可为负。", "事件分级与财务口径一起修。"),
    ("B12", "限时窗口", "部分通过", "2500 auto32：event(32)=win-intern；1800 auto32：event(32)=crisis（m31 被 xw-3 占用），win-intern 未出现。交换 m12 可正常出现并记 missed。", "窗口/危机都需兜底，勿只让高优先事件胜出。"),
    ("B13", "上下文变形", "部分通过", "双十一三态与开学采购网贷态均按状态切换；但“期末周”事件的 when 仅为 3<study<7，内部却含 study>=7 文案，该分支不可达；期末 variant 还会被更高事件抢占。", "修正 final 条件/文本分布。"),
]
add_table(["编号", "测试点", "结果", "本次实测 / 证据", "建议"], b_rows,
          [1.0, 2.7, 1.3, 9.0, 2.8], font_size=7.9, status_col=2, caption="表 5　M2–M3 清单结果")

para("M2/M3 主要观察", style="Heading 2")
bullet("朋友线是这轮最稳定的部分：B1–B6 与 B7 均有真实 UI/状态证据，额度与衰减口径也与指南一致。")
bullet("B10 是唯一“未通过”清单项：分享链接本身能打开、坏链接能回封面，但语义回放不一致，属于必须修的发布阻断。")
bullet("挑战评分全部偏高（93/94/94），且评分中的“成就”分使用本地 progress.achievements，跨局/跨设备不可比；指南 C9 的低分梯度未在本轮复现。")
bullet("auto 遗留 askBorrow 弹窗：1200 生存局留下两个“可借 0 元”的弹窗，自动跑测会漏事件，C8 的 29 与指南 32 的差异至少部分来自这里。")

doc.add_page_break()

# ---------------- M4 ----------------
doc.add_heading("4　M4 内容、素材与成就测试（C1–C9）", level=1)
para(
    "M4 的内容改进多数可验证：小青/小紫第 3 段故事已换题，未来/毕业选择优先于好感，四种对象性别可选且称谓正确，"
    "恋爱花销与 30 年复利文案能在结局出现，照片状态选图全部符合预期，成就总数 88。"
    "剩余问题主要是 C5 的日志/标题细节、C8 的不可达成就与 C9 的评分口径。",
)

c_rows = [
    ("C1", "恋爱故事去重", "通过", "xq-3=一起出趟远门；xz-3=第一笔奖学金；与 10 个月 family 事件不重复。", "—"),
    ("C2", "选择优先结局", "通过", "future=home + love9 → 先异地（文案“各回各家”）；grad=longdist + love9 → 先异地；grad=end → 谈过；无选择 love5 → 先异地。", "—"),
    ("C3", "对象性别", "通过", "male/female/any/none 四种偏好；xq 在 any 下为 male；称谓男朋友/女朋友/对象；关系面板用 partnerTitle。", "分享回放问题见 B10。"),
    ("C4", "恋爱花销", "通过", "正常局 loveSpent=12389，结局“1.2 万；按 8% 复利 30 年 ≈ 12.5 万”；1200 局 9389→9.4 万；无花费代码返回空串。", "—"),
    ("C5", "文案扫尾", "部分通过", "家庭事件多以角色名开头；年表标题用“TA：”；但 love-family 统一记“见了 TA 的家人”，对小青 gap/小金接店等并不准确；小白的 family 标题“过年去谁家”也不以名字开头。", "按角色/事件写日志；标题补名字。"),
    ("C6", "照片/状态选图", "通过", "winter-home: station-c/station-b；final: library-c/library-b；intern: office-c/office-b；concert: concert-c/concert-b；graduation、dorm 安全回落；均符合指南。", "—"),
    ("C7", "成就总数/分类", "通过", "ACHIEVEMENTS=88；图鉴 17 个结局；分类含朋友/挑战；图鉴 UI 25/88 时显示 88 总数（截图见 §9）。", "指南文件地图写 16 个结局，需同步。"),
    ("C8", "新成就可触发", "部分通过", "1200 生存+分享：29 个，新成就 8 个（含 ch-first/ch-survive/ch-80/inst-clear/share-one 等），达到“至少 8 个新成就”；但指南写 32 未复现。friend-favor 要求 3 次还清，而全代码只有 1 个 favor 来源，实际不可达。", "修 friend-favor；用无弹窗驱动复测 32。"),
    ("C9", "评分梯度", "部分通过", "1200/1500/2500 自动局得分 93/94/94，均为高结局、负债 0；未见低分梯度。评分固定用 progress.achievements 数量，跨局/跨设备不一致；指南 C9 的“低档明显掉分”未验证。", "按本局/标准化计分；补低分样本。"),
]
add_table(["编号", "测试点", "结果", "本次实测 / 证据", "建议"], c_rows,
          [1.0, 2.8, 1.3, 9.0, 2.8], font_size=7.9, status_col=2, caption="表 6　M4 清单结果")

para("M4 主要观察", style="Heading 2")
bullet("C1–C4 与 C6 是本轮质量最稳定的内容项；对象性别选择的四种结果都能在运行时得到正确代词/称谓。")
bullet("C5 的叙事已经明显改善，但 family 日志仍沿用一套通用文案，导致“家庭事件 ≠ 见家长”的语义偏差。")
bullet("88 个成就的“数量与分类”达标；C8 的问题不是数量，而是自动局弹窗、friend-favor 不可达与 32/29 的可复现性。")
bullet("挑战评分中“成就”分使用本地历史，C9 的横向比较需要先解决这个变量。")

doc.add_page_break()

# ---------------- KEY FINDINGS ----------------
doc.add_heading("5　关键问题与证据", level=1)
para("以下按影响排序。每一节都给出现象、证据、影响与建议；截图均来自 v94 测试环境。")

doc.add_heading("5.1　分享回放多跑一个月（P0）", level=2)
para(
    "loadShared() 在读取 ?share= 后，把 state.slider 设为 NEAR_MONTHS - 1 = 83，随后调用 "
    "runNearTo(NEAR_MONTHS) 即 runNearTo(84)。runNearTo 的循环是 m = 0..monthIndex（含端点），"
    "所以分享局实际跑了 85 个月，而原始局的 84 个月止于 m=83。分享链接还会把 auto 未真正应用的最后一月 plan 带入回放，"
    "进一步放大差异。",
)
share_rows = [
    ("分享前", "ending", "10,050", "12,389", "27", "work", "1.2 万 / 12.5 万"),
    ("分享后（清空本地进度后打开）", "ending", "7,435", "12,689", "24", "work", "1.3 万 / 12.8 万"),
]
add_table(["阶段", "屏幕", "现金", "恋爱花销", "成就数", "afterGrad", "结局恋爱花销文案"], share_rows,
          [4.4, 1.4, 1.7, 1.9, 1.5, 1.9, 3.2], font_size=8.6, caption="表 7　2500 正常局分享前后对照（link 7663→7685 字符）")
para(
    "1800 局同样复现（现金 10340→7715、恋爱花销 12389→12689、成就 26→25）；坏分享 ?share=bad 能回封面，"
    "说明“解析出错”不是问题，问题在回放长度和多出的月度结算。",
)
callout("建议", "将 loadShared 的 runNearTo(NEAR_MONTHS) 改为 runNearTo(NEAR_MONTHS - 1)，并让原始局与分享局共用同一个 84 月终点；同时补回放断言："
               "现金、loveSpent、afterGrad、结局文本、成就/挑战分在分享前后必须一致。")

doc.add_heading("5.2　一次性事件会被高优先级事件吞掉（P0）", level=2)
para(
    "afterGradEventFor 仅在 yearIndex+1=4 且 parts.month=7 触发一次；buildEvent 的顺序是：高优先级事件 → 窗口 → 大额消费 → 朋友 → afterGrad → 恋爱/焦点/其他。"
    "由于 afterGrad 排在高优先级之后，只要 m46 被危机等事件占用，毕业后去向就永远不会出现，也没有重试。相机事件同理：4 个窗口月可被全部占满。",
)
event_rows = [
    ("1500 逆袭 auto84", "m46", "crisis", "afterGrad=null；末期收入 1500", "毕业后无工资方案"),
    ("1800 普通 auto84", "m46", "after-grad", "afterGrad=work；收入 6200", "正常"),
    ("2500 平衡 auto84", "m46", "after-grad", "afterGrad=work；收入 6200", "正常"),
    ("2500 普通 auto84", "相机窗口", "big-phone/big-pc 出现，big-camera 未出现", "相机事件缺失", "一次性内容缺失"),
    ("1800 普通 auto32", "m32", "crisis", "m31 xw-3、m32 crisis；win-intern 未出现", "窗口丢失"),
    ("2500 平衡 auto32", "m32", "win-intern", "窗口正常", "说明窗口可被状态影响"),
]
add_table(["运行", "关键月", "实际事件", "结果", "影响"], event_rows,
          [3.3, 1.3, 4.7, 5.2, 2.3], font_size=8.3, caption="表 8　一次性事件触发情况")

para(
    "时间口径还有两处与指南不一致：指南 A1 写“大四 4 月（约第 42 个月）”，实际 afterGrad 事件在 m46（界面第 5 年 7 月）；"
    "指南说选完后“下月收入 6,200”，实测 m44 仍为 1,800，直到 m48（第 5 年 9 月）才切换。"
    "这不是纯粹数值错误——7 月毕业、9 月入职有合理性——但验收步骤必须改；同时必须补上“没触达到怎么办”。",
)

doc.add_heading("5.3　借钱来源选择没有进入回放决策（P0）", level=2)
para(
    "askBorrow 弹窗的额度显示与 UI 正常，选择后也会回调 decideEvent；但 decideEvent 只把 eventChoice 写入 decisions[m]，"
    "回放时 runNearTo 调用 applyEventChoice 只带 companion/basePrice，不带 borrow。于是用户选“网贷”后，回放按默认顺序找家里→朋友→网贷，"
    "实际债务落到家里。",
)
borrow_rows = [
    ("点击前", "1200 普通；cash=-420、money=450；newterm2 full=500", "还差 50；家里 3600 / 朋友 1000 / 网贷 1000", "—"),
    ("点击“网贷”后", "事件已结算；money=0；cash 仍 -420", "实际 debt.family=50，debt.online=0", "来源选择被忽略"),
]
add_table(["阶段", "状态", "弹窗/结果", "说明"], borrow_rows,
          [3.2, 7.1, 5.2, 2.2], font_size=8.5, caption="表 9　借钱来源实测")
add_picture(ASSETS / "borrow_popup_crop.png", 12.2,
            "图 1　借钱来源弹窗：额度与文案正常；本次点“网贷”后，实际入账的是“家里 50 元”")
para(
    "影响：用户以为在选成本/关系不同的资金来源，实际路径被替换；A4 的“网贷逾期”也无法按 UI 正常路径验证。"
    "建议在 d 中保存 borrow，并让 runNearTo 的 applyEventChoice 使用它；或者回调时直接一次性应用并持久化。",
)

doc.add_heading("5.4　默认档案下现金为负，月账单仍显示正结余（P1）", level=2)
para(
    "advanceNearMonth 的“习惯投入”按 state.amount×30 直接执行 n.money += invest; n.cash -= invest，"
    "没有检查现金是否足够。1200/1800 档固定支出封顶后只剩 30/430 元，却仍扣 450 元；"
    "而 renderBill 的七项不包含这笔“每天省下”，所以出现“现金 -420、账单结余 +30”。",
)
neg_rows = [
    ("1200 普通/生存", "1,200", "1,170", "+30", "-420", "450", "有截图"),
    ("1800 普通", "1,800", "1,370", "+430", "-20", "450", "代码/状态"),
    ("1500 逆袭", "1,500", "—", "—", "-300", "550（含强制存100）", "状态"),
    ("2500 平衡/普通", "2,500", "1,680", "—", "370", "450", "状态"),
]
add_table(["档案", "收入", "固定", "账单结余", "现金（首月）", "钱袋", "备注"], neg_rows,
          [3.1, 1.5, 1.5, 1.7, 2.2, 3.5, 2.6], font_size=8.5, caption="表 10　首月账单与现金")
add_picture(ASSETS / "bill_1200_crop.png", 14.2,
            "图 2　1200 档首月：账单“本月结余 +30 元”，现金却为 -420 元；自动省下的 450 元未进入月账单")
para(
    "游戏里存在“钱包刺客（现金跌破 -1,000）”成就，说明负现金可能是被追踪的“超支”状态；若这是有意设计，"
    "应在 1200 档/挑战开场明确“储蓄承诺可能让现金为负”，并在账单列出这笔储蓄；若目标是“月光但现金不为负”，"
    "则需在现金不足时封顶/延后储蓄。目前两种解释都与指南 A7/A8 的验收口径冲突，用户也会看到互相矛盾的两个数字。",
)

doc.add_heading("5.5　还款、共同储蓄与 A1 的时间口径（P1）", level=2)
para(
    "自动还款与指南不一致：settleDebt 先计 2% 月息，再还 min(可用现金, max(200, 总负债 15%))，"
    "不是“留 200、余钱按网贷→朋友→家里还”。现金 1000、网贷 1000 时，结果现金 800、负债 820；"
    "按“余钱全还”的预期约为现金 200、负债 220。若 15% 是最低还款设计，请在界面与指南写明；否则应去掉上限。",
)
para(
    "共同储蓄的账务口径也不统一：测试 joint=8500，分手时 cash+4250、money+4250，合计拿回 8500；"
    "但 UI 文案是“和 TA 每月各存 500”，指南 A2 又写“平分”。如果 joint 只记玩家自己的 500，则文案不应说各存 500；"
    "如果 joint 是共同账户，玩家应只拿回一半。建议先定义清楚账户归属，再统一实现与文案。",
)

doc.add_heading("5.6　成就、评分与内容细节", level=2)
para(
    "C8：1200 生存 + 分享得到 29 个成就，其中新成就 8 个；指南写 32。差异可能来自 auto 留下的 borrow 弹窗和漏事件，"
    "但 friend-favor 的不可达是确定问题：条件要求 favors 中 owed=false 的条数≥3，而全代码只有一个 favor 来源（小张内推），单局不可能达成。"
    "建议降为≥1，或补两个新的人情来源。",
)
para(
    "C9：挑战评分使用 progress.achievements 的数量，跨局/跨设备不一致；1200/1500/2500 的自动局为 93/94/94，"
    "均高结局、零负债、存款满档，无法验证指南说的“低档结局/低存款/负债明显更低”。建议按本局成就或做本局内标准化，并补 low-strategy 对照。",
)
para(
    "B13：期末事件的第二个 variant 的 when 为 study>3 && study<7，但文案里仍写 study>=7 的“该背的都背了”；"
    "当 study>=7 时，事件池会走奖学金评审/其他 variant，该文案不可达。C5：love-family 的日志统一为“见了 TA 的家人”，"
    "对“小青 gap/小金接店/小蓝花呗”等并不成立；小白 family 标题“过年去谁家”也未按指南以角色名开头。",
)

doc.add_page_break()

# ---------------- DIMENSIONS ----------------
doc.add_heading("6　分维度评价", level=1)
para("同一组测试数据，从不同工程/产品维度看，结论并不相同。")

doc.add_heading("6.1　功能完整性", level=2)
para("M1–M4 的 25 个版本没有停在说明层面：毕业后收入、持续承诺、借钱、分期、朋友线、分配器、挑战、分享、危机、窗口、上下文、恋爱/朋友结局、照片与 88 成就均可找到对应实现。30 项清单 16 项通过、13 项部分、1 项未通过；主要缺口不是“没做”，而是“边界条件、事件调度和回放一致性”。")

doc.add_heading("6.2　财务真实性与一致性", level=2)
para("M1 让钱的真实感明显提升：毕业后工资/房租、持续承诺、分期、借款来源、月账单和 1200 档，都是正确的方向。但账本的可信度仍被三件事削弱：默认档案下储蓄导致现金为负而账单仍正；自动还款与指南口径不一致；共同储蓄的归属/平分规则不清。它们会让学生学到“记账可以不闭合”或“承诺可以口头化”，与钱观教育目标相反。")

doc.add_heading("6.3　交互与可访问性", level=2)
para("分配器、竞争/挑战入口、分享按钮、图鉴、弹窗的视觉层次与反馈总体清楚；B7 的分配、B8 的规则、B10 的错误链接回退都有明确结果。可改进处：askBorrow 是动态插入的模态，未见焦点迁移/焦点陷阱/aria-modal，也不响应 Escape；1200 生存中仍以“只能借”的三项 0 额度弹窗提示，建议直接说明挑战规则并给“取消/买不起”的单一出口；负现金需要更明显的解释，而不是只在代码/成就里出现。")

doc.add_heading("6.4　内容与叙事", level=2)
para("C1–C4、C6 的完成度较高：家庭/story 重复已消除，恋爱选择优先于好感，对象性别能正确影响称谓，照片能随身体/社交状态选图。C5 仍有语义残留：family 日志过泛、小白 family 标题不带名字；B13 的高学业期末文案是死分支。这些问题不阻断主流程，但对“内容有质感”的验收目标有影响。")

doc.add_heading("6.5　元游戏、成就与可测试性", level=2)
para("88 个成就与 12 个分类形成了完整的元游戏；朋友/挑战新分类、旧成就保留、分享后新增 share-one 等都可见。但 friend-favor 不可达；挑战评分混入本机历史成就；分享不携带成就进度，挑战分在不同设备可能不同；__oyl.auto 不处理 borrow 弹窗，导致自动冒烟与指南数字出现偏差。建议把“可重复的自动验收”列为中期工程任务，而不是只靠手工补测。")

doc.add_heading("6.6　发布就绪度", level=2)
para("无参数页面不暴露调试接口，坏链接能回封面，线上加载无未捕获 JS 异常；这些是好的发布基础。但分享回放、毕业后去向、借钱来源、自动储蓄/账单、事件优先级都属于核心路径；在这些问题修掉之前，不建议把 v94 当作最终版本直接交付。真机、价格双人复核、无障碍和低分挑战样本仍需人工补测。")

doc.add_heading("6.7　对“帮助大学生树立钱观念”的总体评价", level=2)
para("v94 比之前明显更接近这个目标：M1 把毕业后收入、持续承诺、借钱、分期和月账单放进了“真实生活”的框架；M3 的分配器/挑战增加了做预算的参与感；M4 的恋爱/朋友与花销机会成本把“钱”从抽象数字拉回关系与选择。但教育价值取决于账本是否诚实：如果玩家看到现金 -420、账单 +30，或选了网贷却变成家里借，学到的是规则不可靠。建议先修口径，再保留“可解释的取舍”；不要把它做成“钱观兼容度评分”。")

# ---------------- RECOMMENDATIONS ----------------
doc.add_heading("7　改进建议与优先级", level=1)
para("按发布阻断程度排序。P0 建议在本轮修复后重新跑 A/B/C 清单和分享对照；P1 重要但可在发布前或小版本解决；P2 为内容与体验优化。")

rec_rows = [
    ("P0", "分享回放终点一致", "loadShared：runNearTo(NEAR_MONTHS - 1)；共享 84 月终点；补回放断言。", "分享前后 cash/loveSpent/afterGrad/lifeLater/ach 一致；坏链接回封面。"),
    ("P0", "一次性事件保证", "afterGrad / big-camera / win-intern：加截止月顺延、最后窗口优先级或队列；不要仅在高优先事件之后。", "1500 局 m46 危机后仍能选到毕业后去向；2500 局相机出现；1800/2500 窗口均出现。"),
    ("P0", "借钱来源持久化", "decisions[m] 保存 borrow；runNearTo 传给 applyEventChoice；或回调直接应用。", "点网贷→debt.online；点家里→debt.family；刷新/回放不变。"),
    ("P1", "现金/储蓄对账", "习惯投入加现金上限、延后/减额；月账单加“每天省下”行；1200 开场说明。", "1200/1800 首月现金与账单闭合；若允许负现金，明确显示并解释。"),
    ("P1", "还款口径", "确认 15% 最低还款是否为设计；若是，界面/指南写明；否则去掉上限。", "现金 1000/网贷 1000 时结果与文档一致；逾期路径可复现。"),
    ("P1", "共同储蓄归属", "明确 joint 是个人还是共同账户；共同账户分手只退一半，或把 partner 500 计入。", "A2 在文案、月账单、分手结算三处一致。"),
    ("P1", "挑战评分", "按本局成就/标准化评分；分离历史进度；补低分/高负债样本。", "同一局在不同设备/不同历史下得分一致；三档挑战有可解释梯度。"),
    ("P1", "friend-favor", "条件降到≥1，或新增两个 favor 来源/可重复人情。", "单局可自然解锁“人情两清”。"),
    ("P2", "内容细节", "love-family 日志按角色/事件写；小白 family 标题带名字；修正 final 的 study>=7 死分支。", "C5/B13 逐项通过；无不可达文案。"),
    ("P2", "自动测试工具", "__oyl.auto 处理 askBorrow；补弹窗关闭、无残留；文档注明 driver 与 auto 差异。", "1200/1800 自动局无遗留弹窗；C8 数字可复现。"),
]
add_table(["优先级", "建议", "具体改动 / 位置", "验收"], rec_rows,
          [1.2, 3.5, 7.5, 4.5], font_size=8.4, caption="表 11　修复建议")

para("建议的回归清单", style="Heading 2")
numbered("分享：在 1800/2500/1200 局分别生成链接，清空本地进度打开；现金、loveSpent、afterGrad、lifeLater、成就/挑战分逐一对比。")
numbered("事件：1500 逆袭 m46 危机、2500 相机窗口、1800/2500 实习窗口；确认 afterGrad、big-camera、win-intern 必现或顺延。")
numbered("借钱：1200 首月点 full → 分别选家里/朋友/网贷；确认 debt 来源、利息、逾期与回放一致。")
numbered("现金：1200/1800 首月检查账单与现金；若允许负现金，检查开场说明、月账单储蓄行与成就触发。")
numbered("成就：friend-favor、friend-trust、debt-free、missed-two、love-cost 逐项专项触发。")
numbered("挑战：三档各打一局低/中/高策略；检查分数构成与跨设备一致性。")

# ---------------- KNOWN ISSUES ----------------
doc.add_heading("8　对指南第 8 章已知问题的复核", level=1)
para("指南第 8 章列了 10 项已知问题/未验证项。本轮能复测的项及更新如下。")

known_rows = [
    ("1", "friend-favor 不可达", "确认：单局只有小张内推一个 favor 来源；成就要求 3 次 owed=false。", "保持问题；降条件或补来源。"),
    ("2", "挑战分梯度未批量验证", "仍成立：93/94/94，低分样本未跑；评分含本机历史成就。", "补低分/高负债样本，分离历史。"),
    ("3", "分享链接长/回放", "长度 6.9–7.7KB；坏链接可回封面；但发现回放多一个月、结尾数字变。", "优先级提高：先修回放终点。"),
    ("4", "多组合剧情未逐条验证", "C2/C3 通过；B13 高学业文案死分支；C5 family 日志泛化。", "补 B13/C5，更新指南。"),
    ("5", "5 个成就未自动触发", "friend-trust 在 2500 局可解锁；friend-favor 不可达；debt-free/missed-two 本轮未触发；love-cost 在多数局解锁。", "专项脚本 + friend-favor 修复。"),
    ("6", "旧 relations 与 friends 并存", "仍并存：friendCard 显示宿舍旧关系，ending 朋友副线走新 friends；未合并。", "可保持，但需在文档明确两套数值。"),
    ("7", "单图场景未补", "本轮未系统审计单图场景；C6 的新增变体均符合。", "可选增补；不阻塞。"),
    ("8", "1200 逐月手感未录屏", "复测：首月现金 −420、账单 +30；负现金由自动储蓄造成；指南的“现金不为负”口径需修正。", "修对账或明示规则；补逐月。"),
    ("9", "调试入口在正式链接仍可打开", "无参数页 __oyl/__sim undefined；?debug=1 仍可用（与指南一致）。", "若要求零调试出口，发布前移除/白名单。"),
    ("10", "需人工的发布前事项", "未完成：真机触摸/窄屏、读屏、价格双人复核、说明文档更新。", "纳入发布前 checklist。"),
]
add_table(["#", "问题", "本轮复核", "建议"], known_rows,
          [1.0, 3.6, 8.1, 4.1], font_size=8.2, caption="表 12　指南第 8 章复核")

# ---------------- APPENDIX ----------------
doc.add_heading("9　附录：测试数据与复现", level=1)

para("9.1　四条 84 月局", style="Heading 2")
run_rows = [
    ("1800 普通", "−20 / 450", "work", "6200", "—", "26", "1", "loveSpent 12,389；首月账单 +430；popup 1"),
    ("1200 生存", "−420 / 450", "work", "6200", "93", "29", "2", "loveSpent 9,389；分享后 29；popup 2（可借0）"),
    ("1500 逆袭", "−300 / 550", "null", "1500", "94", "27", "0", "crisis m46/m81；m46 抢占 afterGrad；首月 money 含强制100"),
    ("2500 平衡", "370 / 450", "work", "6200", "94", "29", "0", "loveSpent 12,389；无 popup"),
]
add_table(["局", "首月 现金/钱袋", "afterGrad", "末期收入", "挑战分", "成就", "残留弹窗", "备注"], run_rows,
          [2.2, 2.3, 1.5, 1.5, 1.3, 1.1, 1.3, 5.6], font_size=8.1, caption="表 13　自动 84 月局汇总（成就为各局清理进度后数值）")

para("9.2　A1 数值", style="Heading 2")
a1_rows = [
    ("工作", "m46", "6200", "4100", "1650"),
    ("读研", "m46", "2000", "1640", "0"),
    ("备考", "m46", "1500", "1120", "0"),
]
add_table(["去向", "触发月", "m48 收入", "m48 固定支出", "m48 可支配"], a1_rows,
          [2.6, 2.3, 3.2, 3.5, 3.2], font_size=9.0, caption="表 14　毕业后方案（m44 仍为 1800；m48 起切换）")

para("9.3　挑战得分与构成", style="Heading 2")
ch_rows = [
    ("1200 生存", "93", "结局 30 · 学业/身体 13 · 存款 20 · 社交/经历 15 · 负债 0 · 成就 15"),
    ("1500 逆袭", "94", "结局 30 · 学业/身体 14 · 存款 20 · 社交/经历 15 · 负债 0 · 成就 15"),
    ("2500 平衡", "94", "结局 30 · 学业/身体 14 · 存款 20 · 社交/经历 15 · 负债 0 · 成就 15"),
]
add_table(["挑战", "总分", "构成"], ch_rows, [3.2, 1.6, 12.0], font_size=8.6, caption="表 15　挑战得分")

para("9.4　关键脚本与截图", style="Heading 2")
bullet("复现脚本：js/run_v94_normal84_clean.js、run_v94_survive84_share.js、run_v94_challenge.js、test-v94-core.js、test-v94-borrow-ui.js、test_share_v94.py、test-v94-allocator.js、test-v94-window.js、test-v94-money.js。")
bullet("截图：report_assets/bill_1200_crop.png、borrow_popup_crop.png、codex_crop.png；原始图为同名无 _crop 文件。")
bullet("线上无参数加载与坏分享检查：js/test_console_v54.py（指向首页；坏链接可另开 ?share=bad）。")

para("9.5　图鉴截图", style="Heading 2")
add_picture(ASSETS / "codex_crop.png", 12.0,
            "图 3　人生档案：总数 88、图鉴 17，分类包含朋友/挑战；截图时已解锁 25/88")

para("10　局限性说明", style="Heading 1")
bullet("本轮未做三个人工 84 月全流程；自动局在 1800/1200 有遗留 askBorrow 弹窗，部分末态可能受其影响；1500/2500 无弹窗。")
bullet("未做真实手机/窄屏/触摸/读屏专项；未做价格双人复核；未做低分/重负债挑战样本；未做浏览器/设备矩阵。")
bullet("分享回放问题与 A1/A3/A6/A7 的证据来自具体状态/路径；修复后应按 §7 回归，不能仅以本次通过项替代完整验收。")

# core properties
doc.core_properties.title = "一块钱的两万种人生 v94 程序测试报告"
doc.core_properties.subject = "M1–M4 程序测试、财务真实性与发布建议"
doc.core_properties.author = "独立测试（AI 辅助）"
doc.core_properties.keywords = "v94, M1-M4, 测试报告, 财务真实性, 分享回放, 事件优先级"

doc.save(OUT)
print("SAVED", OUT)
print("paragraphs", len(doc.paragraphs), "tables", len(doc.tables), "sections", len(doc.sections))
