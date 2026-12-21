# -*- coding: utf-8 -*-
from pathlib import Path

root = Path(r"C:\Users\SEZ\Documents\deepseek-harness\default-workspace")
base = (root / "build_v97_report.py").read_text(encoding="utf-8")
prefix = base.split("\ndoc = Document()", 1)[0]
prefix = prefix.replace("一块钱的两万种人生_v97_玩家视角全流程测试报告.docx", "一块钱的两万种人生_v109_验收复测报告.docx")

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
hr = hp.add_run("一块钱的两万种人生  ·  v109 验收复测")
set_run_font(hr, "等线", 8.2, color=MUTED)
fp = section.footer.paragraphs[0]; fp.alignment = WD_ALIGN_PARAGRAPH.CENTER
fr = fp.add_run("第 "); set_run_font(fr, "等线", 8.2, color=MUTED)
add_page_field(fp, "PAGE")
fr2 = fp.add_run(" 页  ·  共 "); set_run_font(fr2, "等线", 8.2, color=MUTED)
add_page_field(fp, "NUMPAGES")
fr3 = fp.add_run(" 页"); set_run_font(fr3, "等线", 8.2, color=MUTED)

p = doc.add_paragraph(); p.paragraph_format.space_before = Pt(18); p.paragraph_format.space_after = Pt(4)
r = p.add_run("AI 创客大赛 · 数字内容与创意表达类  /  v109 验收复测")
set_run_font(r, "等线", 9.5, color=MUTED)
p = doc.add_paragraph(); p.paragraph_format.space_before = Pt(10); p.paragraph_format.space_after = Pt(2)
r = p.add_run("一块钱"); set_run_font(r, "微软雅黑", 30, bold=True, color=INK)
p = doc.add_paragraph(); p.paragraph_format.space_before = Pt(0); p.paragraph_format.space_after = Pt(7)
r = p.add_run("的两万种人生"); set_run_font(r, "微软雅黑", 30, bold=True, color=AMBER)
p = doc.add_paragraph(); p.paragraph_format.space_before = Pt(4); p.paragraph_format.space_after = Pt(4)
r = p.add_run("v109 验收复测报告"); set_run_font(r, "微软雅黑", 16, bold=True, color=INK)
p = doc.add_paragraph(); p.paragraph_format.space_after = Pt(12)
r = p.add_run("礼物选项 · 家庭称呼 · v108 对齐回归")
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
qr = qp.add_run("「礼物跟着人走了，\n家庭称呼也改了；还剩一个 gap。」")
set_run_font(qr, "微软雅黑", 13.2, bold=True, color="F4E7D2")
qp2 = qc.add_paragraph(); qp2.paragraph_format.space_after = Pt(0)
qr2 = qp2.add_run("v109 · 验收复测")
set_run_font(qr2, "等线", 8.5, color="BFAE96")
doc.add_paragraph().paragraph_format.space_after = Pt(4)

meta_rows = [
    ("测试对象", "https://one-yuan-lives.poteto.best  ·  v109（app.js?v=109）"),
    ("依据", "v108 指南第 22 章 + 上一轮《v108 验收复测报告》§4 的两项残余（money-gift 选项、love-family 代词）"),
    ("方法", "v109 线上实测 + 源码核对；完整版 4 种子、5 倾向直达回归；v108 导览/指南对齐项复核"),
    ("结论", "v109 修掉 money-gift 物件/选项不匹配、love-family 小金/小青的称呼；4 种子/5 倾向/弹层/指南对齐均无回归；仅剩小青家“gap”旧词"),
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
r = p.add_run("本报告不修改线上或本地游戏逻辑；结论来自 v109 真实页面、真实按钮与源码核对。")
set_run_font(r, "等线", 8.6, italic=True, color=MUTED)
doc.add_page_break()

doc.add_heading("摘要", level=1)
para(
    "v109 是针对上一轮两个残余问题的文案补丁，不改玩法逻辑。"
    "money-gift 从“所有角色共用鞋/笔/做饭”改成五个角色各自的外观观察与三件对应礼物；love-family 的小金“她爸”改成“小金的爸爸”，"
    "小青正文的“TA”改成“小青”；__RM / love-story 日志里的“TA”也换成了角色名。"
)
para(
    "回归正常：4 个完整版种子仍在 m13/m18/m35 遇见、m14/m19/m19/m36 首次 dating，4/4 both-up、无 crush；"
    "5 倾向直达的结局、现金、负债、四维与 v108 一致；v108 已对齐的快速弹层、T34/T37/T38/T39 仍成立。"
)

doc.add_heading("1　v109 本次修了什么", level=1)
gift_rows = [
    ("小白 xb", "帆布包磨出毛边，借书卡套着胶带", "新帆布包 129 / 好写的笔 89 / 自己做顿饭 60"),
    ("小金 xj", "记账 App 连一瓶水都记，手机壳背贴便利贴", "皮面手账 49 / 一套真题 199 / 自己做顿饭 60"),
    ("小青 xq", "相册里存着海边照片，收藏夹里还有车票", "两张去海边车票 320 / 二手胶片机 450 / 海边相册 80"),
    ("小蓝 xl", "球鞋鞋底磨平，鞋带是新换的", "新球鞋 489 / 请社团吃一顿 200 / 自己做顿饭 60"),
    ("小紫 xz", "手机壳裂缝用透明胶粘着", "新手机壳 39 / 舒服的鞋 199 / 自己做顿饭 60"),
]
add_table(["角色", "看到的物件", "v109 三件礼物"], gift_rows, [2.4, 6.7, 7.6], font_size=8.2,
          caption="表 0　money-gift：角色物件与选项一一对应")
para(
    "小青不再出现“想去看海却只能买鞋”；小金的记账习惯对应手账/真题；小白对应帆布包/笔/饭；小紫对应手机壳/鞋。"
    "礼物事件从“一个模板三选项”变成了“每个人自己的三选项”。"
)
para(
    "love-family：小金场景已从“她爸把账本推过来”改为“小金的爸爸把账本推过来”；小青场景从“TA 看着你”改为“小青看着你”。"
    "选项里的泛化 TA 继续用角色名替换；love-story 日志也改成角色名，不再统一写 TA。",
    size=9.4,
)

doc.add_heading("2　回归结果", level=1)
seed_rows = [
    ("3", "m18 / 第2年3月", "m19", "both-up"),
    ("5", "m13 / 第2年10月", "m14", "both-up"),
    ("6", "m18 / 第2年3月", "m19", "both-up"),
    ("11", "m35 / 第3年8月", "m36", "both-up"),
]
add_table(["生日", "第一次遇见", "first dating", "结局"], seed_rows, [2.0, 5.0, 3.0, 7.6], font_size=8.4,
          caption="表 1　v109 完整版 4 种子")
para(
    "4/4 在第 3 年末前遇见、4/4 dating、4/4 触发 love-graduation（m45 → together）、无 crush；"
    "after-grad 在 m46/m47 写入 work。与 v108 相同，没有回归。"
)
direct_rows = [
    ("均衡", "both-up", "0", "学业 10 / 社交 6.5 / 经历 10 / 身体 2.6"),
    ("学业优先", "baoyan", "9,590", "学业 10 / 社交 3.5 / 经历 10 / 身体 5.2"),
    ("恋爱优先", "together", "8,900", "学业 1.4 / 社交 10 / 经历 10 / 身体 5"),
    ("体验优先", "together", "9,750", "学业 1.4 / 社交 10 / 经历 10 / 身体 2.3"),
    ("省钱优先", "ontheroad", "11,330", "学业 8 / 社交 0 / 经历 9 / 身体 10"),
]
add_table(["倾向", "结局", "现金", "四维"], direct_rows, [2.4, 3.3, 2.2, 7.6], font_size=8.4,
          caption="表 2　v109 测试直达 5 倾向")
para(
    "v108 的导览对齐仍是当前状态：快速弹层关键节点包含“第2年3月 遇见（A/B 两张候选卡）· 要不要说开”；"
    "指南 T34 均衡社交 6.5；T37/T38 4/4 dating；T39 标签“一个人也很好”。v109 没有改这些结构。",
    size=9.3, color=MUTED,
)

doc.add_heading("3　还剩什么", level=1)
para(
    "小青家庭事件选项仍保留英文“gap”："
    "“支持小青去gap一年 / 一起算gap的账 / 劝小青别gap”。v109 只替换了 TA，没有换掉 gap。"
    "在这条原本已经很生活化的家庭线里，gap 仍会显得像产品/互联网文案，而不是人物会说的话。"
    "建议改成“间隔年 / 缓一年 / 出去一年”，与 love-future 的“先各自缓一年”保持一致。"
)
para(
    "v108 已列出的其它边界仍在：遇见簿常驻人物卡、真正的“换一个”重抽、租房提前到关系 6 个月、恋爱优先比均衡更早遇见、"
    "人物故事精修、5 角色 × 5 生日 × 5 倾向穷举、真机/读屏/人工计时。这些是后续项，不影响本轮验收。",
    size=9.3, color=MUTED,
)

doc.add_heading("4　边界", level=1)
bullet("v109 为直接线上文案/源码核对；完整版 4 种子、5 倾向直达为本轮重跑；快速版 9 节点/crush/不谈恋爱沿用 v108 同源逻辑。")
bullet("没有重新逐一跑 check.mjs 的 279 项，也没有做真机/读屏/人工计时。")
bullet("指南以 v108 为最新；v109 尚无独立指引，本轮按 v108 第 22 章 + 上轮残余项核对。")

doc.save(OUT)
print(OUT)
'''

out = root / "build_v109_report.py"
out.write_text(prefix + body, encoding="utf-8")
print(out)
