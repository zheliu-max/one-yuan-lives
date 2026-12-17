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
OUT = WORKSPACE / "一块钱的两万种人生_v97_玩家视角全流程测试报告.docx"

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
hr = hp.add_run("一块钱的两万种人生  ·  v97 玩家视角全流程测试报告")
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
r = p.add_run("AI 创客大赛 · 数字内容与创意表达类  /  全流程玩家体验测试")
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
r = p.add_run("v97 玩家视角全流程体验测试报告")
set_run_font(r, "微软雅黑", 16, bold=True, color=INK)

p = doc.add_paragraph()
p.paragraph_format.space_after = Pt(12)
r = p.add_run("102 局完整游玩 · 8,568 个月 · 80 个事件 / 298 种选项文本")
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
qr = qp.add_run("「功能都在，\n但有些选择，玩家既看不见，也接不上。」")
set_run_font(qr, "微软雅黑", 13.2, bold=True, color="F4E7D2")
qp2 = qc.add_paragraph()
qp2.paragraph_format.space_after = Pt(0)
qr2 = qp2.add_run("v97 全流程玩家体验审计")
set_run_font(qr2, "等线", 8.5, color="BFAE96")
doc.add_paragraph().paragraph_format.space_after = Pt(4)

meta_rows = [
    ("测试对象", "https://one-yuan-lives.poteto.best  ·  app.js?v=97，data/*.js?v=97"),
    ("依据文档", "《M1-M4改动说明与测试指引_v97.docx》；配套《…v96_验收复测报告.docx》"),
    ("测试日期", "2026-12-17（Asia/Shanghai）"),
    ("测试方式", "无头 Edge + CDP；真实 UI 点击 + 完整 84 月引擎跑测；42 局首轮 + 60 局种子化补跑；事件/选项目录审计"),
    ("覆盖范围", "身份、建档、五年账单、七学年事件、恋爱/朋友/挑战/意外、结局、分享；80 个事件键 / 112 个变体 / 354 个选项实例"),
    ("报告结论", "v97 小修已验证；游戏可玩、视觉与账单稳定；但时间线、可达性、身份承诺和若干选项语义需要优先修正"),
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
r = p.add_run("本报告未修改线上或线下游戏逻辑；所有结论来自 v97 的公开页面、调试接口、真实 UI 与本地镜像测试。")
set_run_font(r, "等线", 8.6, italic=True, color=MUTED)

doc.add_page_break()

# ---------------- SUMMARY ----------------
doc.add_heading("摘要", level=1)

para(
    "这次不是只验证 v97 的改动。v97 的借前共享确认确实已同步 5% 逾期/约 7%/月；其后按玩家视角完整跑了 102 局、"
    "8,568 个月：42 局首轮 + 60 局种子化补跑，覆盖 80 个事件键、112 个事件变体、354 个选项实例；"
    "按事件键/选项文案去重后是 298 种选项文本，其中 283 种在完整局中点到。全流程无未捕获 JS 异常。"
)
para(
    "游戏的好底子仍在：事件种类多、账本和借款主路径闭合、分享与低分样本可复现、挑战和成就体系完整，"
    "身份/建档/意外/分享的真实 UI 都能走通。问题已经不是“有没有功能”，而是“玩家能否看见、看懂、相信”。"
    "本轮发现的不是几个错别字，而是几处会改变玩家对整个七年故事理解的结构性问题。"
)

callout(
    "总体判断",
    "如果只修三处，先修：①毕业后三年仍在过大学生活、毕业去向又不进结局；②focus 事件把 4/10 月的普通事件全部挡住；"
    "③学校/专业/年级被说成“会影响后面每一次换算”，实际多数不生效。它们分别破坏时间线、内容可达性和玩家对系统的信任。",
)

para("最值得先看的八件事", style="Heading 2")
top_rows = [
    ("S1", "毕业后三年仍在上大学", "毕业去向 m47 选工作；m68 仍有“小组作业”，m69/m81 仍出现“毕业前的岔路”，m71/m83 仍有“实习工资到手”。七年账本的后三年没有切换到职场/读研/备考生活。"),
    ("S1", "毕业去向不进结局", "lifePathBase 不读取 afterGrad。直接状态测试：afterGrad=work，但高学业+六级通过时，结局仍是“保研（带着人脉）”。"),
    ("S1", "毕业恋爱抉择永远不触发", "love-graduation 的 when 写成 year===4 && m===6；year4 的 m 不可能为 6。102 局中 0 次出现；C2 的“毕业选先异地/分手”只能绕道其它分支。"),
    ("S1", "至少 8 张卡 / 24 个选项不可达", "focus 事件占用每年 4 月/10 月，先于普通事件；qingming、autumn、hiking、club、sports-meet、roommate-borrow、scholar-apply 被完全挡住；加上 love-graduation，共 8 张卡、24 个选项永远不出现。"),
    ("S1", "身份是“假承诺”", "学校、专业只显示不参与计算；年级的 yearsLeft 未使用，选大四/研究生仍从头走 84 个月；选“其他城市”仍反复出现南京博物院/南京南/紫金山。"),
    ("S2", "“全进钱袋”并不进钱袋", "压岁钱“一分不动，全存起来”和实习“全部存起来”点击后现金/钱袋都不变：选择只加学业和记忆；自动到账的钱仍在现金里。"),
    ("S2", "同一朋友有两套关系", "关系面板实测同时显示“小张 · 不错 2.5”和“小张 · 学姐·实习内推（亲近 4 · 信任 3）”；旧的 relations 与新的 friends 并存，事件一边写“关系”，一边写“亲近/信任”。"),
    ("S2", "男性室友会叫错名字", "男性玩家的小林名叫“小王”，而 localizeNames 把所有“小王”替换成 xw 的名字“小郭”；实测男性小林的生日事件键 friend-小王，标题却成了“小郭 过生日”。"),
]
add_table(["级别", "发现", "本轮证据 / 影响"], top_rows, [1.2, 4.2, 11.2],
          font_size=8.3, caption="表 0　本轮最值得先看的八件事")

para(
    "除此之外还有一串“玩家会当场皱眉”的问题：宿舍事件结尾悬着“宿管在群里发了通知”；双11 在现金不足时写“把页面关了”，"
    "下面却仍可买 500 元；恋爱故事 11 个变体全部附加同一句角色口头禅，选项也全是同一组“陪着/买东西/什么也没做”；"
    "缓慢相遇选项写成“0 元 · 关系 +”（数字缺失）；男性室友小王/小郭重名；室友和小王借出去的钱没有还款闭环；"
    "暑假同行提示“可能影响遇见谁”，但 COMPANIONS.romance 生成后从未被读取。详见 §3–§6。",
    size=9.6, color=MUTED,
)

doc.add_page_break()

# ---------------- METHOD ----------------
doc.add_heading("1　范围与方法", level=1)
env_rows = [
    ("线上版本", "app.js?v=97；data/prices.js?v=97、data/romance.js?v=97、data/achievements.js?v=97"),
    ("浏览器", "Microsoft Edge（headless=new）+ Chrome DevTools Protocol；1000×900，部分窄屏 390×844"),
    ("自动化", "42 局首轮随机/覆盖/角色策略 + 60 局种子化补跑；覆盖 80 个事件键、112 个变体、354 个选项实例"),
    ("真实 UI", "身份页、生活建档、事件卡、借钱弹窗、确认框、分享、结局页与关系面板均有真实点击；选项语义另做状态级核对"),
    ("调试", "__oyl / __sim / __probe 只在 ?debug=1 下挂载；本地镜像仅注入 __probe；未改游戏逻辑"),
    ("判读标准", "以“玩家看得见、能理解、能选到、结果和文案相符”为通过标准；不再只以代码存在或自动断言通过为准"),
]
add_table(["项目", "设置"], env_rows, [3.1, 13.5], font_size=9.0, caption="表 1　测试环境与方法")

para("本轮做了什么", style="Heading 2")
bullet("102 局完整 84 月跑测（42 首轮 + 60 补跑），记录每一局遇到的事件、选项、选择与结局；8,568 个月，0 次未捕获 JS 异常。")
bullet("事件/选项目录：从 EVENT_POOL、特殊日、意外、恋爱、朋友、阈值、角色事件抽取并核对；得到 85 个字面事件键，102 局中实际出现 80 个键、112 个变体。")
bullet("真实点击：首月采购/借款/共享确认、应急金确认、分享、零额度、身份与建档、关系面板；完整局以同一游戏引擎驱动。")
bullet("选项语义：对 354 个选项实例中的 283 个去重文本做了全流程点击；15 个稀有变体未在完整局点到，另做代码/文案核对；对“存钱、借钱、暑假同行、关系、毕业去向”做状态级验证。")
bullet("结尾/时间线：检查 afterGrad、lifePathBase、callback-path、love-graduation 与 7 年后续事件；对高学业+六级、单身、工作/读研等状态做函数级对照。")

para("覆盖边界", style="Heading 2")
bullet("42 局首轮：6 个策略（best / worst / cover / romance / single / random），4 种预算与挑战，12 个生日，3 种性别/4 种恋爱对象。")
bullet("60 局补跑：用首轮选项计数作为种子，专门优先未点击选项；新发现 dating-anniv 与 ch-xl-fam 两个变体，共 112 个变体。")
bullet("未完整覆盖：15 个稀有选项文本未在完整局点到；意外卡以确定性扫描定位并做代码核对（fraud/fail/phone 场景）；未做真机/读屏/价格双人复核。")
bullet("“全部选项”在本报告里分两层：A. 完整局点到过（283 种）；B. 代码中存在但玩家看不到的事件（至少 8 张卡/24 个选项）。B 不是测试缺口，而是本轮发现的可达性问题。")

para("本轮没有发现", style="Heading 2")
bullet("没有发现新的 JS 异常、白屏、分享断链或 1200 首月现金为负。")
bullet("v97 的借前共享确认与借款弹窗都已写明 2%+5% 逾期/约 7%/月，D9 回归通过。")
bullet("借款来源、还款、账单行、分享回放、低分样本、焦点/Esc/零额度仍与 v96 结论一致。")

doc.add_page_break()

# ---------------- 1 TIMELINE ----------------
doc.add_heading("2　时间线：毕业之后，游戏还在上大学", level=1)
para(
    "这是本轮最影响“七年故事”可信度的一组问题。玩家以为自己在打一份从大一到大四、再走向职场/读研/备考的账本；"
    "实际代码把毕业后三年当成“还有三年大学生活”，而 m47 的毕业去向只改变收入与固定支出，不进入结局。"
)

para("2.1　afterGrad 不参与结局", style="Heading 2")
para(
    "lifePathBase 只读取 stats、relations/friends、romance、certs/flags、exp、money 与 pocket total；没有读取 state.near.afterGrad。"
    "因此同一个结局算法可以同时输出“你选工作”与“你保研去了另一座城市”。"
)
para(
    "函数级复现：afterGrad=work、学业 9、社交 7、六级通过（flags.cet6=true）时，lifePathBase() 返回“保研（带着人脉）”；"
    "afterGrad=work、学业 9、六级未通过时返回“六级这一关”，同样没有看工作选择。",
    size=9.6, color=MUTED,
)
para(
    "玩家感受：毕业去向是主线大选择，却在最终结局里像没发生过；如果选了工作却被“保研”，会怀疑整局选择被重置。",
)

para("2.2　后三年仍在过大学", style="Heading 2")
para(
    "一个 2500 普通档的完整跑测中，m47（大四 7 月）选择工作；之后 m48–m83 仍出现：m68“小组作业没人牵头”、"
    "m69 与 m81“毕业前的岔路”、m71/m83“实习工资到手”、m75“班级聚餐”等。若中段没有被高优先事件占据，"
    "“毕业前的岔路”会在 year≥4 的每个 6 月重复出现。"
)
para(
    "代码依据：callback-path 的 when 是 year >= 4（不是 year===4/first-time），afterGrad 只在 afterGradPlan/monthlyAllowance 里改收入；"
    "没有在 year≥5 禁用“小组作业/开学采购/期末/社团/班级聚餐”等校园事件。",
    size=9.6, color=MUTED,
)
para(
    "这不是“多送几年大学生活”的彩蛋，而是时间线错位：玩家已经看到“毕业证拿到了”，下一屏却又“小组作业”；"
    "“毕业前的岔路”在毕业后两年仍反复出现。",
)

para("2.3　两个毕业选择互相打架", style="Heading 2")
para(
    "year4 的 6 月有 callback-path“毕业前的岔路”（争取保研 / 直接工作 / 先休息一学期），"
    "7 月又有 after-grad“毕业去向”（工作 / 读研 / 再考一年）。前者的选项只加学业/经历/身体，不写入 afterGrad 或 gradChoice；"
    "后者才写入 afterGrad，但又不进结局。玩家在一个月内做两次“以后做什么”的决定，第一次对后续几乎没有可追踪影响。"
)
para(
    "更麻烦的是选项语义不一致：6 月的“争取保研”对应 7 月的“读研”吗？“直接工作”与“工作”是什么关系？“先休息一学期”与“再考一年”呢？"
    "界面没有解释，玩家只能猜。",
)

para("2.4　毕业恋爱抉择永远没有出现", style="Heading 2")
para(
    "love-graduation 的 when 写成 `year === 4 && m === 6`。m 是 0–83 的月份索引，year4 对应 m36–47；m===6 只会在第 1 年，"
    "因此这个条件永远为假。102 局中 0 次出现；事件的两个文本分支（高好感/低好感）与三个选项（去同一个城市/先异地/分手）都不可见。"
)
para(
    "后果：C2 的“各回各家+高好感+毕业选先异地”和“毕业选分手”没有真实入口；结局只能借助 futureChoice、分手事件或旧逻辑，"
    "与指南 C2 描述的体验不一致。这是代码级 bug，不是人工未抽到。",
    size=9.6, color=MUTED,
)

para("2.5　年级/学校/专业是身份装饰", style="Heading 2")
para(
    "身份页写着“你的学校、年级、专业——会影响后面每一次换算”。实际：state.school 与 state.major 只在结果/海报/显示中使用；"
    "state.grade 只有选“研究生”时 monthlyAllowance 加 800，以及显示 label；GRADES.yearsLeft 完全未使用。"
)
bullet("选大四/研究生后，开始页仍写“七年账本”，第 1 年 9 月开始，仍然 84 个月；不会跳过年份/减少月数。")
bullet("选“其他城市”后，事件仍反复出现“南京博物院有特展”“南京南到家的高铁”“南京的春天”“紫金山”。")
bullet("选理工/文史/艺术等专业，除显示外不改变任何事件、数值、结局或可选项。")
para(
    "玩家可以把这理解为“先做身份设定，再看同一种故事”；但界面明确承诺会影响“每一次换算”，这个承诺没有兑付。",
)

doc.add_page_break()

# ---------------- 2 REACHABILITY ----------------
doc.add_heading("3　可达性：有些选项玩家永远选不到", level=1)
para(
    "“把所有选项跑一遍”遇到的最大阻碍不是选项没点到，而是有些事件卡永远不出现。102 局里 85 个字面事件键中有 18 个从未出现；"
    "其中至少 8 张卡、24 个选项可以被静态证明不可达。"
)

para("3.1　focus 事件占满每年 4 月/10 月", style="Heading 2")
para(
    "focusEventFor 在每学年 4 月/10 月返回一次“这学期，你更常去哪”（除非是玩家生日；但生日事件也会在普通事件池之前返回）。"
    "buildEvent 的顺序是：高优先大事件 → 窗口/大额/朋友/毕业/遇见 → focus → 角色/生日 → 普通事件池。"
    "因此 4/10 月的普通事件在 focus 这一层就被截住；11 月又固定被双十一高优先事件截住。"
)
focus_rows = [
    ("qingming", "4 月", "focus（生日月则生日事件）", "3"),
    ("autumn", "10 月", "focus（生日月则生日事件）", "3"),
    ("hiking", "4/10 月", "focus", "3"),
    ("club", "10 月", "focus", "3"),
    ("sports-meet", "10/11 月", "focus / 双十一", "3"),
    ("roommate-borrow", "4/11 月", "focus / 双十一", "3"),
    ("scholar-apply", "10/11 月", "focus / 双十一", "3"),
    ("love-graduation", "大四 6 月", "when 的 m===6 永远为假", "3"),
]
add_table(["事件键", "限定月份", "被谁挡住", "选项数"], focus_rows,
          [3.8, 2.5, 7.4, 1.5], font_size=8.7,
          caption="表 2　至少 8 张卡 / 24 个选项不可达")
para(
    "这说明“所有选项”在当前版本里并不是玩家能选的集合：focus 是每年两次的固定事件，普通事件池没有机会参与 4/10 月的竞争；"
    "双十一又固定占住 11 月。文档写的“事件多、重复感低”，在玩家端实际是“同一批事件反复出现，另一批永远不出现”。",
    size=9.6, color=MUTED,
)

para("3.2　还有 10 个字面键从未出现", style="Heading 2")
bullet("需要特定路径才能出现：fu-delay / fu-phone / fu-weak（意外余波）、money-warn / money-break（恋爱钱观分歧）、big-rent（大四租房）、th-exp-low（经历阈值）、scholar / callback-warn / xw-talk。")
bullet("这些不等于都不可达；但在 102 局里它们没有出现，玩家也看不到对应选项。若要做“全选项验收”，应补可达性测试，而不是只做选项点击。")
para(
    "本轮确认的不可达里，roommate-borrow 的文案还写着“下个月还”；scholar-apply 的“花一晚写满”实际隐藏 +3,000；"
    "这些内容即使将来恢复可达，也需要先修语义。",
)

doc.add_page_break()

# ---------------- 3 MONEY ----------------
doc.add_heading("4　选项语义：数字和文案对不上", level=1)
para(
    "这类问题最容易让玩家觉得“游戏在骗我”：选项写着存钱/可能拿钱/借钱，实际结果不是那样。以下都是真实按钮点击后的状态对比。"
)

para("4.1　“全进钱袋”没有进钱袋", style="Heading 2")
para(
    "压岁钱：事件前现金 2,110、钱袋 2,680；选择“一分不动，全存起来”（sub：0 元 · 全进钱袋）后，现金仍 2,110、钱袋仍 2,680。"
    "实习：事件前现金 4,920、钱袋 5,380；选择“全部存起来”（sub：0 元 · 全进钱袋）后，两者都不变。"
)
para(
    "自动入账的 2,000/3,000 确实已经进入现金，但“存起来”这个动作没有把现金转进钱袋；选项只加了学业/记忆。"
    "玩家如果没在下方分配器里手动再分配，就会看见“全进钱袋”与钱袋不变同时发生。"
)

para("4.2　“可能拿到”其实是必拿", style="Heading 2")
para(
    "scholar 的“认真准备材料”写“可能拿到 5,000”，但代码是固定 gain:5000；scholar-apply 的“花一晚写满”sub 只写“0 元 · 学业 +1”，"
    "代码还固定 gain:3000，却不告诉玩家。“可能”与“隐藏收入”都会让结果与预期错位：玩家既可能以为有风险，也可能错过一笔钱。"
)

para("4.3　借出去的钱没有还款闭环", style="Heading 2")
para(
    "roommate-borrow 文本明确“借 800，说下个月还”，选项“借 800”只扣 800、关系 +4，没有欠条/还款/催收；"
    "xw-3“小王开口借三千块”的“借他 3,000”也只扣 3,000、信任 +3，之后不会自动还。"
)
para(
    "银行/网贷有 debt 账本，家里/朋友借钱有还款；这两笔“朋友借”没有 tracked debt。玩家会问：“这是送还是借？为什么借 3000 没有还款？”"
    "如果设计意图是“人情投资、算送”，文案就不该说“借/下个月还”。"
)

para("4.4　暑假同行只影响花销，且价格不刷新", style="Heading 2")
para(
    "summer 的同行提示写“跟谁去，会影响花销，也可能影响遇见谁”。实际 COMPANIONS 每项生成 romance: rnd()<c.romance，"
    "但全文件没有任何地方读取 comp.romance；同行只通过 factor 调价。并且选项 sub 是基准价：选了“和室友”（0.85）后，"
    "青岛 1,200 会变成 1,020，但卡片不刷新价格，玩家要到结算才看到差额。"
)
para(
    "“可能影响遇见谁”是明确的虚假预告；如果这是预留玩法，应隐藏这句，或在版本中实现。"
)

para("4.5　“留校打工”没有收入", style="Heading 2")
para(
    "winter-home 的“留校打工”只加经历/减关系；五一“兼职三天”却能“赚 600”。同类劳动一个给钱一个不给，"
    "setup 还强调每天省钱，玩家会自然期待寒假打工有收入。若它只是“体验线”选项，应写成“留校做项目/不回家”，不要说打工。"
)

para("4.6　习惯年份的半衰期没告诉玩家", style="Heading 2")
para(
    "setup 只问“能坚持存钱几年（这决定曲线会不会中途断掉）”；实际在年份超过后，每月自动存入直接乘 0.5（人性税），"
    "不是“曲线断掉”而是“每月存一半”。玩家到第 4 年看到“每天省下”金额骤降时，会把原因误认为系统 bug。"
)

doc.add_page_break()

# ---------------- 4 RELATIONSHIPS ----------------
doc.add_heading("5　关系：两套账、两种称呼、两套数值", level=1)
para(
    "玩家最容易在“关系”这个词上迷路：账单里有一个“关系”口袋（钱），关系面板里有“关系”（旧朋友值）和“亲近/信任”（新朋友值），"
    "事件选项里又写“关系 +2”。同一个词同时是钱口袋、朋友值和恋爱/家人的关系值。"
)

para("5.1　同一个人显示两次", style="Heading 2")
para(
    "在真实状态中把旧 relations['小张']=2.5、新 friends.zh（亲近4/信任3）同时存在，关系面板实测输出："
)
para(
    "「小张 · 不错 2.5 / 朋友 · 一般 1.2 / 小张 · 学姐 · 实习内推（亲近 4 · 信任 3） / 小郑 · 同乡 · 高两届（亲近 1 · 信任 1）」",
    size=9.6, color=MUTED,
)
para(
    "这不是测试造出来的极端状态：friend-小张/小郑的生日事件走旧 relations（选项写“关系 +.5”），"
    "friend-zh-intern/friend-favor/朋友衰减走新 friends（写“亲近/信任”）；两条线同时存在。"
    "一个玩家可能今天收到“小张 · 不错 2.5”，明天又看到“小张（亲近4·信任3）”，不知道哪个才是真的。"
)

para("5.2　“关系”既是钱袋又是关系值", style="Heading 2")
para(
    "底部的钱袋标签是“关系”（n.relation）；事件选项的“关系 +2”走 addRelation('朋友')，属于旧 relations，"
    "而不是给钱袋加钱。反过来说，很多“关系 +2”的选项又会从“关系”口袋扣款（pocket:'relation'）。"
    "玩家看到“关系 +2”时，最自然的理解可能是“关系口袋 +2”，实际却是朋友值 +2。"
)

para("5.3　男性室友的名字会被替换", style="Heading 2")
para(
    "CHAR_NAMES 里 xl（小林）男性叫“小王”，xw（内敛室友）男性叫“小郭”；localizeNames 又把所有“小王”替换成 xw 的名字“小郭”。"
    "结果：男性玩家的小林生日事件键还是 friend-小王，标题/正文却变成“小郭 过生日”。"
    "同一局还有真正的 xw 小郭事件，玩家会看到两个“小郭”，或以为室友改名了。"
)

para("5.4　“笔记本”到底是电脑还是本子", style="Heading 2")
para(
    "friend-ask 写“他明天有个答辩，想借你的笔记本用一下午”；选项 sub 0 元，memory 才写“把电脑借给了朋友”。"
    "答辩语境大概是电脑，但“笔记本”在中文里也可指纸本；这个选项没有出现“电脑”二字，玩家会犹豫借出的到底是什么。"
)

doc.add_page_break()

# ---------------- 5 COPY ----------------
doc.add_heading("6　文案与事件内容：几处直接影响理解", level=1)
copy_rows = [
    ("love-story\n（11 个变体）",
     "每个故事文本后面都追加同一角色的一句口头禅（lines[1]）；选项永远是“陪着/买点东西/什么也没做”。退回来的故事后出现“各付各的”，账单故事后出现“你那份我请了”，第一笔奖学金故事后出现“各付各的”；买礼物被退回后，选项仍可再买礼物。",
     "读故事时会突然串戏；选项无法对应故事里的钱观冲突。"),
    ("dorm",
     "“室友最近不怎么跟你说话……宿管大爷在群里发了通知。”通知是什么没有下文；四个选项却围绕室友聊天/请夜宵。",
     "悬空句；玩家会等通知内容或以为漏读。"),
    ("double11",
     "现金<200 时文本写“你算了算这个月剩下的钱，把页面关了”；选项仍可“囤够一学期 500 元”或“只买急用的 150 元”。",
     "关了页面却还能买；买与不买都像违背前文。"),
    ("slow",
     "“一起走一段”的 sub 是“0 元 · 关系 +”，数字缺失。",
     "玩家不知道效果是多少；一眼看出是未完成文案。"),
    ("dating-anniv",
     "when 只判断 stage==='dating'，不判断关系是否满 12 个月/是否已发生；标题写“在一起一周年”，每月 3/9 月可再次出现。",
     "可能刚在一起半年就过“一周年”，并重复过周年。"),
    ("friend-小王",
     "男性 xl 的“小王”被替换成 xw 的“小郭”，key 与标题不一致（friend-小王 → 小郭 过生日）。",
     "名字错配；同一角色可能显示两次。"),
    ("xw-talk",
     "选项用“安全 · 亲近 +1 / 交心 · 看你们够不够熟 / 越界 · 可能更近，也可能翻脸”描述，不给概率/数值；与其他事件统一数字口径不同。",
     "玩家无法判断“交心/越界”的代价与成功率，像在猜系统的隐藏规则。"),
]
add_table(["事件", "玩家会撞上的文本", "为什么难理解"], copy_rows,
          [2.4, 9.3, 4.9], font_size=8.2, caption="表 3　文案/事件语义问题")

para(
    "其中 love-story 的问题不是单个错字：它把角色口头禅放到所有故事后面，又用一组固定选项处理所有 11 种钱观场景。"
    "“退回来”里礼物被退回，选项却让你再买点东西；“第一笔奖学金”里 TA 请你吃饭，选项却是“陪着/买东西/什么也没做”。"
    "玩家读完故事后没有合适的回应，会把整条恋爱线的“钱观对话”当成随机台词。",
    size=9.8,
)

para("其他小问题", style="Heading 2")
bullet("friend-小张生日事件写“你们还不算熟”，但选项/关系状态可能已经亲近；旧 relations 与朋友级数不同步。")
bullet("winter-home 的“留校打工”没有收入；focus 的“兼职”也不进钱。")
bullet("xw-talk 从未在 102 局中出现；如果它可达，上面三个模糊子文案会需要重新评估。")
bullet("th-social-high 的“当伴娘/伴郎”随玩家性别切换，文案用“他说”；若朋友是女性/男性，代词可能对不上。")

doc.add_page_break()

# ---------------- 6 UI ----------------
doc.add_heading("7　界面与新手理解", level=1)
para(
    "界面本身是克制且有质感的：深色、金色、事件卡、账单、分享海报。但第一屏的“承诺”和几个没有标签的数字/词，"
    "会造成“我不知道这个系统想让我怎么玩”的感觉。"
)
add_picture(ASSETS / "identity_v97_crop.png", 10.6,
            "图 1　身份页：“你的学校、年级、专业——会影响后面每一次换算”；实际学校/专业仅显示，年级不改变 84 个月。")
add_picture(ASSETS / "machine_v97_crop.png", 10.8,
            "图 2　月度页：“83 次”没有单位/说明；五个口袋（钱袋/能力/经历/关系/应急）也没有首次引导。")

para("用户会卡在什么地方", style="Heading 2")
bullet("“83 次”出现在日期右侧，没有“还剩/决定”等标签；玩家会误以为是抽卡次数、回合数或某种限额。")
bullet("“钱袋/能力/经历/关系/应急”只给名词，没有首次解释；事件里又出现“关系 +2”“全进钱袋”“应急金见底”，玩家必须自己推断每项是什么。")
bullet("“这个月没有闲钱”与“钱袋 430 元”同时出现，没有一句话解释“闲钱=扣除固定/储蓄后、可分配的钱”，新手会以为钱袋可用却不让分。")
bullet("setup 的“能坚持存钱几年”与“人性税”的具体后果只在长期页/后续月份体现，首次选择时没有说每月投入会减半。")
bullet("结局页“实际/理想/从未省过”三线很好，但“人性税”是中间才突然出现的概念；建议在 setup 或长期页首次出现时给一句定义。")

para("身份页的承诺与结果", style="Heading 2")
para(
    "身份页有两处会直接影响信任：一是“会影响后面每一次换算”与实际不符；二是选大四/研究生后仍显示“七年账本”和“第 1 年 9 月”。"
    "建议二选一：要么真的实现（学校城市影响南京事件、专业影响课程/实习、年级决定起始月份和剩余年数），要么删掉影响承诺并把选项解释为“角色背景”。"
)

doc.add_page_break()

# ---------------- 7 EXTRA ----------------
doc.add_heading("8　意外、关系与结尾里的其它问题", level=1)

para("8.1　意外的两个选项结果相同", style="Heading 2")
para(
    "ACCIDENTS.fraud 的“立刻报警、冻结账户”和“认栽，当交学费”都是 300 元、无额外 flag、无后续差异；"
    "只有 memory 不同。玩家在两个看似道德/策略选择之间做选择，结果完全一样，会觉得选项是假的。"
    "“找同学补课，自己啃”写“欠个人情”，但只扣 rel 0.5，没有 favors 记录；也容易让人以为会生成一笔人情。"
)

para("8.2　结局与选择的“失联”", style="Heading 2")
bullet("afterGrad 不进 lifePathBase（§2.1）：工作/读研/备考可能得到保研/直接工作等不相干结局。")
bullet("callback-path 的“争取保研/直接工作/先休息”只加 stats，不设 gradChoice/afterGrad（§2.3）。")
bullet("love-graduation 永不触发（§2.4），所以“毕业恋爱抉择”不是玩家能做的选择。")
bullet("102 局中 0 局出现 love-graduation；这解释了为什么“先异地/一起走/谈过”的结局只能通过其它事件绕出。")
para(
    "这几处放在一起看，玩家会形成一个很具体的印象：最后几屏的选择越来越不像“做决定”，而像“看系统事后怎么归类”。"
)

para("8.3　分享/成就/低分样本", style="Heading 2")
para(
    "v97 的分享、成就和低分样本仍能复现：分享回放前后状态/评分/结局一致，坏链接回封面；低分样本 1500 逆袭 84 月 17 分、网贷 5,178、"
    "结局“身体先亮了红灯”。这些是正面项，不应被上面的内容问题盖住。"
)

para("8.4　意外的可达性", style="Heading 2")
para(
    "102 局的完整跑测没有自然地选中意外选项（测试驱动没有设置 accidentChoice；这在 v95 报告里已记录）。"
    "确定性扫描可在第 64 月（final/fail）、第 83 月（intern/fraud）等找到意外；4 类事故的选项文案已代码核对，"
    "真正的 UI 点击覆盖仍建议在下一轮玩家手测中补。"
)

doc.add_page_break()

# ---------------- 8 WHAT WORKS ----------------
doc.add_heading("9　做对了什么", level=1)
para(
    "这份报告如果只列问题，会低估项目的完成度。以下都是在本轮真实跑测中稳定成立的："
)
bullet("事件不是空壳：80 个事件键 / 112 个变体 / 354 个选项实例在 102 局中出现；从开学采购、借钱、分期、朋友、恋爱、演唱会、暑假，到阈值/意外，内容密度很高。")
bullet("账单/现金流可闭合：1200/1800/1500 首月现金不为负，账单含每天省下/强制储蓄，借款后 auto 不留弹窗。")
bullet("借款/确认/无障碍：来源可选，共享确认框、应急金确认、Esc、焦点、1200 零额度均通过。")
bullet("分享/挑战/成就：分享状态、评分、结局一致；低分样本 17 分；成就墙/图鉴可用。")
bullet("视觉：身份/机器/事件/分享海报有统一风格；照片、母题和事件标签形成可辨识的记忆点。")
bullet("稳定性：102 局 8,568 个月，无未捕获 JS 异常；v97 小修没有引入回归。")

para(
    "因此，建议把当前状态描述为“内容很丰富、主路径可用，但决策图与玩家心智模型还没有完全对齐”，而不是“游戏坏了”。"
    "优先修时间线/可达性/身份承诺，收益会远高于继续加事件。"
)

doc.add_heading("10　改进建议", level=1)
rec_rows = [
    ("S1", "修 love-graduation 的条件", "把 m===6 改成 parts.month===6（或 monthParts(m).month），并加一次性 flag；补 C2 的毕业选择回归。"),
    ("S1", "让 afterGrad 进入结局", "lifePathBase 读取 afterGrad / gradChoice：工作不应出保研，读研不应出直接工作/第一桶金；或明确结局只由行为派生，并在界面上说明。"),
    ("S1", "后三年切到毕业后生活", "year≥5 禁掉学期/小组作业/开学采购/毕业前岔路等校园事件，补职场/读研/备考事件；callback-path 限 year===4 且加一次性 flag。"),
    ("S1", "处理 4/10 月可达性", "focus 与普通事件互斥/择一；把 focus 移到非冲突月，或让 focus 只占一个学期槽位并把被挡事件顺延。以“可达性”为验收项。"),
    ("S1", "兑现身份承诺", "学校城市影响南京事件；专业影响课程/实习；年级决定起始月和年份；否则删掉“会影响换算”的文案。"),
    ("S2", "修正存钱/可能/借出", "全进钱袋真的转 money；可能拿奖学金改成必拿或加概率；借钱生成欠条/还款，或改文案为“送”。"),
    ("S2", "修正暑假同行", "读取 comp.romance 或删掉“影响遇见谁”；选同行后刷新价格。"),
    ("S2", "统一关系系统", "旧 relations 与新 friends 合并或明确分层；关系面板去重；把“关系”口袋改名/加 legend。"),
    ("S2", "修名字/文案", "避免小王与 xw 占位冲突；修 love-story 追加句与固定选项、dorm 悬空、double11 关闭页面、slow 关系 +、dating-anniv 周年条件。"),
    ("S3", "补 UI 标签", "83 次→还剩 83 个月/次决定；五口袋首次说明；习惯半衰期说明；xw-talk 的概率/代价说明。"),
    ("S3", "意外与结局", "fraud 两个 300 元选项做差异；fail self 真记人情或改文案；检查“直接工作/第一桶金”等结局与 afterGrad 的关系。"),
]
add_table(["级别", "建议", "具体做法"], rec_rows, [1.1, 3.0, 12.5],
          font_size=8.2, caption="表 4　改进建议")

doc.add_page_break()

# ---------------- 9 LIMITATIONS ----------------
doc.add_heading("11　覆盖边界与人工项", level=1)
para(
    "方法：完整的 84 月局由游戏同一引擎驱动；身份/建档/事件/借款/分享/结局等关键屏用真实 UI 点击。"
    "42 局首轮 + 60 局种子化补跑；报告中的所有“实测”均指 v97 本地镜像或真实公开页上的即时读数。"
)
para("本轮尚未做到", style="Heading 2")
bullet("15 种稀有选项文本未在完整局点到（列表见附录）；它们已在代码/文案层核对，但没有完整点击。")
bullet("意外卡未在 102 局中自然选中；以确定性扫描找到 fail/fraud/phone 场景并做代码核对；未逐一实点 12 个事故选项。")
bullet("未做真机/触摸/读屏/窄屏专项与价格双人复核；这些仍是发布前人工项。")
bullet("部分结论是“函数级/代码级”（afterGrad 不进结局、love-graduation 条件、focus 优先级、身份字段未使用），用真实状态/代码确认；它们不是靠自动断言通过就被采信。")
para("建议的下一步", style="Heading 2")
bullet("先修 S1 三组：时间线/afterGrad/毕业恋爱、focus 可达性、身份承诺；再做一次 100 局可达性回归。")
bullet("用真实玩家手测 D5（共同储蓄后分手）、D7（高学业期末/家庭年表）、意外卡和真机读屏。")
bullet("如果时间只够改一个：修“毕业去向不进结局 + 后三年仍在上大学”；这是七年叙事的地基。")

# ---------------- APPENDIX ----------------
doc.add_heading("附录 A　覆盖与未出现清单", level=1)
para(
    "覆盖数字：102 局（42+60），8,568 个月；80 个事件键、112 个变体、354 个选项实例；"
    "按事件键+选项文案去重为 298 种，其中 283 种在完整局中被点到；15 种未点到。"
)
para("18 个字面事件键在 102 局中未出现", style="Heading 2")
bullet("autumn / club / hiking / qingming / sports-meet / roommate-borrow / scholar-apply / love-graduation（至少 8 个具可达性原因）")
bullet("big-rent / callback-warn / fu-delay / fu-phone / fu-weak / money-break / money-warn / scholar / th-exp-low / xw-talk")
para("15 种未在完整局点到的稀有选项文本", style="Heading 2")
bullet("th-study-low：找老师补课，硬拉回来 / 退掉一门，保住另一门")
bullet("love-after：找朋友吃一顿；ex-meet：叫住TA，好好说声再见；friend-小郑：忘了，第二天才想起来")
bullet("th-body-high：算了，时间不够；dating-anniv：装作忘了；ch-xl-fam：站在旁边等TA说完 / 说“你不用考第一”")
bullet("love-family：装作没看见 / 一起算一遍钱；concert：陈奕迅与五月天的看台/山顶档")
para("证据文件（工作区）", style="Heading 2")
bullet("report_assets_v97_coverage.txt、report_assets_v97_coverage_more.txt：两轮完整跑测原始事件/选项目录")
bullet("report_assets_v97/identity_v97_crop.png、machine_v97_crop.png：身份与月度界面")
bullet("js/test-v97-postgrad.js、test-v97-save-options.js、find_accident.js：关键场景复现脚本")
bullet("js/test-v96-d9.js：v97 借前共享确认回归（D9）复现")
para(
    "说明：上文的 afterGrad 不进结局、love-graduation 条件、focus 可达性等结论都有代码/状态证据；如需逐条复现，可在 ?debug=1 下调用 __oyl 与 __probe。"
)

doc.save(OUT)
print(OUT)
