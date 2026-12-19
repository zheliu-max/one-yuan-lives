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
OUT = WORKSPACE / "一块钱的两万种人生_v101_结局与AI海报体验评审.docx"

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
hr = hp.add_run("一块钱的两万种人生  ·  v101 结局与 AI 海报体验评审")
set_run_font(hr, "等线", 8.2, color=MUTED)
fp = section.footer.paragraphs[0]; fp.alignment = WD_ALIGN_PARAGRAPH.CENTER
fr = fp.add_run("第 "); set_run_font(fr, "等线", 8.2, color=MUTED)
add_page_field(fp, "PAGE")
fr2 = fp.add_run(" 页  ·  共 "); set_run_font(fr2, "等线", 8.2, color=MUTED)
add_page_field(fp, "NUMPAGES")
fr3 = fp.add_run(" 页"); set_run_font(fr3, "等线", 8.2, color=MUTED)

# Cover
p = doc.add_paragraph(); p.paragraph_format.space_before = Pt(18); p.paragraph_format.space_after = Pt(4)
r = p.add_run("AI 创客大赛 · 数字内容与创意表达类  /  结局与记忆海报评审")
set_run_font(r, "等线", 9.5, color=MUTED)
p = doc.add_paragraph(); p.paragraph_format.space_before = Pt(10); p.paragraph_format.space_after = Pt(2)
r = p.add_run("一块钱"); set_run_font(r, "微软雅黑", 30, bold=True, color=INK)
p = doc.add_paragraph(); p.paragraph_format.space_before = Pt(0); p.paragraph_format.space_after = Pt(7)
r = p.add_run("的两万种人生"); set_run_font(r, "微软雅黑", 30, bold=True, color=AMBER)
p = doc.add_paragraph(); p.paragraph_format.space_before = Pt(4); p.paragraph_format.space_after = Pt(4)
r = p.add_run("v101 结局与 AI 海报体验评审"); set_run_font(r, "微软雅黑", 16, bold=True, color=INK)
p = doc.add_paragraph(); p.paragraph_format.space_after = Pt(12)
r = p.add_run("17 个结局全测 · 2 张海报对照 · 新玩家视角")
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
qr = qp.add_run("「结局写得越来越具体；\n海报还停在一张漂亮的账单上。」")
set_run_font(qr, "微软雅黑", 13.2, bold=True, color="F4E7D2")
qp2 = qc.add_paragraph(); qp2.paragraph_format.space_after = Pt(0)
qr2 = qp2.add_run("结局文本 / 海报 / 新玩家理解")
set_run_font(qr2, "等线", 8.5, color="BFAE96")
doc.add_paragraph().paragraph_format.space_after = Pt(4)

meta_rows = [
    ("测试对象", "线上 v101（app.js?v=101）；当前时间 2026-12-19"),
    ("测试范围", "17 个结局逐一出结果；结局页；纪念海报（当前无 AI 生成画面/文案，纯 Canvas 排版）"),
    ("方法", "无头 Edge + 调试接口，逐结局构造状态、读取标签/标题/后续文本，并导出海报 PNG；另做真实 UI 截图"),
    ("结论", "17 个结局全部可渲染；结局文字可用；新玩家主要在“第8年/大一/其他城市/海报无结局/15块”处卡住"),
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
r = p.add_run("本报告不修改线上或本地游戏逻辑；所有截图来自 v101 本地镜像，行为与线上 v101 一致。")
set_run_font(r, "等线", 8.6, italic=True, color=MUTED)
doc.add_page_break()

doc.add_heading("摘要", level=1)
para(
    "17 个结局全部跑通：延期毕业、身体红灯、两个人一起往上走、保研（带人脉）、保研、六级这一关、考研上岸、"
    "两个人一起走、先异地、谈过但没走到最后、一直在路上、直接工作、第一桶金、人脉很厚、一个人也很好、独行的四年、普通地毕业。"
    "每个结局的标签、标题、十年后文本、关系/朋友附注都能正常生成；没有出现空卡或白屏。"
)
para(
    "结局文本本身有内容：分支标题具体，结尾有“十年后”，也有反事实卡片；这些比“你成功了/失败了”好得多。"
    "真正会让新玩家卡住的，是三层“对不上”：时间对不上（七年的账本显示第8年）、身份对不上（其他城市变南京、开学大一被当成结局档案）、"
    "海报对不上（海报不写结局、固定写15块、最后一句还被裁掉）。"
)
callout(
    "结论",
    "结局是“可读的”，海报是“好看的”，但两者还没有成为一件事：结局页先讲三十年三笔钱，结局卡在情感年表下面；"
    "海报又回到同一张财务表，既没有“我走成了谁”，也没有 AI 视觉。"
)
para("最优先修的六件事", style="Heading 2")
rows = [
    ("P0", "七年账本显示第8年", "最终月 #monthBadge 实测“第 8 年 · 8 月”；情感年表出现“第8年3月”；“第7年”进度条与“84个月”不一致。"),
    ("P0", "档案把“其他城市”写成南京", "选“其他城市·艺术·大四”时，结局 later 实际输出“档案：南京 · 艺术 · 大四”；海报身份却是“其他城市 · 大四”。"),
    ("P0", "结局档案用开学年级", "开学大一，结局却显示“档案：… · 大一”；大四开局显示“大四”。玩家会问“我到底毕业没毕业？”"),
    ("P0", "海报没有结局", "renderReport() 只读 reportRows()；不读 endingId/人生走向。两个结局只要金额/关系相同，海报会相同。"),
    ("P1", "海报金句硬编码 15", "“每天随手花掉”选 5 元，海报仍写“把 15 块换了个地方放”；第二句“剩下的，时间替你做了”因排版溢出没有画出来。"),
    ("P1", "结局页主角位置", "点“看结局”第一屏是“同一笔钱，三十年，三条路”；真正的人生走向卡在情感年表之后。新玩家容易把财务三线误认为结局。"),
]
add_table(["级别", "问题", "玩家会看到什么"], rows, [1.2, 4.9, 10.5], font_size=8.5,
          caption="表 0　结局与海报最优先的六件事")

doc.add_heading("1　结局全测", level=1)
para(
    "把 17 个结局逐个构造为可达状态，调用结局页并读取 #lifeTag、#lifeTitle、#lifeLater。"
    "结果 17/17 渲染成功，标签与状态码一一对应，17 个结局文本均能显示；没有发现空白结局或异常。"
)
para(
    "同时确认：结局的“十年后”现在会追加一段 later：身份档案、恋爱关系、朋友近况、恋爱花销。信息更完整，但都在同一段里，"
    "读起来像“十年后→档案→关系→朋友→恋爱花销”的连续流水，而不是分节；这也是新玩家会觉得“这些东西为什么混在一起”的来源。",
    size=9.5, color=MUTED,
)

doc.add_heading("2　新玩家会卡在哪", level=1)
para("下面这些问题是我以第一次玩的人视角，真实看到画面时会产生的疑问：", size=10.2)
q_rows = [
    ("我选了七年，为什么显示第8年？", "最终月显示“第 8 年 · 8 月”，但页面同时写“7 年 / 84 个月”；情感年表还有“第8年3月”。"),
    ("结局为什么写“大一”？", "开学选了大一，七年后的人生走向卡里追加“档案：… · 大一”；选大四则追加“大四”。"),
    ("我明明选了其他城市，怎么档案是南京？", "v101 的 __identityArchText() 只区分东南大学、南京其他高校，其余一律写成“南京”。"),
    ("我的结局呢？海报上没有。", "纪念海报只列身份/关系/生活费/五口袋/三十年三线，没有“保研/工作/恋爱/身体”等结局字样。"),
    ("我每天花5块，海报怎么写15块？", "cardQuote() 固定“15 块”，不读 state.amount；截图里同一张海报同时出现“每天随手花掉 5 元”和“15 块”。"),
    ("这句话怎么只有一半？", "海报只画了第一句；第二句“剩下的，时间替你做了”被 10 行数据和底部安全区挤出画布。"),
    ("“独行的四年”不是七年吗？", "结局标签仍叫“独行的四年”，但别处统一写“七年 / 84 个月”；这是旧名字。"),
]
add_table(["新玩家会问", "为什么会这样"], q_rows, [5.4, 11.2], font_size=8.6,
          caption="表 1　新玩家视角的疑问")
para(
    "这些不是“玩家没读懂复杂规则”，而是同一页里的数字/称谓互相矛盾，或者海报没有把玩家最关心的东西写上去。"
    "尤其“第8年”与“档案大一”会让人怀疑自己玩的到底是不是七年。",
    size=9.5, color=MUTED,
)

doc.add_heading("3　结局页：开头是钱，结局在后面", level=1)
para(
    "点“看结局”后，第一屏是“结局 · 三个人 / 同一笔钱，三十年，三条路”：实际、理想、从未省过。真正的人生走向卡在情感年表之后，"
    "并不在第一屏。对熟悉项目的人来说，这是“先看钱的后果，再看人生的后果”的设计；但对第一次玩的人，看到“结局”二字 + 三笔钱，"
    "很可能以为自己的结局就是“47.2万 / 63.9万 / 0元”，而不知道下面还有“保研/分手/身体红灯”的人生走向。"
)
para(
    "建议至少加一个顶部摘要或锚点：在“人性税”上方放一行“你的结局：保研（带着人脉）”，点击可跳到人生走向卡；"
    "或者把“人生走向”卡移到情感年表之前。这样“结局”和“三线”是两层信息，而不是让玩家自己找。",
    size=9.5,
)

doc.add_heading("4　海报美术评审", level=1)
para(
    "当前海报的优点很明确：米白纸感、赤陶色、宋体标题、很大的结论数字、细线分隔，和游戏里的“账本/时间”气质一致；"
    "720×1080 的竖版也适合直接保存。它不是一张难看的图。"
)
para(
    "但它更像一张“年度财务摘要”，不像“我的结局”：最醒目的信息是 4.7 万；10 行数据等权；没有任何一句“我走成了谁”；"
    "17 个结局共用同一套版式、颜色和金句；没有人物、场景、纪念物或 AI 画面。对“两万种人生”这个命题，玩家最想被记住的是选择，不是余额。"
)
add_picture(ASSETS / "poster_other_v101.png", 9.1,
            "图 1　当前纪念海报：身份写“其他城市”，但结局正文档案写“南京”；每天 5 元、金句仍写 15 块；第二句被裁掉；没有任何结局标签。")
para(
    "数据上也少了几项：标题说“五口袋”，但只列出钱袋/能力/经历，没有关系/应急；身份只有学校·年级，没有专业；"
    "这些都会让“我选的东西去哪了”变成新的疑问。",
    size=9.2, color=MUTED,
)

doc.add_heading("5　美工建议：把“海报”从账单变成结局", level=1)
para(
    "建议按“一句话、一个画面、三两笔钱、一个金句”的顺序重组，而不是在现有表格上继续加内容。"
)
add_table(["建议", "具体做法"], [
    ("① 结局当主角", "把结局标签和标题放在第一视觉层，例如“结局 · 保研（带着人脉）”＋“你去了另一座城市读研”；总金额降为第二层。现在“4.7万”抢走了全部叙事。"),
    ("② 给分支一个画面", "把 17 个结局归成 5–6 个视觉母题：学业（图书馆/实验室/通知书）、工作（通勤/工牌/远方）、恋爱（两张车票/出租屋/空椅子）、身体（病房/熄灯）、单身（一个人的房间/朋友局）、普通（普通出租屋/街口）。每张海报挑一个母题，用 AI 插画或者剪纸/丝网印刷风统一生成。"),
    ("③ 颜色分组", "现在是清一色米白+赤陶；可按结局家族换一组低饱和辅色，例如学业墨绿、工作靛蓝、恋爱珊瑚、身体暖红、单身灰蓝。保留米白纸底，避免像 17 张不同模板。"),
    ("④ 加“记忆碎片”", "从本局真实选择中抽 2–3 个高记忆事件（演唱会/旅行/朋友/恋爱/意外/社团），做成印章或小票，而不是只算钱；“两万种人生”的价值在路径，不在余额。"),
    ("⑤ 五口袋可视化", "把 10 行表格压成 5 个口袋的小柱/堆叠条或 5 个小圆点，再保留“30年实际/理想”两条线。“身份/关系/生活费”可以放到底部小字；当前 10 行等权太像报表。"),
    ("⑥ 金句必须动态", "cardQuote() 用 state.amount 生成，如“你当年只是把 {amount} 块换了个地方放。”；再根据 endingId 换第二句。AI 可以生成候选，但要保底模板；同时修排版，保证两行都能出现。"),
    ("⑦ AI 的位置", "如果它要叫“AI 海报”：让 AI 负责插画和候选金句，数字/结局/身份由程序排版；加“AI 插画”小标。当前 renderReport 是纯 Canvas，没有 AI 生成画面。预生成 17 张插画即可，不依赖运行时。"),
    ("⑧ 版式与分享", "保留 2:3 的 720×1080，另出 9:16 的 1080×1920 给手机故事；AI 图放在上 1/3，文字/数字留足安全区；缩小 10 行表格、放大结局与金句。"),
], [2.4, 14.2], font_size=8.4, caption="表 2　结局海报的美术方向")

doc.add_heading("6　建议的落地顺序", level=1)
rec_rows = [
    ("先把事实修对", "① monthParts/year 标签统一为学年口径，最终月应为“第7年8月”；② __identityArchText 把“其他城市”写回“其他城市”；③ 档案改为“起点：… · 大一（入学）”或显示终点；④ “独行的四年”改名。"),
    ("先让结局可读", "结局页顶部放“你的结局：…”，或把人生走向卡移到情感年表前；later 分成“十年后 / 关系 / 朋友 / 恋爱花销”几段，别连成一段。"),
    ("再把海报做成结局", "先加结局标签/标题，再修 quote 的 15 和两行裁切，再补身份/五口袋；最后接 AI 插画/金句。"),
    ("最后再谈 AI 视觉", "17 个结局先统一 5–6 个动效/插画母题；如果没时间做 17 张，至少先做 5 个家族加 1–2 个代表结局；别用 AI 直接生成文字数据。"),
]
add_table(["顺序", "建议"], rec_rows, [3.0, 13.6], font_size=8.5, caption="表 3　先修事实，再修版式，再做 AI")
para(
    "最省力的第一版：不改 AI 生成，只做三件事——修“第8年/其他城市/15块/两行裁切”，在海报里加“结局 + 起点→现在”，"
    "并把“人生走向”提到结局页顶部。这样即使暂时没有插画，玩家也会觉得“这是我的结局”，而不是“这是一张账单”。",
    size=9.5, color=MUTED,
)

doc.add_heading("7　复测边界", level=1)
bullet("17 个结局用状态构造覆盖；结局标签/标题/十年后文本均验证；不是 17 次自然长流程。")
bullet("海报测试覆盖 default（15元、东南大学）和 other（5元、其他城市）两组；并非 17 个结局各导出一张 PNG。")
bullet("没有做真机/触摸/不同微信/小红书压缩测试；AI 插画尚未接入。")
doc.save(OUT)
print(OUT)
