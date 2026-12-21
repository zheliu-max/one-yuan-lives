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
OUT = WORKSPACE / "一块钱的两万种人生_v105_恋爱线体验测试与修改建议.docx"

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
hr = hp.add_run("一块钱的两万种人生  ·  v105 恋爱线体验测试")
set_run_font(hr, "等线", 8.2, color=MUTED)
fp = section.footer.paragraphs[0]; fp.alignment = WD_ALIGN_PARAGRAPH.CENTER
fr = fp.add_run("第 "); set_run_font(fr, "等线", 8.2, color=MUTED)
add_page_field(fp, "PAGE")
fr2 = fp.add_run(" 页  ·  共 "); set_run_font(fr2, "等线", 8.2, color=MUTED)
add_page_field(fp, "NUMPAGES")
fr3 = fp.add_run(" 页"); set_run_font(fr3, "等线", 8.2, color=MUTED)

p = doc.add_paragraph(); p.paragraph_format.space_before = Pt(18); p.paragraph_format.space_after = Pt(4)
r = p.add_run("AI 创客大赛 · 数字内容与创意表达类  /  恋爱线专项测试")
set_run_font(r, "等线", 9.5, color=MUTED)
p = doc.add_paragraph(); p.paragraph_format.space_before = Pt(10); p.paragraph_format.space_after = Pt(2)
r = p.add_run("一块钱"); set_run_font(r, "微软雅黑", 30, bold=True, color=INK)
p = doc.add_paragraph(); p.paragraph_format.space_before = Pt(0); p.paragraph_format.space_after = Pt(7)
r = p.add_run("的两万种人生"); set_run_font(r, "微软雅黑", 30, bold=True, color=AMBER)
p = doc.add_paragraph(); p.paragraph_format.space_before = Pt(4); p.paragraph_format.space_after = Pt(4)
r = p.add_run("v105 恋爱线体验测试与修改建议"); set_run_font(r, "微软雅黑", 16, bold=True, color=INK)
p = doc.add_paragraph(); p.paragraph_format.space_after = Pt(12)
r = p.add_run("完整版 2 局 · 关键节点版 · 测试直达“恋爱优先”")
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
qr = qp.add_run("「她不是选出来的，是系统发下来的；\n刚发下来，毕业了。」")
set_run_font(qr, "微软雅黑", 13.2, bold=True, color="F4E7D2")
qp2 = qc.add_paragraph(); qp2.paragraph_format.space_after = Pt(0)
qr2 = qp2.add_run("恋爱线 · 完整版 / 快速版")
set_run_font(qr2, "等线", 8.5, color="BFAE96")
doc.add_paragraph().paragraph_format.space_after = Pt(4)

meta_rows = [
    ("测试对象", "https://one-yuan-lives.poteto.best  ·  v105（app.js?v=105）"),
    ("测试范围", "完整版 84 月跑测、快速版 8 个关键节点、快速版测试直达（恋爱优先）；重点看遇见/暧昧/在一起/相处节点"),
    ("方式", "完整版用 84 月引擎跑测（2 个生日种子）；快速版用真实 UI 推进关键节点；测试直达用真实按钮 + 状态读取"),
    ("结论", "“时间靠后”“对象几乎不能选”基本属实；“情节生硬/AI 化”部分属实，人物故事写得比通用事件好"),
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
r = p.add_run("本报告不修改线上或本地游戏逻辑；结论来自 v105 真实页面、真实按钮、84 月跑测与源码核对。")
set_run_font(r, "等线", 8.6, italic=True, color=MUTED)
doc.add_page_break()

doc.add_heading("摘要", level=1)
para("先说结论：你说的三点不是错觉，但轻重不同。")
callout(
    "三句话的判断",
    "时间靠后：属实，而且是结构性的，不只是“这次没抽到”；对象不能自己选：基本属实，只有隐性的 focus/属性影响；情节生硬、语言 AI 化：部分属实，人物故事较好，通用事件和定时触发更生硬。"
)
para(
    "完整版两个 84 月样本里，第一次遇到人都在第 48 月（第 5 年 9 月）；一个样本到结局仍是“暧昧”，没有在一起；"
    "另一个样本到第 51 月才在一起，谈了 32 个月。快速版更晚：关键节点里的恋爱两次都在第 7 年 9 月/11 月，测试直达“恋爱优先”当前关系从第 74 月开始，只剩 9 个月。"
)
para(
    "对象选择：玩家能选的只有性别偏好（男/女/都可以/不指定）、以及通过第一学期 focus 间接影响候选；真正遇见谁由 pickRomanceChar() 按 focus/最高属性/预算隐藏挑选，"
    "遇见事件只给“主动搭话/加微信/算了/这学期不想谈/大学不谈恋爱”，没有“选这个人/换一个”的入口。"
)

doc.add_heading("1　完整版与快速版：时间线实测", level=1)
para("以下是本轮真正跑出的时间线，不是只看配置表。")
time_rows = [
    ("完整版 A（生日3）", "第5年9月 m48：遇见小白，talk 失败（near）\n第6年9月 m60：再次遇见小白，talk 成功→暧昧\n结局：仍为 crush（暧昧），从未 together", "m61 读研课题、m62 双十一、m63 危机连续占掉，crush-confess 的 m61–63 窗口被挤没；之后没有人再推进这段暧昧"),
    ("完整版 B（生日5）", "第5年9月 m48：被人追求（小白）→暧昧\n第5年12月 m51：说开，开始交往\n之后 m53–m79 连续出现故事/AA/租房/异地/见家长等事件", "第一段关系从第5年末才开始；毕业恋爱抉择 m45 已经错过；结局时关系长 32 个月"),
    ("快速版 · 关键节点", "第7年9月 m72：被人追求（小金）→暧昧\n第7年11月 m74：说开→开始交往", "8 个关键节点中，2 个恋爱节点都在最后一年；之后只有 9 个月，结局仍是“两个人一起走”"),
    ("快速版 · 测试直达·恋爱优先", "当前关系 since m74（第7年11月）", "9 个月；afterGrad=work；没有足够月份展开见家长/一起存钱/毕业后规划；fast 仍判“两个人一起走”"),
]
add_table(["路径", "实际发生", "问题"], time_rows, [3.0, 8.2, 5.4], font_size=8.1,
          caption="表 0　恋爱时间线：完整版 / 快速版")

para("1.1　完整版为什么这么晚：遇见被大事件排在后面", style="Heading 2")
para(
    "romanceMeetEvent() 只允许第 2 年之后的 3/4/9/10 月；但它在 buildEvent() 里排在 high 组之后。"
    "这四个月恰好常被开学采购/秋季开学、清明/秋游、focus 等占用；真正被空出来，要等第 5 年 CAMPUS_KEYS 屏蔽掉校园大事件之后。"
    "这就是两个完整版样本第一次都落在 m48（第5年9月）的结构性原因，而不是单纯的运气。"
)
para(
    "pursued 被追求在 romanceEventFor() 中排在 high 之前，但它要求社交 ≥ 6、按 12% 概率触发；相对而言是可遇不可求的补充。"
    "所以当前机制下，“大多数玩家会到高年级才遇见”并不是错觉。",
    size=9.4, color=MUTED,
)

para("1.2　一个更硬的问题：暧昧会被卡住", style="Heading 2")
para(
    "crush-confess 的条件是暧昧开始后的 m+1 到 m+3；如果这 3 个月被其它大事件占掉，就不会再补。完整版 A 正是这样："
    "第6年9月遇见，m61 读研课题、m62 双十一、m63 危机依次占位，结局时仍是 crush；romanceEpilogue 仍写“还在暧昧里”，"
    "但玩家已经无法再推进这段关系。"
)
para(
    "这个问题比“时间晚”更直接：玩家明明连续两次遇见了同一个人，也点了积极选项，最后却被系统留在暧昧里。建议把 crush-confess 做成带兜底的 deadline 事件，"
    "或者当 m > since+3 时强制在最近一个非大事件月补一次，绝不能把 stage=crush 挂到结局。",
    size=9.4, color=MUTED,
)

para("1.3　快速版把恋爱压到最后一截", style="Heading 2")
para(
    "FAST_NODES 里与恋爱相关的两个节点是 m72（有人先开口）和 m74（要不要说开），都在第 7 年；"
    "快速版没有早期遇见/暧昧节点。测试直达·恋爱优先当前关系也从 m74 开始。"
    "对快速版用户，这几乎等于“看结局前才发对象”，之后没有空间展开见家长、一起存钱、毕业后去哪；"
    "fastNote 却会把结局和完整版同等呈现，玩家会误以为“恋爱线就是这样”。"
)

doc.add_heading("2　对象选择：现在选的是“类型”，不是“人”", level=1)
para(
    "角色池 5 人（小白/小青/小金/小蓝/小紫），每人 3 个故事；人物本身有场景、traits、moneyView、minefield、家庭背景，素材是够的。"
    "问题在入口：玩家在遇见之前看不到候选，也没有选择动作。"
)
bullet("meet 的 5 个选项是 talk / contact / pass / notalk / never；没有“选这个人/换一个/看看别人”。")
bullet("pursued 只有 yes / no；候选由 pickRomanceChar 或_random_ 从尚未遇见的人里抽，玩家只能接/不接。")
bullet("pickRomanceChar 按 focus（图书馆/社团/兼职/旅行）、最高属性、预算决定候选；这些影响既不显示，也不保证遇见对应的人。")
bullet("focus 是唯一能让玩家主动影响“遇见谁”的入口，但它叫“这学期你更常去哪”，界面没有说明它会影响对象；而且 pursued 直接随机，能绕过 focus。")
bullet("meet 第一次就能选“大学里不谈恋爱”，会写入永久 noRomance；玩家可能只是想拒绝眼前这个人，却把整条恋爱线关了。")
para(
    "所以“对象几乎不能自己选择”基本属实：玩家能选性别偏好，也能通过 focus 做一次隐性筛选，但不能在遇见时明确挑人。"
    "如果设计目标就是“相遇是偶然的”，也需要在 UI 上体现这种偶然，而不是让玩家以为自己在选。",
    size=9.4, color=MUTED,
)

doc.add_heading("3　“生硬”和“AI 味”具体在哪", level=1)
para("先说明：角色本身的 3 个故事、intro、lines 写得比通用事件好；问题主要出在通用连接事件和定时触发。")
lang_rows = [
    ("meet", "标题永远是“有个人挺有意思”；文本等于 intro + 一句 lines；玩家只有回应，没有选择对象。", "像一个随机介绍卡，不像一次相遇。"),
    ("pursued", "“加了你微信，第一句是：「在吗。」”", "五个人都用同一句模板；《在吗》是典型的泛化开场。"),
    ("love-mine", "“你顺口说了一句。TA没接话，低头看手机。TA最在意的，是……”", "最关键的那一句“你说错了什么”没有写出来；冲突只剩说明，没有场景。"),
    ("love-friction", "“为了很碎的事吵了一架。你发现TA花钱的样子，跟你想的不一样。”", "“很碎的事”没有具体内容；玩家不知道自己在为什么吵，也无法判断选项。"),
    ("love-distance", "“一个要考研，一个要工作。”", "没有读玩家 afterGrad / 对方计划；玩家明明选了读研，事件仍用固定二分叙事。"),
    ("love-future", "“TA说：「我想留在这座城市。」你说：「我想回去。」”", "玩家的“我想回去”不是此前做过的选择；四选项里还有“gap”这种英文词。"),
    ("love-parents", "“TA说：我妈想见见你。你查了一下：高铁往返 420，礼物 500 起。”", "见家长的情绪被压缩成查价；像财务事件而不是关系事件。"),
]
add_table(["事件", "玩家读到的", "生硬点"], lang_rows, [2.6, 8.3, 5.7], font_size=8.1,
          caption="表 1　通用恋爱事件的“模板感”")

para("3.1　结构比遣词更像 AI", style="Heading 2")
para(
    "人物故事（如 xb-2 便利店工牌、xj-1 连一瓶水都记、xz-2 退礼物）都有具体动作和物件；通用事件却大量使用“TA… / 你… / 好评 +2 / 分歧 +1”的三段式。"
    "每次都像同一道题：TA 说一句，你选支持/算账/回避，然后好感 ±。"
)
para(
    "再加上时间触发非常固定：好感事件在 +3 个月（love-friction）、+8~11 个月（love-distance）、+12 个月（love-future）；"
    "_year>=5_ 的 3 月/10 月还有 love-save / love-parents；这些事件不是从前面累积的选择长出来，而是日历到了就出现。"
    "所以玩家会觉得“情节生硬”：冲突不是发生的，是被排班的。",
    size=9.4, color=MUTED,
)

doc.add_heading("4　修改建议", level=1)

para("4.1　时间：先解决入口，再谈篇幅", style="Heading 2")
rec_rows = [
    ("P0", "让 meet 有机会早出现", "把 romanceMeetEvent 移到 high 之前（或给它保留一个不被 newterm/newterm2/清明/秋游/focus 占用 的“遇见”槽位）；第 2 年就应有稳定机会，而不是等到第 5 年校园大事件被屏蔽才出现。"),
    ("P0", "增加保底/保底计量", "如果到第 2 年末仍无遇见，强制一个遇见/被追求；如果到第 3 年末仍无稳定关系，至少给一次明确的说开机会。不要只靠 18%×4 个月×随机。"),
    ("P0", "crush 必须有出口", "crush-confess 的 m+1~m+3 窗口被大事件挤掉时，要在下一个空月补一次；或者把窗口延长到 6 个月；结局前禁止 stage=crush。"),
    ("P0", "快速版加早期恋爱节点", "不要只把恋爱放在 m72/m74。至少增加第 2/3 年的遇见/说开节点；恋爱优先应该比均衡更早遇到，而不是等到第 7 年。"),
    ("P1", "毕业抉择要赶得上", "如果关系在 m45 后才开始，love-graduation 就永远错过；早期遇见/恋爱节点要保证大多数玩家能在第 4 年 6 月前进入 dating，或为晚开始提供替代的毕业对话。"),
]
add_table(["级别", "建议", "做法"], rec_rows, [1.1, 4.4, 11.3], font_size=8.2,
          caption="表 2　时间与可达性修改")

para("4.2　选择：把“对象是谁”变成玩家动作", style="Heading 2")
bullet("遇见时给 2 张候选卡（例如图书馆遇小白/小金），显示 name、scene、traits、moneyView，让玩家选“主动认识哪一个”；随机只决定候选组合，不决定最终对象。")
bullet("或者保留随机遇见，但选项改成“想认识/先加微信/换一个/这学期想一个人”；把“大学里不谈恋爱”移到身份页或二次确认，不要在一次拒绝里永久关闭。")
bullet("pursued 显示“是谁”的卡片，让玩家能选“想聊聊/先当朋友/婉拒”；不要只有一个“在吗”然后 yes/no。")
bullet("focus 的影响要显性化：在 focus 选项上写“图书馆更容易遇到安静的人”等，并在遇见前显示候选；不要让玩家靠源码猜。")
bullet("把 5 位角色做成可见的“遇见簿/人物卡”；不需要一上来全显示，至少在第一次遇见时让玩家知道有不同的人。")

para("4.3　写作：从“事件说明”改成“具体场景”", style="Heading 2")
bullet("love-mine：把“你顺口说了一句”改成玩家实际说出的台词，或者让玩家选择“说哪句”；再根据 minefield 写 TA 的反应。")
bullet("love-friction：写一个具体的钱观冲突（例：32 块奶茶 TA 坚持 AA、你觉得被算得太清），再给“聊开/顺着/冷战”三种反应；不要“很碎的事”。")
bullet("love-distance：读取 player.afterGrad 与对方计划，分支写成“你要读研，TA 想工作”“你们都工作，但一个想留南京、一个想回家”；不要让所有人都变成“一个考研一个工作”。")
bullet("love-future：不要把“我想回去”写成既定台词；把这句变成玩家的选择或至少中性叙述“TA 想留，你还没想好”；删掉“gap”或改成“先各自缓一年”。")
bullet("love-parents：保留费用，但加一个具体家庭细节/动作（例如 TA 妈妈准备了什么、TA 在车站的犹豫），不要用“你查了一下”一句带过。")
bullet("pursued：按角色写不同的第一句；小白的书、小金的复习表、小蓝的社群、小紫的兼职，而不是五个都“在吗”。")
bullet("meet：标题不要永远“有个人挺有意思”；用 pick.scene / 具体动作做标题；配合选择对象。")
bullet("减少“每个选项都是 +2/-1”的洁净题：加入“不知道/没想好/先沉默/看情况”等选项，让反应有中间态。")
bullet("把 `TA` 还原成 `他/她` 或名字；单人场景少用泛化代词。")

para("4.4　节奏：让事件从关系生长，而不是从日历生长", style="Heading 2")
bullet("love-distance（+8）与 love-future（+12）都在谈“以后”，连续 3 个月出现两次；合并成一个“以后”事件，或拉开到 6 个月以上。")
bullet("love-parents 的 year>=5、10 月与 since>=12 要同时满足；如果关系开始晚，不要硬塞见家长；按剩余月份决定是否显示/改用简短对话。")
bullet("money-rent 在关系约 6 个月就可以出现“一起租房”；可与 love-distance / 家长事件错开，避免毕业后半年内连续做三项重大决定。")
bullet("快速版的关系从 m74 开始，只有 9 个月；如果无法提前，就应该把最后 9 个月做成一个“压缩版恋爱结局”，而不是突然从暧昧跳到“两个人一起走”。")

doc.add_heading("5　结论", level=1)
para(
    "恋爱线的素材并不差：5 个角色、15 个故事、角色化的 moneyView/traits/minefield 都在；"
    "真正的问题是入口太晚、候选不可见、通用事件太模板、以及 crush 会卡住。"
    "先把“遇见时间/对象选择/crush 兜底/快速版早期节点”修掉，再替换 love-mine、love-friction、love-distance、love-future、pursued 这几段通用文案，体感会比继续加事件明显得多。"
)
para(
    "建议验收指标：① 至少 80% 的局在第 3 年末前遇见；② 至少 60% 的局在第 4 年 6 月前进入 dating；③ 结局时 stage=crush 的占比为 0；"
    "④ 快速版 8 个关键节点里至少有 1 个早于第 4 年；⑤ 玩家能在遇见时明确选择对象或换一个。",
    size=9.4, color=MUTED,
)

doc.add_heading("6　边界", level=1)
bullet("完整版为 2 局 84 月自动跑测（生日 3 / 5），不是 2 次真人逐月点击；快速版关键节点用真实 UI 推进，测试直达用真实按钮。")
bullet("没有穷举全部 5 个角色 × 全部生日 × 5 种快速倾向；恋爱线结论基于重复出现的时间结构与代码路径。")
bullet("没有做真机/触摸/读屏复核；文本评价是测试者视角，不是作者意图判断。")
doc.save(OUT)
print(OUT)
