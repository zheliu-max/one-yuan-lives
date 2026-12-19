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
ASSETS = WORKSPACE / "report_assets_v97"
OUT = WORKSPACE / "一块钱的两万种人生_v100_修复复测报告.docx"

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
section.page_width = Cm(21); section.page_height = Cm(29.7)
section.top_margin = Cm(2.0); section.bottom_margin = Cm(1.9)
section.left_margin = Cm(2.1); section.right_margin = Cm(2.1)
section.header_distance = Cm(0.9); section.footer_distance = Cm(0.9)
section.different_first_page_header_footer = True
hp = section.header.paragraphs[0]; hp.alignment = WD_ALIGN_PARAGRAPH.RIGHT
hr = hp.add_run("一块钱的两万种人生  ·  v100 修复复测报告")
set_run_font(hr, "等线", 8.2, color=MUTED)
fp = section.footer.paragraphs[0]; fp.alignment = WD_ALIGN_PARAGRAPH.CENTER
fr = fp.add_run("第 "); set_run_font(fr, "等线", 8.2, color=MUTED)
add_page_field(fp, "PAGE")
fr2 = fp.add_run(" 页  ·  共 "); set_run_font(fr2, "等线", 8.2, color=MUTED)
add_page_field(fp, "NUMPAGES")
fr3 = fp.add_run(" 页"); set_run_font(fr3, "等线", 8.2, color=MUTED)

# Cover
p = doc.add_paragraph(); p.paragraph_format.space_before = Pt(18); p.paragraph_format.space_after = Pt(4)
r = p.add_run("AI 创客大赛 · 数字内容与创意表达类  /  v97 问题逐项复测")
set_run_font(r, "等线", 9.5, color=MUTED)
p = doc.add_paragraph(); p.paragraph_format.space_before = Pt(10); p.paragraph_format.space_after = Pt(2)
r = p.add_run("一块钱"); set_run_font(r, "微软雅黑", 30, bold=True, color=INK)
p = doc.add_paragraph(); p.paragraph_format.space_before = Pt(0); p.paragraph_format.space_after = Pt(7)
r = p.add_run("的两万种人生"); set_run_font(r, "微软雅黑", 30, bold=True, color=AMBER)
p = doc.add_paragraph(); p.paragraph_format.space_before = Pt(4); p.paragraph_format.space_after = Pt(4)
r = p.add_run("v100 修复复测报告"); set_run_font(r, "微软雅黑", 16, bold=True, color=INK)
p = doc.add_paragraph(); p.paragraph_format.space_after = Pt(12)
r = p.add_run("102 局完整游玩 · 8,568 个月 · 85 个事件键 / 374 种选项文本")
set_run_font(r, "等线", 10.8, color=MUTED)
p = doc.add_paragraph(); p.paragraph_format.space_before = Pt(0); p.paragraph_format.space_after = Pt(14)
pPr = p._p.get_or_add_pPr()
pBdr = OxmlElement("w:pBdr"); bottom = OxmlElement("w:bottom")
bottom.set(qn("w:val"), "single"); bottom.set(qn("w:sz"), "18"); bottom.set(qn("w:space"), "1"); bottom.set(qn("w:color"), AMBER)
pBdr.append(bottom); pPr.append(pBdr)
q = doc.add_table(rows=1, cols=1); q.alignment = WD_TABLE_ALIGNMENT.CENTER; q.autofit = False
set_table_borders(q, color=DARK, sz=2)
qc = q.rows[0].cells[0]; shade(qc, DARK); cell_margins(qc, 125, 125, 190, 190); qc.text = ""
qp = qc.paragraphs[0]; qp.paragraph_format.space_after = Pt(8)
qr = qp.add_run("「绝大多数旧问题已经修好；\n剩下的，是几个边界条件。」")
set_run_font(qr, "微软雅黑", 13.2, bold=True, color="F4E7D2")
qp2 = qc.add_paragraph(); qp2.paragraph_format.space_after = Pt(0)
qr2 = qp2.add_run("v100 回归复测")
set_run_font(qr2, "等线", 8.5, color="BFAE96")
doc.add_paragraph().paragraph_format.space_after = Pt(4)

meta_rows = [
    ("测试对象", "https://one-yuan-lives.poteto.best  ·  app.js?v=100，data/*.js?v=100"),
    ("依据", "v97 玩家视角全流程报告（14 页）逐项复测；本轮未找到 v98–v100 的独立测试指引，按线上 v100 行为核对"),
    ("测试日期", "2026-12-19（Asia/Shanghai）"),
    ("覆盖", "42 局首轮 + 60 局种子化补跑；102 局 / 8,568 个月；无头 Edge + CDP；真实 UI 与引擎跑测结合"),
    ("结论", "v97 的多数 S1/S2 问题已修复；仍剩身份承诺、社团事件不可达、毕业后仍有宿舍事件、约会条件、暑假价格提示等"),
]
mt = doc.add_table(rows=0, cols=2); mt.alignment = WD_TABLE_ALIGNMENT.CENTER; mt.autofit = False
set_table_borders(mt, color="E7DAC5", sz=4)
for k, v in meta_rows:
    tr = mt.add_row(); no_split(tr); c0, c1 = tr.cells
    shade(c0, "F1E8DA"); shade(c1, WHITE)
    cell_text(c0, k, size=8.6, bold=True, color="6B4A2F")
    cell_text(c1, v, size=9.0, color=INK)
    cell_margins(c0, 45, 45, 95, 95); cell_margins(c1, 45, 45, 95, 95)
    set_cell_width(c0, 3.0); set_cell_width(c1, 13.4)
p = doc.add_paragraph(); p.paragraph_format.space_before = Pt(10); p.paragraph_format.space_after = Pt(0)
r = p.add_run("本报告不修改线上或本地游戏逻辑；所有结论均来自 v100 的公开页面、调试接口、真实 UI 与本地镜像。")
set_run_font(r, "等线", 8.6, italic=True, color=MUTED)
doc.add_page_break()

# Summary
doc.add_heading("摘要", level=1)
para(
    "v100 不是一个小修：在拿到 v97 全流程报告后，代码里补上了 afterGrad 结局映射、毕业后事件、callback-path 的毕业去向、"
    "love-graduation 的真实触发、focus 的年限限制、存钱/借款/关系/名字/文案等一批问题。"
    "本轮按 v97 报告逐项复测，并重新跑了 102 局（42 首轮 + 60 种子化补跑，8,568 个月），全流程 0 次未捕获 JS 异常。"
)
para(
    "结论：v97 报告中的大部分 S1/S2 已经关闭。v100 当前仍可复现的剩余问题集中在 5 处："
    "①身份页承诺仍不成立；②社团（club）仍然不可达；③毕业后仍会出现宿舍事件 xw-talk；"
    "④“这个月的约会”与“在一起一周年”共用同一个 flag，约会条件疑似被误复制；⑤暑假同行提示“价格即时换算”但按钮价格并不更新。"
    "另有 scholar、big-kaoyan 等 11 个字面键在本轮 102 局中仍未出现。"
)
callout(
    "总体判断",
    "v100 已从“时间线/毕业去向/可达性大面积断裂”修到“主流程基本闭合，剩身份承诺与几个边界条件”。"
    "如果只修五处：身份承诺、club 可达性、xw-talk 的后毕业屏蔽、dating 的 flag、暑假价格刷新。"
)
para("v97 问题逐项结果", style="Heading 2")
status_rows = [
    ("afterGrad 不进结局", "已修", "高学业时 pathFor('work') 返回“直接工作”，pathFor('grad') 返回保研；毕业后收入与结局不再矛盾。"),
    ("后三年仍在上大学", "大部分修复", "新增 pg-work/pg-grad/pg-exam；校园键在 year≥5 屏蔽。但 xw-talk 不在屏蔽名单，仍在毕业后出现。"),
    ("callback-path 重复/不进毕业去向", "已修", "callback-path 现在写入 afterGrad，且 year4 一次；102 局中不再出现“毕业前的岔路”重复到 year6/7。"),
    ("love-graduation 永不触发", "已修", "102 局中触发 6 次；“一起走/先异地/分手”已有入口。"),
    ("focus 挡住 4/10 月普通事件", "部分修复", "qingming/autumn/hiking/sports-meet/roommate-borrow/scholar-apply 均已出现；club 0 次，仍不可达。"),
    ("学校/专业/年级是假承诺", "未修", "state.school/state.major 仍只显示；yearsLeft 未使用；选其他城市仍出现南京事件；84 个月不变。"),
    ("全进钱袋不进钱袋", "已修", "实测现金 2,110/钱袋 2,680 → 现金 110/钱袋 4,680；实习 3,000 同样转入。"),
    ("“可能拿到”/隐藏 3,000", "已修", "scholar 改成“拿到 5,000”；scholar-apply 的 3,000 已写进 sub。"),
    ("借出去不还", "已修", "roommate/xw-3 现在写 receivable；下月/半年后自动“别人还钱”，账单有行。"),
    ("关系重复/名字冲突", "已修", "仅一本“交情”＋小张/小郑新朋友；男性 xl 改叫小陈，friend-小王 变为 friend-小陈。"),
    ("love-story 串台词/固定选项", "已修", "文本不再附加角色口头禅；11 个故事各有一套选项（如退礼物、账单、奖学金）。"),
    ("dorm/double11/slow/date-anniv", "已修", "宿舍通知补全；双十一不再“把页面关了”；slow 写社交+0.5；纪念日增加了 12 个月与一次性判断。"),
    ("monthLeft 无单位", "已修", "“83 次”改为“还剩 83 个月”。"),
    ("暑假同行“可能遇见谁”", "部分修复", "删掉了“可能遇见谁”，但没有兑现新写的“价格按系数即时换算”；按钮价格不变。"),
    ("v97 D9 借前确认", "通过", "借前共享确认和借款弹窗仍同时写明 2%+5%/约 7%/月；首月网贷 470→503。"),
]
add_table(["v97 发现", "v100", "复测证据"], status_rows, [5.4, 2.0, 9.2], font_size=8.2,
          caption="表 0　v97 玩家视角报告逐项复测")

# Coverage
doc.add_heading("1　覆盖与复测方法", level=1)
cov_rows = [
    ("局数 / 月数", "42 局首轮 + 60 局种子化补跑 = 102 局；8,568 个月"),
    ("事件键 / 变体 / 选项实例", "85 个事件键 / 124 个变体 / 412 个选项实例；0 次未捕获 JS 异常"),
    ("选项文本", "按事件键+文案去重 374 种；完整局中点到 352 种；22 种稀有变体未点到"),
    ("真实 UI", "身份/建档/事件/借前确认/借款/分享/关系面板；脚本与引擎用于长流程"),
    ("v100 新增可见内容", "postgrad pg-work/pg-grad/pg-exam；love-graduation；dating-anniv；autumn/hiking/qingming/sports-meet/roommate-borrow/scholar-apply"),
    ("仍未出现", "big-kaoyan、big-rent、callback-warn、club、fu-delay、fu-phone、fu-weak、money-break、money-warn、scholar、th-exp-low"),
]
add_table(["项目", "本轮结果"], cov_rows, [4.2, 12.4], font_size=8.8,
          caption="表 1　v100 覆盖与复测方法")
para(
    "42 局首轮覆盖 84 个事件键、122 个变体；60 局补跑新增 dating-anniv，验证了纪念日的一次性条件。"
    "“全部事件/选项”仍然分两层：352 种在完整局点到；部分事件只有特殊路径/意外才会出现；club 则是当前版本明确不可达。",
    size=9.4, color=MUTED,
)

# Remaining
doc.add_heading("2　仍未修 / 新出现的问题", level=1)
para("2.1　身份承诺仍然不成立", style="Heading 2")
para(
    "v97 报告已经指出：身份页写“学校、年级、专业——会影响后面每一次换算”，但 v100 未改。"
    "state.school/state.major 仍只用于显示；GRADES.yearsLeft 仍未使用；选大四/研究生仍从第 1 年 9 月开始 84 个月；"
    "选“其他城市”仍反复出现南京博物院、南京南、紫金山。"
)
para(
    "这是当前最明显的“玩家会当真”的残留：它不影响按钮是否能点，但影响玩家对身份页和后续故事的信任。",
    size=9.6, color=MUTED,
)

para("2.2　社团事件 club 仍然不可达", style="Heading 2")
para(
    "v100 把 focus 改成 year>2 返回 null，解决了清明/秋游/社团/运动会等一批被 focus 永久挡住的问题；"
    "但 club 自身的 when 是 year<=2，而 focus 也只在 year<=2 的 10 月运行，且 focus 在 buildEvent 中先于普通事件池。"
    "两者重叠的窗口完全一样：102 局 club 0 次，3 个“加社团/加免费社团/不感兴趣”选项仍永远选不到。"
)
para(
    "这是“部分修复”里最典型的一处：只要把 club 的年份条件放宽到 year≥3，或让 focus 不再压住它，就能关闭。",
    size=9.6, color=MUTED,
)

para("2.3　xw-talk 仍在毕业后出现", style="Heading 2")
para(
    "v100 对毕业后校园事件的 CAMPUS_KEYS 补了 newterm/final/cet/club/sports/class-dinner/callback/graduation/roommate/scholar/gym/assignment/contest/intern-apply，"
    "但漏了 xw-talk。一个 afterGrad=grad 的完整跑测中，m55 仍出现“熄灯前，小杨在打游戏”的宿舍事件；"
    "xw-talk 在 102 局中出现了两个变体，说明它不是稀有残留，而是会稳定发生。"
)
para(
    "玩家已经毕业读研/工作，却还在“熄灯前”处理室友打游戏，是 v97“后三年仍在上大学”问题的最后一截。",
    size=9.6, color=MUTED,
)

para("2.4　“这个月的约会”与周年共用 flag", style="Heading 2")
para(
    "v100 把 dating 与 dating-anniv 的 when 都写成同一套条件：关系满 12 个月，且 flags.datingAnniv 为假。"
    "dating-anniv 的三个选项都会设置 datingAnniv；因此玩家过完一周年后，不只是纪念日消失，“这个月的约会”也会一起消失。"
    "另外，前 12 个月不会出现“这个月的约会”。"
)
para(
    "102 局中 dating 出现 24 次，dating-anniv 出现 8 次；如果设计本意是“月约会持续存在、纪念日只一次”，"
    "那 dating 上不应共用这个 flag。如果本意是“一周年后不再按月约会”，则需要在界面/说明里讲清楚。"
)

para("2.5　暑假同行仍写着“价格即时换算”", style="Heading 2")
para(
    "v97 的问题是“可能影响遇见谁”，COMPANIONS.romance 从未使用；v100 删掉了这句话，改成“跟谁去，会影响花销；下面价格按同行者系数即时换算。”"
    "实测：选择同行者后，按钮里的苏州 350 元、sub 里的高铁 60×2 + 青旅 80 + 园林票 60 + 吃 150 完全不变；实际结算才按系数算。"
    "玩家如果先看价格再选同行者，会以为提示没有生效。"
)

para("2.6　仍未出现的 11 个字面事件键", style="Heading 2")
bullet("club：已由代码证明不可达（见 2.2）。")
bullet("scholar、big-kaoyan、big-rent、callback-warn、th-exp-low、money-warn、money-break、fu-delay、fu-phone、fu-weak：本轮 102 局仍未出现；其中 fu-* 走意外路径，本轮未覆盖意外选择，其余需要补专门的到达条件测试。")
para(
    "这意味着“所有事件/选项都点过”仍未达到；不过与 v97 相比，focus 的 6 个旧事件、love-graduation、postgrad 三事件、dating-anniv 都已重新可见。",
    size=9.4, color=MUTED,
)

# Works / recommendations
doc.add_heading("3　做对了什么", level=1)
bullet("v97 报告中最重的几项已经闭合：afterGrad 不再被结局忽略；callback-path 不再把毕业岔路带到后两年；love-graduation 6 次出现；毕业后新增 pg-work/pg-grad/pg-exam。")
bullet("focus 可达性从“7 张卡全灭”修到“仅 club 仍灭”：qingming/autumn/hiking/sports-meet/roommate-borrow/scholar-apply 均已出现。")
bullet("钱不再“说谎”：存钱真转入钱袋；scholar 改成“拿到 5,000”；评优隐藏的 3,000 写进 sub；借款生成 receivable，账单出现“别人还钱”。")
bullet("关系不再重复：只保留“交情”＋小张/小郑，并给了 legend；男性室友改名小陈，friend-小王 的错配消失。")
bullet("文案一批直修：dorm 通知补全、双十一不再“关页面”、slow 补社交 +0.5、love-story 不再串口头禅、monthLeft 改为“还剩 83 个月”。")
bullet("v97 的 D9 借前确认在 v100 仍通过；102 局 0 次未捕获 JS 异常；分享/借款/账单/零额度主路径未见新回归。")

doc.add_heading("4　建议", level=1)
rec_rows = [
    ("S1", "身份页", "要么实现学校城市/专业/年级的结果差异，要么删掉“影响每一次换算”；至少让“其他城市”不再出现南京地点，让大四/研究生改变起始年份。"),
    ("S1", "club", "把 club 的 when 从 year<=2 放宽到 year>=3，或让 focus 在 10 月给 club 让位；club 的 3 个选项是当前已证明的硬性不可达。"),
    ("S2", "xw-talk", "把 xw-talk 加入 CAMPUS_KEYS，year≥5 统一屏蔽；同时检查 xw 系列其它宿舍事件。"),
    ("S2", "dating", "把 dating 的 when 与 dating-anniv 解耦：月约会保留，纪念日单独设置一次性 flag；确认前 12 个月是否允许约会。"),
    ("S2", "summer", "要么在 setCompanion 时重绘每个按钮的价格，要么改回“价格会按同行者系数结算”，不要写“即时换算”。"),
    ("S3", "scholar/rare", "补 scholar、big-kaoyan、big-rent、callback-warn、money-*、th-exp-low 的定向到达测试；fu-* 需加上意外选择覆盖。"),
]
add_table(["级别", "对象", "建议"], rec_rows, [1.1, 2.1, 13.2], font_size=8.4,
          caption="表 2　v100 后续建议")

doc.add_heading("5　边界与人工项", level=1)
bullet("本轮 102 局（42+60）；22 种稀有选项文本未在完整局点到；意外卡仍未在完整局中自然选中，xw-talk 的毕业表现有日志证据。")
bullet("未做真机/触摸/读屏/价格双人复核；仍未找到 v98–v100 的独立改动说明，因此 v100 行为按线上页面与代码核对。")
bullet("部分结论为代码/状态级（身份字段、dating 共用 flag、club 条件、CAMPUS_KEYS 漏项）；均给出可复现代码/状态证据。")
para(
    "总评：v100 相比 v97 是一次有效的修复；当前剩余问题已从“主线可信度”降为“少数边界条件和说明一致性”。"
    "优先清掉身份承诺、club、xw-talk、dating、summer 五处，再做一轮全事件可达性回归即可。"
)

doc.save(OUT)
print(OUT)
