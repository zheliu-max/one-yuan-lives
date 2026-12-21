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
OUT = WORKSPACE / "一块钱的两万种人生_v105_快速体验版测试报告.docx"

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
hr = hp.add_run("一块钱的两万种人生  ·  v105 快速体验版测试")
set_run_font(hr, "等线", 8.2, color=MUTED)
fp = section.footer.paragraphs[0]; fp.alignment = WD_ALIGN_PARAGRAPH.CENTER
fr = fp.add_run("第 "); set_run_font(fr, "等线", 8.2, color=MUTED)
add_page_field(fp, "PAGE")
fr2 = fp.add_run(" 页  ·  共 "); set_run_font(fr2, "等线", 8.2, color=MUTED)
add_page_field(fp, "NUMPAGES")
fr3 = fp.add_run(" 页"); set_run_font(fr3, "等线", 8.2, color=MUTED)

p = doc.add_paragraph(); p.paragraph_format.space_before = Pt(18); p.paragraph_format.space_after = Pt(4)
r = p.add_run("AI 创客大赛 · 数字内容与创意表达类  /  快速体验版测试")
set_run_font(r, "等线", 9.5, color=MUTED)
p = doc.add_paragraph(); p.paragraph_format.space_before = Pt(10); p.paragraph_format.space_after = Pt(2)
r = p.add_run("一块钱"); set_run_font(r, "微软雅黑", 30, bold=True, color=INK)
p = doc.add_paragraph(); p.paragraph_format.space_before = Pt(0); p.paragraph_format.space_after = Pt(7)
r = p.add_run("的两万种人生"); set_run_font(r, "微软雅黑", 30, bold=True, color=AMBER)
p = doc.add_paragraph(); p.paragraph_format.space_before = Pt(4); p.paragraph_format.space_after = Pt(4)
r = p.add_run("v105 快速体验版测试报告"); set_run_font(r, "微软雅黑", 16, bold=True, color=INK)
p = doc.add_paragraph(); p.paragraph_format.space_after = Pt(12)
r = p.add_run("约 8 个关键节点 · 5 种倾向 · 关键节点 / 测试直达两条路径")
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
qr = qp.add_run("「快速版不是把游戏压扁，\n是把 84 个月里最值得停下的几次留给你。」")
set_run_font(qr, "微软雅黑", 13.2, bold=True, color="F4E7D2")
qp2 = qc.add_paragraph(); qp2.paragraph_format.space_after = Pt(0)
qr2 = qp2.add_run("快速体验版 · 实际入口与全流程")
set_run_font(qr2, "等线", 8.5, color="BFAE96")
doc.add_paragraph().paragraph_format.space_after = Pt(4)

meta_rows = [
    ("测试对象", "https://one-yuan-lives.poteto.best  ·  v105（app.js?v=105）"),
    ("测试范围", "封面快速入口 / 5 种倾向 / 8 个关键节点 / 首个分配器 / 自动月份 / 测试直达 / 结局 / 海报与 9:16 / 退出快速版"),
    ("方式", "真实 UI 点击 + 调试接口读取；关键节点用界面推进，测试直达另用 UI 按钮与接口各跑一遍"),
    ("结论", "快速版入口、节点、自动安排、直达结局、海报与 9:16 均可走通；主要问题是揭示页仍写“两次选择”"),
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
r = p.add_run("本报告不修改线上或本地游戏逻辑；结论来自 v105 真实页面、真实按钮和本地截图。")
set_run_font(r, "等线", 8.6, italic=True, color=MUTED)
doc.add_page_break()

doc.add_heading("摘要", level=1)
para(
    "快速版是能用的。封面入口打开弹窗；5 个倾向可选；开始后先停在开学采购，首个节点保留完整分配器；"
    "此后按“继续 →”自动跳到下一个节点，最后进入三十年三线与结局；测试直达则全自动 84 个月，约 0.7–1.2 秒到结局。"
)
para(
    "本轮走了两条路径：①真实点击“开始快速体验·均衡”，手动选择 8 个关键节点并推进到结局；"
    "②真实点“测试直达”并用接口跑完 5 种倾向。两条路径都能生成结局、海报和 9:16 竖版；退出快速版也能回到封面。"
)
callout(
    "结论",
    "快速版的机制是成立的，关键节点也没有卡死。唯一明显的体验 bug 是：在 8 个关键节点之后，揭示页仍写“你做了两次选择”。"
)

doc.add_heading("1　关键节点路径", level=1)
para(
    "按真实界面从第 1 个节点推进：开学采购 → 这学期常去哪 → 手机 → 电脑 → 实习提前批 → 毕业前的岔路 → "
    "有人先开口 → 要不要说开。第 6 个节点选择“读研”后，毕业去向节点被 afterGrad 已填充分支跳过，因此实际停在 8 个关键节点；"
    "页面写“约 8 个”，与实际一致。"
)
node_rows = [
    ("1", "第 1 年 9 月", "开学采购", "完整分配器：事件选二手教材后，手动把 340 元分进钱袋"),
    ("2", "第 1 年 10 月", "这学期常去哪", "选图书馆；其余月份自动按均衡安排"),
    ("3", "第 2 年 10 月", "手机不太行了", "自动倾向选择二手手机；继续"),
    ("4", "第 3 年 3 月", "电脑跑不动了", "自动倾向选择；继续"),
    ("5", "第 3 年 5 月", "实习提前批", "自动倾向继续"),
    ("6", "第 4 年 6 月", "毕业前的岔路", "选择读研；写入 afterGrad=grad"),
    ("7", "第 7 年 9 月", "有人先开口", "选择 pursue；关系线开始"),
    ("8", "第 7 年 11 月", "要不要说开", "选择 confess；进入长线"),
]
add_table(["节点", "月份", "事件", "实际操作 / 结果"], node_rows, [1.2, 2.3, 4.1, 8.9], font_size=8.2,
          caption="表 0　8 个关键节点的实测路径")
para(
    "关键节点之后的流程也通了：第 8 个节点后到“长线 · 三十年三线”，点“看结局 →”进入揭示页，再点“看看这三个人”进入结局。"
    "结局为“两个人一起往上走”，fastNote 显示“关键节点版：其余月份自动安排”，海报页 fastNote 显示“关键节点 8 个 · 倾向均衡”；"
    "9:16 竖版也生成成功。",
    size=9.4, color=MUTED,
)

doc.add_heading("2　测试直达：5 种倾向", level=1)
para(
    "测试直达不走关键节点，84 个月全自动。真实 UI 按钮与接口都可用；各倾向均能到达结局，没有卡住或未捕获异常。"
    "用时约 0.7–1.2 秒，比弹窗写的“约 20 秒”快很多。"
)
strategy_rows = [
    ("均衡", "两个人一起往上走", "学业 7.2 / 社交 10 / 经历 10 / 身体 3.1", "0.75 秒"),
    ("学业优先", "两个人一起往上走", "学业 10 / 社交 3 / 经历 10 / 身体 4.4", "0.70 秒"),
    ("恋爱优先", "两个人一起走", "学业 0.7 / 社交 10 / 经历 10 / 身体 3.5", "1.19 秒"),
    ("体验优先", "两个人一起走", "学业 1.5 / 社交 10 / 经历 10 / 身体 2.3", "1.04 秒"),
    ("省钱优先", "一直在路上", "学业 8.8 / 社交 0 / 经历 9 / 身体 10", "1.16 秒"),
]
add_table(["倾向", "结局", "终局四维", "用时"], strategy_rows, [2.8, 4.4, 7.1, 2.0], font_size=8.2,
          caption="表 1　测试直达：5 种倾向全部到达结局")
para(
    "5 种倾向都显示 fastNote：测试直达 · 84 个月按倾向全自动；海报页 fastNote 也正确。"
    "“学业优先”仍会因恋爱线合并成“两个人一起往上走”，这是结局判定优先级，不是快速版独有。",
    size=9.2, color=MUTED,
)

doc.add_heading("3　问题", level=1)
para("3.1　揭示页还写“你做了两次选择”", style="Heading 2")
para(
    "快速版走了 8 个关键节点，揭示页的固定文案却是“刚才这几分钟，你做了两次选择。”"
    "这不是测错：reveal 屏是静态文案，快速版没有改；而 fastNote 同时显示 8 个关键节点，前后直接矛盾。"
    "新玩家会以为只有两次关键决定，或以为自己的选择被合并了。"
)
para(
    "建议：快速版把文案改成“你做了 8 次关键选择”/“几次关键选择”，或直接从 state.fast.nodesSeen 生成；"
    "完整版如果有 84 次月度决策，也建议核对这句话是否一直成立。",
    size=9.4, color=MUTED,
)

para("3.2　省钱直达：终局现金 -3,730、负债 0", style="Heading 2")
para(
    "测试直达的“省钱优先”稳定得到“一直在路上”，但 fastInfo 的终局 cash 为 -3,730，debt 为 0。"
    "这不是只出现在调试接口：测试直达按钮走的是同一条 fastDirect 路径。"
    "需要确认这是允许的临时负现金，还是自动借还/自动安排下的账目漏洞；如果是玩家可见的账单，应优先修。"
)
para(
    "同一轮均衡/学业/恋爱/体验四组终局现金均为正；“省钱优先”的异常更值得检查 fastPlan × 事件自动选择的组合。",
    size=9.4, color=MUTED,
)

para("3.3　其他小项", style="Heading 2")
bullet("节点表有 9 个 m（含 m47 毕业去向），在回调路径下 m47 因 afterGrad 已被第 6 节点写入而跳过，实际停 8 个。弹窗写“约 8 个”是准确的；如果走向没有 callback-path，可能停 9 个，建议文案写“8–9 个”。")
bullet("快速版默认身份为“女生 · 11 月 · 大一 · 经管 · 2500 · 每天 10”，弹窗写清了主要项；habit=3 没有写入弹窗。当前不影响流程。")
bullet("快速版进入后会清空挑战模式；如果玩家先在封面选了挑战再点快速体验，建议弹窗提前说明“快速版使用默认档案、不带挑战”。")
bullet("fastInfo 在关键节点路径结束后 slider 为 0（已切到长线模式）；这是内部状态，不影响结局和海报，但调试/分享读取时要知道。")

doc.add_heading("4　快速版做对了什么", level=1)
bullet("入口清晰：封面“快速体验版 · 约 4 分钟”带副标题“约 8 个关键节点 · 其余月份自动安排 · 结局/海报不变”；弹窗把默认档案和倾向说清楚。")
bullet("首个节点真的是完整分配器：事件后 340 元可手动分配；第 2 个节点起改为自动按倾向安排，符合“只停关键节点”的承诺。")
bullet("5 个倾向可选，状态栏实时显示“倾向 · 学业优先”等；节点进度、月份、退出入口都在顶部。")
bullet("节点顺序能跑通：开学、focus、手机、电脑、实习、毕业岔路、恋爱两次；毕业去向会按 afterGrad 是否已填写自动跳过，避免重复问。")
bullet("测试直达很快，约 0.7–1.2 秒；结局、海报、9:16 竖版、fastNote 都正常。")
bullet("退出快速版会重置回封面；没有发现卡在弹窗或无法继续。")

doc.add_heading("5　建议", level=1)
rec_rows = [
    ("P1", "修揭示页文案", "快速版用 fast.nodesSeen 生成“8 次关键选择”；完整版核对“两次选择”是否还成立。"),
    ("P2", "查省钱直达现金", "复现 fastDirect('save') 的 cash=-3,730/debt=0；确认是允许状态还是自动借还漏洞。"),
    ("P3", "节点数文案", "弹窗“约8个”改为“8–9个”，或在 FAST_NODES 实际可达数上取；当前 8 个可接受。"),
    ("P3", "挑战/默认档案说明", "封面已选挑战再进入快速版时，在弹窗/顶部说明快速版会清空挑战并使用默认档案。"),
]
add_table(["级别", "建议", "做法"], rec_rows, [1.1, 4.0, 11.6], font_size=8.5, caption="表 2　快速版后续建议")

doc.add_heading("6　边界", level=1)
bullet("本轮没有测“走完整版”按钮，也没有测快速版分享链接；只测了快速版入口、开始、8 个节点、自动月份、结局、海报、9:16、测试直达、退出。")
bullet("测试直达 5 种倾向各跑一遍；节点版只跑了“均衡”一条，未逐一穷举 5 种倾向的节点选择。")
bullet("关键节点路径的推进由页面上可点击的按钮 + 读取状态组成；没有做真机/触摸/读屏和 4 分钟计时。")
doc.save(OUT)
print(OUT)
