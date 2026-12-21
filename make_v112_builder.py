# -*- coding: utf-8 -*-
from pathlib import Path

root = Path(r"C:\Users\SEZ\Documents\deepseek-harness\default-workspace")
base = (root / "build_v97_report.py").read_text(encoding="utf-8")
prefix = base.split("\ndoc = Document()", 1)[0]
prefix = prefix.replace("一块钱的两万种人生_v97_玩家视角全流程测试报告.docx", "一块钱的两万种人生_v112_验收复测报告.docx")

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
hr = hp.add_run("一块钱的两万种人生  ·  v112 验收复测")
set_run_font(hr, "等线", 8.2, color=MUTED)
fp = section.footer.paragraphs[0]; fp.alignment = WD_ALIGN_PARAGRAPH.CENTER
fr = fp.add_run("第 "); set_run_font(fr, "等线", 8.2, color=MUTED)
add_page_field(fp, "PAGE")
fr2 = fp.add_run(" 页  ·  共 "); set_run_font(fr2, "等线", 8.2, color=MUTED)
add_page_field(fp, "NUMPAGES")
fr3 = fp.add_run(" 页"); set_run_font(fr3, "等线", 8.2, color=MUTED)

p = doc.add_paragraph(); p.paragraph_format.space_before = Pt(18); p.paragraph_format.space_after = Pt(4)
r = p.add_run("AI 创客大赛 · 数字内容与创意表达类  /  v112 验收复测")
set_run_font(r, "等线", 9.5, color=MUTED)
p = doc.add_paragraph(); p.paragraph_format.space_before = Pt(10); p.paragraph_format.space_after = Pt(2)
r = p.add_run("一块钱"); set_run_font(r, "微软雅黑", 30, bold=True, color=INK)
p = doc.add_paragraph(); p.paragraph_format.space_before = Pt(0); p.paragraph_format.space_after = Pt(7)
r = p.add_run("的两万种人生"); set_run_font(r, "微软雅黑", 30, bold=True, color=AMBER)
p = doc.add_paragraph(); p.paragraph_format.space_before = Pt(4); p.paragraph_format.space_after = Pt(4)
r = p.add_run("v112 验收复测报告"); set_run_font(r, "微软雅黑", 16, bold=True, color=INK)
p = doc.add_paragraph(); p.paragraph_format.space_after = Pt(12)
r = p.add_run("gap 收尾 · 没接上反馈 · m18 保底 · 学年计划")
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
qr = qp.add_run("「gap 改掉了，没接上也有回音；\n只是没选的那个人，真走了。」")
set_run_font(qr, "微软雅黑", 13.2, bold=True, color="F4E7D2")
qp2 = qc.add_paragraph(); qp2.paragraph_format.space_after = Pt(0)
qr2 = qp2.add_run("v112 · 验收复测")
set_run_font(qr2, "等线", 8.5, color="BFAE96")
doc.add_paragraph().paragraph_format.space_after = Pt(4)

meta_rows = [
    ("测试对象", "https://one-yuan-lives.poteto.best  ·  v112（app.js?v=112）"),
    ("依据", "v109→v112 线上源码差异 + v108 指南第 22 章；无独立 v112 指南"),
    ("方法", "线上 v112：完整版 4 种子、5 倾向直达、快速弹层；源码核对 v110–v112 的失败反馈/m18/学年计划改动"),
    ("结论", "gap 收尾、失败反馈、m18 保底和学年计划修复成立；4 种子/5 倾向无回归；发现 A/B 未选中的另一位被永久标记见过但无 slow 入口"),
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
r = p.add_run("本报告不修改线上或本地游戏逻辑；结论来自 v112 真实页面、真实按钮与源码核对。")
set_run_font(r, "等线", 8.6, italic=True, color=MUTED)
doc.add_page_break()

doc.add_heading("摘要", level=1)
para(
    "v112 是一组修复补丁，不改大结构。上一轮遗留的小青“gap”已全部换成“间隔年”；talk/contact 失败会把失败原因写进按钮结果、纸条和月度回声，"
    "并把失败对象记入 slow，避免“明明见过了下次又发陌生人卡”；m18 的保底条件从“从没遇见过”改为“仍单着”，见过但没开始也能收到保底；"
    "学年自动安排时不再覆盖本月已经做过的事件选择。"
)
para(
    "回归正常：4 个完整版种子仍是 m13/m18/m35 遇见、m14/m19/m19/m36 首次 dating，4/4 both-up、无 crush；"
    "5 倾向直达的结局、现金、负债、四维与 v108/v109 一致；快速版弹层与 v108 的指南对齐仍在。"
)

doc.add_heading("1　v112 本次修了什么", level=1)
fix_rows = [
    ("小青家 gap", "已修", "“支持TA去间隔年 / 和TA一起算间隔年的账 / 劝TA别去间隔年”；选项生成时再换成角色名"),
    ("talk/contact 失败", "已修", "按钮结果追加 failText；月度回声追加“没接上”；failMemory 写入记忆；失败对象写入 slowId"),
    ("见过但没开始", "已修", "m18 保底条件改为 !hasCurrentRomance()；已见过的候选从候选池排除，避免老面孔再发陌生人卡"),
    ("A/B 遇见", "已修", "A/B 都 markMet；后续不再以陌生人身份重新自我介绍"),
    ("学年计划覆盖", "已修", "decisions[m] 用 Object.assign 保留 eventChoice，只补 plan；自动跑年不再冲掉本月事件选择"),
]
add_table(["项", "结果", "实测/源码"], fix_rows, [3.0, 1.5, 12.3], font_size=8.3,
          caption="表 0　v112 修复项")

doc.add_heading("2　回归结果", level=1)
seed_rows = [
    ("3", "m18 / 第2年3月", "m19", "both-up", "romanceMet={xb,xj}，关系=小白，slowId=空"),
    ("5", "m13 / 第2年10月", "m14", "both-up", "romanceMet={xb,xj}，关系=小白，slowId=空"),
    ("6", "m18 / 第2年3月", "m19", "both-up", "romanceMet={xb,xj}，关系=小白，slowId=空"),
    ("11", "m35 / 第3年8月", "m36", "both-up", "romanceMet={xb}，关系=小白，slowId=空"),
]
add_table(["生日", "第一次遇见", "first dating", "结局", "其它"], seed_rows, [1.6, 4.0, 2.2, 2.3, 6.7], font_size=8.1,
          caption="表 1　v112 完整版 4 种子")
para(
    "4/4 在第 3 年末前遇见、4/4 dating、4/4 触发 love-graduation（m45 → together）、无 crush；"
    "after-grad 在 m46/m47；与 v108/v109 相同。"
)
direct_rows = [
    ("均衡", "both-up", "0", "学业 10 / 社交 6.5 / 经历 10 / 身体 2.6"),
    ("学业优先", "baoyan", "9,590", "学业 10 / 社交 3.5 / 经历 10 / 身体 5.2"),
    ("恋爱优先", "together", "8,900", "学业 1.4 / 社交 10 / 经历 10 / 身体 5"),
    ("体验优先", "together", "9,750", "学业 1.4 / 社交 10 / 经历 10 / 身体 2.3"),
    ("省钱优先", "ontheroad", "11,330", "学业 8 / 社交 0 / 经历 9 / 身体 10"),
]
add_table(["倾向", "结局", "现金", "四维"], direct_rows, [2.4, 3.3, 2.2, 7.6], font_size=8.3,
          caption="表 2　v112 测试直达 5 倾向")

doc.add_heading("3　新发现：没选中的那一张卡，永久走了", level=1)
para(
    "v112 的 A/B 遇见会把 A、B 都写入 romanceMet，但 slow 只有一个 slowId，而且当前只在“pass / notalk”时默认给 A，"
    "或 talk 失败时给失败对象。于是：玩家看到 A、B 两张卡，选了 A（或 talk A 成功）后，B 被标成“见过”，"
    "却没有 slowId；后续既不会作为陌生人再出现，也不会以“又碰到了”回来。评论里写“想续上只能靠又碰到了”，对未选中的 B 不成立。"
)
para(
    "4 个自动种子里生日 3/5/6 都出现了这个状态：romanceMet={xb:true,xj:true}，但关系是小白、slowId 为空，"
    "即“小金已见过但没有后路”。如果设计意图就是“一学期只给一次相遇、另一个自动退场”，建议在选项文案/遇见页说明；"
    "如果希望保留后路，就不要把未选中的 B 一并 markMet，或让 slow 支持未选中的候选。",
    size=9.2, color=MUTED,
)

doc.add_heading("4　边界", level=1)
bullet("4 种子、5 倾向直达、快速弹层为本轮实测；talk/contact 失败、m18 保底、学年计划修复为源码核对，未逐条在 UI 强制触发失败/学年模式。")
bullet("v112 没有独立测试指引；本轮按 v108 第 22 章和 v109→v112 差异核对。")
bullet("未重跑 check.mjs 全部断言，也没有真机/读屏/人工 4 分钟计时。")
para(
    "结论：v112 的修复方向都对，gap 收尾干净；需要确认的只有 A/B 未选中的另一位是否应该永久退场。",
    size=9.3, color=MUTED,
)

doc.save(OUT)
print(OUT)
'''

out = root / "build_v112_report.py"
out.write_text(prefix + body, encoding="utf-8")
print(out)
