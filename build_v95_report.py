# -*- coding: utf-8 -*-
import sys
from pathlib import Path

from docx import Document
from docx.enum.table import WD_ALIGN_VERTICAL, WD_TABLE_ALIGNMENT
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.shared import Cm, Pt, RGBColor

sys.stdout.reconfigure(encoding="utf-8", errors="replace")

WORKSPACE = Path(r"C:\Users\SEZ\Documents\deepseek-harness\default-workspace")
ASSETS = WORKSPACE / "report_assets_v95"
OUT = WORKSPACE / "一块钱的两万种人生_v95_回归复测报告.docx"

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
    for attr in ("w:ascii", "w:hAnsi", "w:eastAsia"):
        rfonts.set(qn(attr), name)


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
    if text == "新增回归":
        return RED_BG, RED_TXT
    if text in ("待人工", "未覆盖"):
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

hp = section.header.paragraphs[0]
hp.alignment = WD_ALIGN_PARAGRAPH.RIGHT
hr = hp.add_run("一块钱的两万种人生  ·  v95 回归复测报告")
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
p.paragraph_format.space_before = Pt(18)
p.paragraph_format.space_after = Pt(4)
r = p.add_run("AI 创客大赛 · 数字内容与创意表达类  /  v94 报告增补")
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
r = p.add_run("v95 回归复测报告")
set_run_font(r, "微软雅黑", 16, bold=True, color=INK)

p = doc.add_paragraph()
p.paragraph_format.space_after = Pt(12)
r = p.add_run("D1–D8 复测 · 低分挑战样本 · 网贷边界 · 借钱弹窗回归")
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
qr = qp.add_run("「v94 的先修项大多修好了；\n这次要防的是，修一个入口，拆掉另一个确认。」")
set_run_font(qr, "微软雅黑", 13.2, bold=True, color="F4E7D2")
qp2 = qc.add_paragraph()
qp2.paragraph_format.space_after = Pt(0)
qr2 = qp2.add_run("v95 回归复测  ·  独立测试")
set_run_font(qr2, "等线", 8.5, color="BFAE96")
doc.add_paragraph().paragraph_format.space_after = Pt(4)

meta_rows = [
    ("测试对象", "https://one-yuan-lives.poteto.best  ·  app.js?v=95，data/*.js?v=95"),
    ("依据文档", "《M1-M4改动说明与测试指引_v95.docx》；并参阅《…v94_程序测试报告.docx》"),
    ("测试日期", "2026-12-17（Asia/Shanghai）"),
    ("测试方式", "无头 Edge + CDP；本地镜像注入 __probe；真实 UI 点击、84 月自动局、分享对照、低分策略完整跑测"),
    ("覆盖范围", "D1–D8；三挑战；分享；借源；低分样本；网贷；借钱弹窗无障碍"),
    ("报告结论", "主要修复通过；低分样本已补齐；发现 1 个新增 P1 回归；D5/D7 与真机/价格仍建议人工"),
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
r = p.add_run("本报告未修改线上或线下游戏逻辑；所有结论来自 v95 的公开页面、调试接口与本地镜像测试。")
set_run_font(r, "等线", 8.6, italic=True, color=MUTED)

doc.add_page_break()

# ---------------- SUMMARY ----------------
doc.add_heading("摘要", level=1)

para(
    "v95 的修复是有效的：D1 的四个分享案例在分享前后保持现金、钱袋、恋爱花销、毕业去向、评分和结局文案一致；"
    "D2 的 1500/2500/1200 三局中，手机、电脑、相机、实习提前批、毕业去向都出现，自动局不再遗留借钱弹窗；"
    "D3 点“网贷”后债务落在 online；D4 的 1200/1800/1500 首月账单闭合；D6 的 friend-favor、debt-free、"
    "share-one 可达；D8 的借钱弹窗焦点、Esc、1200 零额度提示也都通过。",
)
para(
    "低分挑战样本这次补上了：1500 逆袭、84 个月、低收益/低储蓄/不恋爱 + 初始网贷的完整路径，"
    "最终 17 分（结局 20 / 学业身体 6 / 存款 12 / 社交经历 4 / 负债 −25），结局“身体先亮了红灯”，"
    "期末网贷 5,178 元；相对默认开局 36 分和自动局 91–94 分，评分梯度现在有低端样本。",
)

callout(
    "总体判断",
    "v95 已经解决了 v94 报告里的主要 P0/P1（分享、事件兜底、借源回放、现金/账单、挑战评分无成就、还款与共同账户）。"
    "但 v95 新引入一个 P1 回归：打开借钱弹窗会移除共享的 #payConfirm 确认框，之后动用应急金/钱袋的确认会被直接放行。"
    "上线前应先修此回归，再补 D5 自然分手点击、D7 多组合/高学业期末与真机/价格人工项。",
)

para("本轮快照", style="Heading 2")
snap_rows = [
    ("分享复测", "1800 / 2500 / 1200 生存 / 1500 逆袭，4 例状态、评分、结局文案一致；成就数随本机进度变化（指南已知）"),
    ("一次性事件", "1500：手机 13 / 相机 25 / 电脑 30 / 实习 32 / 毕业 46；2500：13 / 34 / 30 / 32 / 47；1200：13 / 25 / 30 / 32 / 46；0 个借钱弹窗"),
    ("低分样本", "1500 逆袭 84 月：17 分，网贷 5,178 元，结局“身体先亮了红灯”"),
    ("新增回归", "打开借钱弹窗后 #payConfirm 消失；后续应急金/钱袋确认绕过"),
    ("指南残留", "D5 的“现金 1000 / 网贷 1000 → 现金 200、债清”实测余债 220；§8 的“1200 借网贷会持续增长”在默认路径月 6 被 2,000 元压岁钱清偿"),
    ("仍需人工", "D5 自然分手点击、D7 高学业期末与多组合剧情、真机/触摸/读屏、价格双人复核"),
]
add_table(["项目", "本轮结果"], snap_rows, [3.2, 13.4], font_size=8.8, caption="表 0　v95 回归快照")

doc.add_page_break()

# ---------------- METHOD ----------------
doc.add_heading("1　测试范围与方法", level=1)

env_rows = [
    ("线上版本", "app.js?v=95；data/prices.js?v=95、data/romance.js?v=95、data/achievements.js?v=95"),
    ("浏览器", "Microsoft Edge（headless=new）+ Chrome DevTools Protocol；主视口 1000×900，窄屏 390×844"),
    ("本地镜像", "本地 8124 端口代理线上 v95 资源；仅在 app.js 收尾注入测试探针 __probe，不改游戏逻辑"),
    ("调试接口", "?debug=1 才挂载 __oyl / __sim / __probe；无参数页未暴露（延续 v94 检查）"),
    ("测试方式", "真实 UI 点击（建档、借钱、分享、键盘）+ __oyl.auto/state/score + 低分策略驱动 + 直接函数级验证"),
    ("未修改承诺", "未改线上站点，未向线上写入数据；所有对照在隔离浏览器配置和本地镜像中完成"),
]
add_table(["项目", "设置"], env_rows, [3.1, 13.5], font_size=9.0, caption="表 1　v95 测试环境")

para("覆盖与限制", style="Heading 2")
bullet("覆盖：D1–D8 回归；三挑战自动局；四个分享案例；1200 首月借款；1200 生存零额度；1200 网贷 24 个月；低分样本 84 个月。")
bullet("限制：D5 自然分手点击未完全走通；D7 高学业期末事件与多组合剧情仍建议人工；未做真实手机/触摸/读屏；价格表未双人复核。")
bullet("低分样本使用自定义策略驱动（逐月写入决策并推进 84 个月），不是人工逐项点击；但使用的是同一游戏引擎、同一评分函数。")
bullet("自动局分数与指南的 93/93/91 可有 1 分差：自动选择依赖生日/随机分支；本轮 1500/2500/1200 分别为 94/93/94，仍在 91–95 区间。")

para("结果判读", style="Heading 2")
status_defs = [
    ("通过", "在本次测试路径/数据下满足预期。"),
    ("部分通过", "主逻辑可用，但存在未覆盖分支、口径/文档不符或点击路径未完整闭环。"),
    ("新增回归", "v95 新引入、与既有功能/安全确认直接相关的问题。"),
    ("待人工", "需要真实设备、双人复核或完整多组合剧情判断的项目。"),
]
add_table(["状态", "含义"], status_defs, [2.6, 14.0], font_size=9.0, caption="表 2　结果判读")

# ---------------- D RESULTS ----------------
doc.add_heading("2　D1–D8 复测结果", level=1)

d_rows = [
    ("D1", "分享三局对照", "通过", "1800/2500/1200/1500 四例状态、分数、结局一致；坏链接回封面；仅成就数随本机进度变化。"),
    ("D2", "一次性事件保证", "通过", "手机/电脑/相机/实习/毕业去向均出现；1500 毕业 46、2500 毕业 47；自动局 0 弹窗。"),
    ("D3", "借源回放", "通过", "点“网贷”后 debt.online 增加，family 不增加；决策保存 online。"),
    ("D4", "现金/账单闭合", "通过", "1200/1800/1500 首月现金不为负，账单含每天省下/强制储蓄/结余。"),
    ("D5", "还款/共同储蓄", "部分通过", "还款与“留 200 余钱全还”通过；共同账户平分公式通过；自然分手点击路径未完全走通。"),
    ("D6", "朋友/欠人情/成就", "通过", "friend-favor、debt-free、share-one 可达；1500 债务清零。"),
    ("D7", "期末/家庭/多组合", "待人工", "v95 代码已改高学业分支与家庭年表标题；期末仍优先级 2，完整多组合未逐一跑。"),
    ("D8", "借钱弹窗无障碍", "通过", "焦点进入弹窗；Esc 关闭；1200 生存只显示“买不起”；但见 §5 新回归。"),
]
add_table(["编号", "测试点", "结果", "本次实测 / 证据"], d_rows,
          [1.0, 3.6, 1.7, 10.3], font_size=8.4, status_col=2, caption="表 3　D1–D8 结果总表")

para("2.1　D1：四个分享回放案例", style="Heading 2")
para(
    "先分别跑 1800 普通、2500 普通、1200 生存、1500 逆袭四局，记录结束态；点击分享并清空本机进度后重新打开链接，"
    "再读取状态。四例的现金、钱袋、恋爱花销、毕业去向、评分和 lifeLater 均回到原值；坏分享参数回封面。"
    "成就数在本机进度清空后少 1–3 个，这是 v95 指南已注明的“分享页成就依赖本机进度”，不计为回归。"
)
share_rows = [
    ("1800 普通", "6,200→6,200", "88,346→88,346", "12,389→12,389", "90→90", "work", "29→28"),
    ("2500 普通", "6,200→6,200", "95,911→95,911", "12,389→12,389", "93→93", "work", "28→25"),
    ("1200 生存", "6,290→6,290", "81,208→81,208", "5,189→5,189", "94→94", "work", "30→29"),
    ("1500 逆袭", "6,130→6,130", "87,944→87,944", "5,189→5,189", "94→94", "work", "30→29"),
]
add_table(["案例", "现金", "钱袋", "恋爱花销", "评分", "毕业去向", "成就"],
          share_rows, [2.0, 2.2, 2.5, 2.3, 1.7, 1.7, 2.2], font_size=8.1,
          caption="表 4　D1 分享前后（前→后）")
para(
    "补充：v95 的分享链接长度约 7.1–7.7 KB；坏链接（?share=bad）回到封面。"
    "分享回放的评分不再受本机成就影响；同分不同路径仍可解释。",
    size=9.4, color=MUTED,
)

para("2.2　D2：一次性事件与毕业去向", style="Heading 2")
event_rows = [
    ("1500 逆袭", "13", "25", "30", "32", "46", "0"),
    ("2500 平衡", "13", "34", "30", "32", "47", "0"),
    ("1200 生存", "13", "25", "30", "32", "46", "0"),
]
add_table(["自动局", "手机", "相机", "电脑", "实习提前批", "毕业去向", "遗留借钱弹窗"],
          event_rows, [2.3, 1.4, 1.4, 1.4, 2.3, 2.3, 3.7], font_size=8.4,
          caption="表 5　D2 关键事件首次出现月份")
para(
    "1500 局的毕业去向在 m46 出现，2500 局在 m47 出现，与“最晚兜底”一致；相机在 2500 局为 m34，"
    "1200/1500 局为 m25。自动局结束后不再留下 askBorrow 弹窗；v95 的 autoBorrow 默认来源为 family。",
)

para("2.3　D3：借源选择与回放", style="Heading 2")
para(
    "1200 普通档首月出现 500 元开学采购，现金 0、钱袋 30，提示还差 470 元；弹窗列出家里 3,600、朋友 1,000、"
    "网贷 1,000。点“网贷”后实测 debt={family:0, friend:0, online:503}，决策记录 dec0.borrow=online；"
    "没有因子弹未关闭而残留的宿主。来源从 470 变为 503 是因为首月即命中 2% 利息和现金<200 的 5% 逾期加收；"
    "这也引出了 §4 的披露问题。",
)

para("2.4　D4：首月现金与账单", style="Heading 2")
bill_rows = [
    ("1200 普通", "1,200", "1,170", "30", "0", "0", "0", "30"),
    ("1800 普通", "1,800", "1,370", "430", "0", "0", "0", "430"),
    ("1500 逆袭", "1,500", "1,250", "150", "100", "0", "0", "250"),
]
add_table(["档案", "收入", "固定", "每天省下", "强制储蓄", "结余", "现金", "钱袋"],
          bill_rows, [2.2, 1.7, 1.7, 2.2, 2.2, 1.5, 1.5, 1.6], font_size=8.3,
          caption="表 6　D4 首月账单（元）")
para(
    "三档首月结余均为 0、现金均不为负；自动储蓄不再穿透现金。1500 逆袭账单同时出现“每天省下（自动）150”和"
    "“强制储蓄（挑战）100”；1200 生存首月现金 0、钱袋 30。v95 的账单和现金口径已闭合。",
)
add_picture(ASSETS / "bill_1200_v95_crop.png", 11.6,
            "图 1　v95 1200 首月账单：收入 1,200 / 固定 1,170 / 每天省下 30 / 结余 0 / 现金 0 / 钱袋 30")

para("2.5　D6：friend-favor、debt-free 与分享成就", style="Heading 2")
para(
    "1500 逆袭一局的成就列表包含 friend-favor、debt-free、ch-first、ch-80、inst-clear、share-one；"
    "1200 生存一局包含 friend-favor、ch-first、ch-survive、ch-80、inst-clear、share-one；"
    "2500 与 1800 普通局也出现 friend-favor。friend-favor 的门槛从“3 次”降到“1 次”后已可达；"
    "1500 的 debt-free 也在结算后出现。成就总数仍为 88，图鉴 17 个结局。",
)

para("2.6　D8：借钱弹窗焦点、Esc 与零额度", style="Heading 2")
para(
    "1200 普通首月触发借钱弹窗时，焦点自动落在“算了，不买了”按钮，且位于 role=dialog、aria-modal=true 的弹窗内；"
    "按 Esc 后弹窗关闭。1200 生存档的额度为 0：弹窗只显示“还差 470 元”“这是「1200 生存」挑战：本局不能借钱”"
    "和一个“买不起，这次就算了”按钮，焦点也落在该按钮。无障碍主路径通过。",
)
para(
    "但同一组测试观察到：打开借钱弹窗会同时移除页面共享的 #payConfirm。这是本轮新增的 P1 回归，详见 §5。",
    bold=True, color=RED_TXT,
)

doc.add_page_break()

# ---------------- LOW SAMPLE ----------------
doc.add_heading("3　低分挑战样本（C9）", level=1)

para(
    "v95 指南已把“低结局+高负债完整一局”标为未跑。本轮用 1500 逆袭档构造一条 84 个月的完整低分路径："
    "每天只存 1 元、不谈恋爱、逐月选择低收益/低学业选项、把每月闲钱全部转入应急（不计入挑战存款分），"
    "首月开学采购直接借网贷，毕业后选备考。全程使用同一游戏引擎，最终进入结局页并读取 __oyl.score()。",
)
low_rows = [
    ("挑战与预算", "1500 逆袭；84 个月；每天存 1 元；无恋爱"),
    ("决策特征", "低收益/低学业选项；每月闲钱转应急；首月借网贷；毕业后备考"),
    ("挑战得分", "17 / 100"),
    ("分项", "结局 20 · 学业/身体 6 · 存款 12 · 社交/经历 4 · 负债 −25"),
    ("结局", "身体先亮了红灯 / 你在毕业前住了一次院"),
    ("期末财务", "现金 200 · 钱袋 4,960 · 应急 44,800 · 网贷 5,178 · 逾期标记 true"),
    ("对照", "默认开局 36；自动局 91–94；本轮低分样本 17"),
]
add_table(["维度", "本轮低分样本"], low_rows, [3.0, 13.6], font_size=8.9,
          caption="表 7　低分样本（1500 逆袭，84 个月）")
para(
    "这条路径证明评分公式能在完整一局里走到低端：结局 20、负债项触顶 −25，总分 17，低于默认开局 36。"
    "它同时验证了“评分不看本机成就历史”（share 前后分数一致）和“负债每 100 元 −1 直至 −25”的边界。"
    "低分样本不是自动局的自然分支，而是刻意构造的“全选差”策略；它满足 C9 的补样需求，但不代表普通玩家路径。",
)
add_picture(ASSETS / "low_ending_v95_crop.png", 11.4,
            "图 2　v95 低分样本结局：1500 逆袭，17 分；结局 20 / 学业身体 6 / 存款 12 / 社交经历 4 / 负债 −25")

para("与指南 §8/§C9 的对齐", style="Heading 2")
bullet("默认开局 36 已复现；自动局分数 91–94，符合 91–95 区间；低分样本补到 17。")
bullet("评分公式不读取本机成就；分享前后评分一致。")
bullet("低分样本的 5,178 元负债全部为网贷，逾期标记为 true，可用于演示高负债扣分。")

# ---------------- D5 / LOAN ----------------
doc.add_heading("4　网贷、D5 还款与共同储蓄", level=1)

para(
    "指南把“1200 档借网贷持续增长”列为已知设计问题，并建议人工体验。本轮用 1200 普通档首月 500 元采购、"
    "只借网贷，随后 24 个月不选事件、观察结算；同时直接验证 settleDebt 和共同账户分手公式。"
)
loan_rows = [
    ("1200 首月，借 470", "503", "0", "0", "首月即 2%+5% 逾期；弹窗只写 2%"),
    ("推进 1 个月", "539", "0", "50", "7% 月息继续；现金低于 200"),
    ("推进 6 个月", "0", "903", "670", "春节 2,000 元自动入账，留 200 后余钱全额还清"),
    ("直接 1000 现金 / 1000 网贷", "220", "200", "—", "2% 月息先计；可用 800 全还，余 220"),
    ("共同账户 17,000 分手", "0（joint）", "4,250", "4,250", "现金+钱袋各拿回一半；recurring 清空"),
]
add_table(["场景", "期末网贷", "现金", "钱袋", "说明"], loan_rows,
          [5.1, 2.0, 1.5, 1.5, 6.5], font_size=8.3,
          caption="表 8　网贷、还款与共同账户实测")

para("网贷：7% 的实际强度", style="Heading 2")
para(
    "首月差 470 元，因现金 0<200，当月即按 2% 利息 +5% 逾期加收，债务直接变成 503 元；再推进一个月是 539 元。"
    "也就是说，界面写“网贷每月 2% 利息”，但在 1200 档的低现金状态下实际是约 7%/月（年化约 125%）。"
    "指南已知问题点到了 2%+5%，但借钱弹窗只显示 2%，玩家在借之前看不到 5% 的触发条件。"
)
para(
    "不过，默认路径并没有无限滚雪球：春节的 2,000 元自动压岁钱会在第 6 个月把 539 元网贷清零。"
    "因此指南 §8 的“1200 档借网贷会持续增长”应改为“在春节前/现金持续低于 200 时会按 7%/月增长；"
    "默认春节入账后会被清偿”，否则会低估自动入账对债务的截断作用。若债务超过 2,000 元，或玩家把现金转进储蓄/应急，"
    "仍可能继续滚。"
)

para("对“是否过重”的判断", style="Heading 2")
para(
    "7%/月对大学生“网贷”是重惩罚，但项目把 1200 档设定为生存挑战，重惩罚本身有教育意义；"
    "真正需要先补的是透明度和边界：借前应显示 2% 月息 + 5% 逾期（现金<200）以及 7%/月的合并成本；"
    "逾期/最低还款的触发条件要在按钮附近，而不是只在结算后出现。"
)
bullet("建议 P2：借钱弹窗增加“逾期现金<200 加收 5%，合并约 7%/月”的说明；必要时给 1 个月宽限或降低逾期加收。")
bullet("建议 P2：还款页显示未来 3 个月利息预测，避免只看到“每月 2%”。")
bullet("建议 P2：指南更新“春节 2,000 入账会清偿”的边界；否则人工测试会以为债务永不下降。")

para("D5 还款与共同储蓄", style="Heading 2")
para(
    "还款路径：1200 档首月真实点击“网贷”，随后推进 24 个月；第 6 个月网贷清零，现金 903、钱袋 670，"
    "说明“留 200 后余钱全额还”在真实月份推进中生效。代码层面 settleDebt 已从 v94 的 15% 最低还款改为"
    "“现金−200”全额；直接 1000 现金/1000 网贷的测试则因为 2% 月息，结算后现金 200、余债 220，"
    "而不是指南修复记录里的“债清”。这是文档算术问题：余钱确实全还了，但 2% 利息先加到 1,020，剩 220。"
    "建议把指南的用例改为“现金 1,000 / 网贷 780 → 现金约 204、债清”，或注明利息。"
)
para(
    "共同储蓄：直接以 joint=17,000 触发结束关系，结果 cash=4,250、money=4,250、joint=0、recurring 清空，"
    "符合“双方各存一半、分手拿回自己那一半”。这是一条函数级/状态级验证；没有在自然 84 月路径中走到"
    "“共同储蓄后分手”的点击事件（自动路径的 love-save 在 m66 之后没有再接分手事件，分手需要 money-break/"
    "love-distance 的额外条件）。因此 D5 的“共同账户公式”通过，“自然分手真实点击路径”仍建议按指南手工补一次。",
)

# ---------------- NEW REGRESSION ----------------
doc.add_heading("5　新增回归：借钱弹窗移除了共享确认框", level=1)

callout(
    "P1 / 上线前先修",
    "v95 的 askBorrow 在创建弹窗时执行 document.querySelector('.pay-confirm') 并删除第一个匹配节点。"
    "页面里原本就有一个隐藏的共享确认框 #payConfirm（同样带 .pay-confirm）；它排在借弹窗之前，所以被删掉的是 #payConfirm，"
    "不是上一轮的借款弹窗。之后 askPayConfirm / askConfirmText 找不到 #payConfirm，会直接 onYes()——"
    "动用应急金、动用钱袋、确认支出等提示会静默放行。",
    fill=RED_BG, title_color=RED_TXT,
)
para(
    "实测序列：加载 1200 普通档 → document.querySelector('#payConfirm') 存在；触发首月借钱弹窗 → 弹窗打开后立即检查，"
    "payConfirmStill=false；按 Esc 关闭后仍为 false；再选网贷后仍为 false。也就是说，只要玩家打开过一次借钱弹窗，"
    "本次会话后续的共享确认框就不存在了。"
)
para(
    "代码路径：askBorrow 中删除 .pay-confirm；askPayConfirm 和 askConfirmText 都有 `if (!el) { onYes(); return; }` 的兜底。"
    "这意味着应急金确认（planNow.freedom>0）和“现金不够，动用钱袋”确认会直接执行，而不是给玩家看一眼再确认。"
    "在钱这个主题里，这比焦点没有回到原按钮更严重：玩家会失去一次明确的“我真的要用应急金/钱袋吗”的机会。"
)
para("建议修复", style="Heading 2")
bullet("将清理选择器改为只删除上一轮的借款弹窗，例如 document.querySelector('.pay-confirm:not(#payConfirm)')；")
bullet("不要删除静态 #payConfirm；若必须复用，改为按 id 创建/事件委托，确保共享确认框只隐藏不销毁；")
bullet("修复后回归：借钱弹窗打开/取消/选择来源后，#payConfirm 仍在；随后触发应急金/钱袋支出，应出现确认。")
para(
    "这个回归不在 v95 指南 D1–D8 的检查里；它很可能正是为了修 D8 的重复弹窗而加的一行清理代码带出来的。"
    "建议把它列为 v96 的第一优先级，并补一条自动化断言：借钱弹窗关闭后 #payConfirm 仍存在。",
)
para(
    "另：D8 的无障碍要求本身（焦点进入、Esc、零额度文案）本轮均通过；不要因为这条回归推翻 D8 的通过结论，"
    "但需要把它作为独立的安全/交互回归跟踪。",
)

# ---------------- CONCLUSION ----------------
doc.add_heading("6　结论与建议", level=1)

para(
    "v95 对 v94 报告的主要修复是可信的：分享回放不再多跑一个月，一次性事件不再被吞，借源不再回落家里，"
    "1200/1800 现金不再为负，挑战评分不再吃本机成就，还款/共同账户改成预期口径，借钱弹窗的无障碍主路径也补齐。"
    "本轮补出的低分样本（17 分、5,178 元网贷）让 C9 的评分梯度从“只有高端自动局”变成有低端锚点。"
)

para("发布建议", style="Heading 2")
rec_rows = [
    ("P1", "修 #payConfirm 回归", "借钱弹窗清理只删旧借款弹窗，不删共享确认框；补 DOM 断言与应急金/钱袋回归。", "上线前"),
    ("P1", "D5 自然分手点击", "在当前自动路径 love-save(m66) 后没有分手事件闭环；按指南手工走 money-break/love-distance 或补测试脚本。", "验收前"),
    ("P2", "网贷 disclose", "借钱弹窗显示 2%+5% 逾期、约 7%/月与预测；指南更新春节入账的清偿边界。", "体验优化"),
    ("P2", "D7 多组合", "高学业期末仍可能被高优先级事件抢占；按 D7 清单抽查学业/身体/恋爱/毕业分支。", "验收前"),
    ("P2", "真机与价格", "触摸、读屏、窄屏和价格双人复核仍未做；本轮只做了 headless 键盘/焦点与窄屏。", "发布前"),
    ("P3", "指南残留", "D5“现金1000/网贷1000→债清”改为余债220或换用例；§8 网贷持续增长改为有春节清偿边界。", "文档"),
]
add_table(["优先级", "事项", "建议", "时点"], rec_rows, [1.2, 3.7, 9.8, 1.8],
          font_size=8.4, caption="表 9　建议清单")
para(
    "若只修一个点：修 §5 的 #payConfirm。它的修复范围小（选择器 + 一条回归断言），但影响是玩家在借钱后"
    "继续用应急金/钱袋时失去确认；优先级高于继续调评分或继续补内容。"
)
para(
    "若只补一个手工项：补 D5 的“共同储蓄后分手”点击路径。它需要 love-save 之后仍能到达分手事件；"
    "本轮自动路径没有自然走到，但代码公式和直接结束测试通过。"
)

para("仍未完成 / 不阻塞项", style="Heading 2")
bullet("真机、触摸、读屏、窄屏下的借钱弹窗/确认框回归：仅完成 headless 键盘与焦点检查。")
bullet("价格双人复核：未做；本轮只使用既有价格数据。")
bullet("D7 高学业期末事件：v95 代码已把条件改为 study>3，但事件仍是优先级 2，可能被更高优先事件抢；需人工组合。")
bullet("旧 relations 与 friends 并存、单图场景补图：指南标为不影响验收；本轮未展开。")
bullet("D5 自然分手点击：如 §4 所述，公式通过，点击闭环待人工/脚本补。")

para("本轮结论", style="Heading 2")
callout(
    "建议验收口径",
    "v95 的 D1–D4、D6、D8 主路径通过；C9 低分样本已补齐；D5/D7 与真机/价格保留人工项。"
    "在 v96 修掉 #payConfirm 之前，不建议以“分享/无障碍已完全闭环”作为最终发布结论——确认框仍在钱的安全路径上。",
)

# ---------------- EVIDENCE ----------------
doc.add_heading("附录 A　证据与复现", level=1)
para(
    "复现环境：headless Edge + CDP，本地 8124 端口代理 v95 线上资源；仅注入 __probe。"
    "D1 使用 4 次分享前后对照；D2 使用三挑战 auto84；D4 使用真实建档/首月账单；"
    "D5 使用 1200 真实借钱 + 24 个月推进和函数级结算；D8 使用真实借钱弹窗 + 键盘事件；"
    "低分样本使用逐月写入决策的 84 个月驱动；#payConfirm 使用真实首月弹窗前后的 DOM 计数。"
)
para("关键文件（测试工作区）", style="Heading 2")
bullet("v95 资源：oyl/app.js?version=95、oyl/data_*.js?v=95、oyl/page_latest.html")
bullet("测试脚本：js/test_share_v95.py、js/test-v95-a11y.js、js/test-v95-zero.js、js/test-v95-snowball.js、js/run_v95_low_loop.js、js/test-v95-settle-joint.js")
bullet("截图：report_assets_v95/bill_1200_v95_crop.png、report_assets_v95/low_ending_v95_crop.png")
bullet("低分原始读数：report_assets_v95/low_run.json")
para(
    "说明：本报告中的分数/现金/负债均为测试浏览器内的即时读数；分享回放的本机成就数差异来自本机进度，"
    "不是状态/分数不一致。",
    size=9.2, color=MUTED,
)

doc.save(OUT)
print(OUT)
