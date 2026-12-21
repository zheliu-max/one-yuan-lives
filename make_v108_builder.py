# -*- coding: utf-8 -*-
from pathlib import Path

root = Path(r"C:\Users\SEZ\Documents\deepseek-harness\default-workspace")
base = (root / "build_v97_report.py").read_text(encoding="utf-8")
prefix = base.split("\ndoc = Document()", 1)[0]
prefix = prefix.replace("一块钱的两万种人生_v97_玩家视角全流程测试报告.docx", "一块钱的两万种人生_v108_验收复测报告.docx")

body = r'''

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
hr = hp.add_run("一块钱的两万种人生  ·  v108 验收复测")
set_run_font(hr, "等线", 8.2, color=MUTED)
fp = section.footer.paragraphs[0]; fp.alignment = WD_ALIGN_PARAGRAPH.CENTER
fr = fp.add_run("第 "); set_run_font(fr, "等线", 8.2, color=MUTED)
add_page_field(fp, "PAGE")
fr2 = fp.add_run(" 页  ·  共 "); set_run_font(fr2, "等线", 8.2, color=MUTED)
add_page_field(fp, "NUMPAGES")
fr3 = fp.add_run(" 页"); set_run_font(fr3, "等线", 8.2, color=MUTED)

p = doc.add_paragraph(); p.paragraph_format.space_before = Pt(18); p.paragraph_format.space_after = Pt(4)
r = p.add_run("AI 创客大赛 · 数字内容与创意表达类  /  v108 验收复测")
set_run_font(r, "等线", 9.5, color=MUTED)
p = doc.add_paragraph(); p.paragraph_format.space_before = Pt(10); p.paragraph_format.space_after = Pt(2)
r = p.add_run("一块钱"); set_run_font(r, "微软雅黑", 30, bold=True, color=INK)
p = doc.add_paragraph(); p.paragraph_format.space_before = Pt(0); p.paragraph_format.space_after = Pt(7)
r = p.add_run("的两万种人生"); set_run_font(r, "微软雅黑", 30, bold=True, color=AMBER)
p = doc.add_paragraph(); p.paragraph_format.space_before = Pt(4); p.paragraph_format.space_after = Pt(4)
r = p.add_run("v108 验收复测报告"); set_run_font(r, "微软雅黑", 16, bold=True, color=INK)
p = doc.add_paragraph(); p.paragraph_format.space_after = Pt(12)
r = p.add_run("导览对齐 · 指南数值 · 恋爱文案 v108")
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
qr = qp.add_run("「导览对齐了，4 种子与 5 倾向都还在；\n还有两段文案没收干净。」")
set_run_font(qr, "微软雅黑", 13.2, bold=True, color="F4E7D2")
qp2 = qc.add_paragraph(); qp2.paragraph_format.space_after = Pt(0)
qr2 = qp2.add_run("v108 · 验收复测")
set_run_font(qr2, "等线", 8.5, color="BFAE96")
doc.add_paragraph().paragraph_format.space_after = Pt(4)

meta_rows = [
    ("测试对象", "https://one-yuan-lives.poteto.best  ·  v108（app.js?v=108）"),
    ("依据", "《M1-M4改动说明与测试指引_v108.docx》第 22 章及 v107 第 21 章：快速版弹层、指南 T34/T37/T38/T39、5 段恋爱文案"),
    ("方法", "线上 v108：封面快速弹层、完整版 4 个生日种子、快速版测试直达 5 倾向、源码/文案核对；玩法逻辑与 v107 同源"),
    ("结论", "v108 导览与指南数值均对齐；4 种子/5 倾向回归通过；残余问题为 money-gift 选项未跟随角色物件、love-family 个别代词"),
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
r = p.add_run("本报告不修改线上或本地游戏逻辑；结论来自 v108 真实页面、真实按钮与 84 月跑测。")
set_run_font(r, "等线", 8.6, italic=True, color=MUTED)
doc.add_page_break()

doc.add_heading("摘要", level=1)
para(
    "v108 是一次对齐 + 文案补丁，不改玩法结构。上一轮指出的 4 个导览层问题都处理了："
    "快速弹层关键节点补了“第2年3月 遇见（A/B 两张候选卡）/ 要不要说开”；指南 T34 均衡社交改为 6.5；"
    "T37/T38 改为 4/4；T39 改为标签“一个人也很好”、标题/后文含“差一点”。"
)
para(
    "回归也成立：4 个完整版种子全部 early meet/dating/both-up、无 crush；测试直达 5 倾向的结局/现金/负债/四维与指南一致；"
    "快速版弹层当前实际文本已包含 m18 遇见；v107 的 9 节点、crush 兜底、不谈恋爱等玩法逻辑没有变。"
)

doc.add_heading("1　导览与指南对齐", level=1)
align_rows = [
    ("快速版弹层关键节点", "已修", "实际文本：开学采购 · 这学期更常去哪 · 手机 · 第2年3月 遇见（A/B 两张候选卡）· 要不要说开 · 电脑 · 实习提前批 · 毕业前的岔路 · 毕业去向 · 有人先开口 / 要不要说开（单身路径）"),
    ("指南 T34 均衡四维", "已修", "实测：学业 10 / 社交 6.5 / 经历 10 / 身体 2.6；现金 0 / 负债 0；其余四倾向数值与指南一致"),
    ("指南 T37/T38 dating", "已修", "4 种子首次 dating 为 m19/m14/m19/m36；按 m 序 m36 < m45，4/4 在 m45 前 dating；4/4 结局 both-up"),
    ("指南 T39 crush 标签", "已修", "强制 crush@83：stage=null、crushUnresolved=true、path=single-near；标签“一个人也很好”，标题/后文有“差一点”"),
    ("v107 玩法回归", "通过", "4 种子 early meet；9 节点快速版；5 倾向直达；crush 兜底；不谈恋爱工作→独行的七年；均无负现金/负债 0"),
]
add_table(["验收项", "结果", "实测"], align_rows, [3.5, 1.6, 11.7], font_size=8.3,
          caption="表 0　v108 对齐项与回归")

doc.add_heading("2　完整版 4 种子", level=1)
seed_rows = [
    ("3", "m18 / 第2年3月", "m19", "both-up", "m45 love-graduation → together；m46 after-grad"),
    ("5", "m13 / 第2年10月", "m14", "both-up", "m45 love-graduation → together；m47 after-grad"),
    ("6", "m18 / 第2年3月", "m19", "both-up", "m45 love-graduation → together；m46 after-grad"),
    ("11", "m35 / 第3年8月", "m36", "both-up", "m45 love-graduation → together；m47 after-grad"),
]
add_table(["生日", "第一次遇见", "first dating", "结局", "其它"], seed_rows, [1.6, 4.4, 2.2, 2.4, 6.2], font_size=8.3,
          caption="表 1　v108 完整版 4 种子")
para(
    "继续满足：4/4 在第 3 年末前遇见、4/4 dating、stage=crush 0/4；4/4 都触发 love-graduation；后 year 去向 m46/m47 正常。",
    size=9.3, color=MUTED,
)

doc.add_heading("3　快速版 5 倾向与弹层", level=1)
para("v108 弹层文本已包含早期遇见；测试直达 5 倾向实测如下，与 v108 指南 T34 一致。")
direct_rows = [
    ("均衡", "both-up", "0", "0", "学业 10 / 社交 6.5 / 经历 10 / 身体 2.6"),
    ("学业优先", "baoyan", "9,590", "0", "学业 10 / 社交 3.5 / 经历 10 / 身体 5.2"),
    ("恋爱优先", "together", "8,900", "0", "学业 1.4 / 社交 10 / 经历 10 / 身体 5"),
    ("体验优先", "together", "9,750", "0", "学业 1.4 / 社交 10 / 经历 10 / 身体 2.3"),
    ("省钱优先", "ontheroad", "11,330", "0", "学业 8 / 社交 0 / 经历 9 / 身体 10"),
]
add_table(["倾向", "结局", "现金", "负债", "四维"], direct_rows, [2.4, 3.2, 2.2, 1.6, 7.4], font_size=8.2,
          caption="表 2　快速版测试直达：5 倾向实测")

doc.add_heading("4　v108 文案改动：哪些干净，哪些仍硬", level=1)
para(
    "v108 重写了 money-aa、money-gift、love-save、money-rent、love-family。前四段确实比 v107 具体："
    "money-aa 按角色花钱观写“18 块精确 AA / 抢单 / 43 退 7”；money-gift 加了角色物件；love-save 写共同账户备注“我们”；"
    "money-rent 写中介催合同；love-family 补了医院/柜台/路线图/车票撤回等具体细节。"
)
para("4.1　money-gift 的物件和选项仍然对不上", style="Heading 2")
para(
    "每个角色的 __GIFT 是角色专属物件，但选项仍是固定的“买那双鞋 / 买那支笔 / 自己做顿饭”。"
    "例如小青的 __GIFT 是“TA 提过想去看一次海”，下面却只能买鞋/笔/做饭；小金的 __GIFT 是“记账 App 里连一瓶水都记”，选项仍是鞋。"
    "玩家读到“想看海”后，选项却完全没有海，会回到“模板/AI 味”。"
)
para("4.2　love-family 还留了代词问题", style="Heading 2")
para(
    "家庭场景文本和选项已比 v107 具体，选项里的 TA 也换成了角色名；但小金一家场景里仍是“她爸把账本推过来”。"
    "如果玩家在身份页把恋爱对象选成男生，小金会是男性，\"她爸\" 就会变成错代词；选“不指定”时代词应是 TA，文本仍写死“她”。"
    "小青的场景正文也仍有泛化“TA”。建议统一用 __cs.name 或 partnerPronoun()，不要在该场景写死“她”。"
)

doc.add_heading("5　仍未做 / 边界", level=1)
bullet("v108 明确未做：遇见簿常驻人物卡、真正的“换一个”重抽（当前是选 A/B 卡）、租房提前到关系 6 个月、恋爱优先比均衡更早遇见、人物故事精修。")
bullet("5 角色 × 5 生日 × 5 倾向仍未穷举；本轮是 4 种子 + 5 倾向直达 + 源码核对。")
bullet("没有做真机/读屏/人工 4 分钟计时；check.mjs 的 279 项未在本轮逐一重跑（可用 docs/check.mjs 复核）。")
para(
    "结论：v108 的导览/指南对齐是干净的，v107 的玩法修复没有回归；下一步最有价值的是把 money-gift 的选项改成随角色物件变化，"
    "以及统一 love-family 里的代词，然后才轮到遇见簿和重抽。",
    size=9.3, color=MUTED,
)

doc.save(OUT)
print(OUT)
'''

out = root / "build_v108_report.py"
out.write_text(prefix + body, encoding="utf-8")
print(out)
