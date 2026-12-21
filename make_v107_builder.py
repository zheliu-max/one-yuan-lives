# -*- coding: utf-8 -*-
from pathlib import Path

root = Path(r"C:\Users\SEZ\Documents\deepseek-harness\default-workspace")
base = (root / "build_v97_report.py").read_text(encoding="utf-8")
prefix = base.split("\ndoc = Document()", 1)[0]
prefix = prefix.replace("一块钱的两万种人生_v97_玩家视角全流程测试报告.docx", "一块钱的两万种人生_v107_验收复测报告.docx")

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
hr = hp.add_run("一块钱的两万种人生  ·  v107 验收复测")
set_run_font(hr, "等线", 8.2, color=MUTED)
fp = section.footer.paragraphs[0]; fp.alignment = WD_ALIGN_PARAGRAPH.CENTER
fr = fp.add_run("第 "); set_run_font(fr, "等线", 8.2, color=MUTED)
add_page_field(fp, "PAGE")
fr2 = fp.add_run(" 页  ·  共 "); set_run_font(fr2, "等线", 8.2, color=MUTED)
add_page_field(fp, "NUMPAGES")
fr3 = fp.add_run(" 页"); set_run_font(fr3, "等线", 8.2, color=MUTED)

p = doc.add_paragraph(); p.paragraph_format.space_before = Pt(18); p.paragraph_format.space_after = Pt(4)
r = p.add_run("AI 创客大赛 · 数字内容与创意表达类  /  v107 验收复测")
set_run_font(r, "等线", 9.5, color=MUTED)
p = doc.add_paragraph(); p.paragraph_format.space_before = Pt(10); p.paragraph_format.space_after = Pt(2)
r = p.add_run("一块钱"); set_run_font(r, "微软雅黑", 30, bold=True, color=INK)
p = doc.add_paragraph(); p.paragraph_format.space_before = Pt(0); p.paragraph_format.space_after = Pt(7)
r = p.add_run("的两万种人生"); set_run_font(r, "微软雅黑", 30, bold=True, color=AMBER)
p = doc.add_paragraph(); p.paragraph_format.space_before = Pt(4); p.paragraph_format.space_after = Pt(4)
r = p.add_run("v107 验收复测报告"); set_run_font(r, "微软雅黑", 16, bold=True, color=INK)
p = doc.add_paragraph(); p.paragraph_format.space_after = Pt(12)
r = p.add_run("4 个完整版种子 · 快速版 9 节点 · crush 兜底 · 五项倾向")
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
qr = qp.add_run("「早遇、可选、能说开；\n但导览文字还差最后一行。」")
set_run_font(qr, "微软雅黑", 13.2, bold=True, color="F4E7D2")
qp2 = qc.add_paragraph(); qp2.paragraph_format.space_after = Pt(0)
qr2 = qp2.add_run("v107 · 验收复测")
set_run_font(qr2, "等线", 8.5, color="BFAE96")
doc.add_paragraph().paragraph_format.space_after = Pt(4)

meta_rows = [
    ("测试对象", "https://one-yuan-lives.poteto.best  ·  v107（app.js?v=107）"),
    ("依据", "《M1-M4改动说明与测试指引_v107.docx》第 19–21 章：完整版 4 种子、快速版节点、crush 兜底、对象选择、恋爱意向"),
    ("方法", "无头 Edge + 调试钩子：完整版 4 个生日种子自动 84 月；快速版真实节点推进 9 节点；快速版测试直达 5 倾向；身份/结局/海报状态核对"),
    ("结论", "v107 的主要修复通过：4/4 早期遇见、4/4 dating、无 crush、9 节点、reveal 9、5 倾向无负现金；剩余问题主要是导览/指南数值不一致"),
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
r = p.add_run("本报告不修改线上或本地游戏逻辑；结论来自 v107 线上调试、真实按钮与 84 月跑测。")
set_run_font(r, "等线", 8.6, italic=True, color=MUTED)
doc.add_page_break()

doc.add_heading("摘要", level=1)
para(
    "v107 的主线修复是本轮最明显的一版：完整版 4 个生日种子全部在第 3 年末前遇见、全部 dating、结局不再出现 crush；"
    "快速版从 8 节点变成 9 节点，第 2 年就能遇见并说开；测试直达 5 倾向都保持非负现金、负债 0；"
    "crush 强制注入能在结局前收束为“差一点”。"
)
para(
    "不过，v107 的“导览层”还有几处没有跟上：快速版弹层的“关键节点”一览仍用旧文案，没写第 2 年 3 月的“遇见”；"
    "指南 T34 的均衡四维、T37/T38 的 3/4、T39 的“（差一点）”与实际读数不完全一致。这些不影响主流程，但会让验收者以为"
    "自己读的是旧版或数据有误。"
)
callout(
    "总体判断",
    "v107 的结构性修复通过；当前剩下的主要是“文案/指南与实跑对齐”，不是玩法阻断。"
)

doc.add_heading("1　完整版：4 个种子", level=1)
para("按指南第 21 章：2500/每天10/habit 3/女生/都可以/看缘分，__oyl.auto(84)。4 个种子结果如下，全部与指南主结论一致。")
seed_rows = [
    ("生日 3", "m18 第2年3月 遇见小白", "m19 第2年4月 在一起", "both-up", "love-graduation → together；after-grad m46 work"),
    ("生日 5", "m13 第2年10月 遇见小白", "m14 第2年11月 在一起", "both-up", "love-graduation → together；after-grad m47 work"),
    ("生日 6", "m18 第2年3月 遇见小白", "m19 第2年4月 在一起", "both-up", "love-graduation → together；after-grad m46 work"),
    ("生日 11", "m35 第3年8月 遇见小白", "m36 第4年9月 在一起", "both-up", "love-graduation → together；after-grad m47 work"),
]
add_table(["种子", "第一次遇见", "第一次 dating", "结局", "其它"], seed_rows, [2.2, 4.3, 4.0, 2.2, 5.7], font_size=8.1,
          caption="表 0　完整版 4 种子")
para(
    "结论：4/4 在第 3 年末前遇见（m13/m18/m35），4/4 最终 dating，无 crush；4/4 都触发 love-graduation 并收束到 both-up；"
    "after-grad 在 m46/m47 出现并写入 work。v107 的早遇/保底、crush 兜底、毕业抉择修复通过。",
    size=9.3, color=MUTED,
)

doc.add_heading("2　crush 兜底 / 恋爱意向", level=1)
para("2.1　强制 crush@83", style="Heading 2")
para(
    "按指南：__oyl.goto(83) → __oyl.prepRomance('crush',83,3) → __oyl.ending。结果：stage=null、flags.crushUnresolved=true，"
    "结局为“一个人也很好 / 有人走近过，你没让那一步发生”，romanceLog 写入“和小张差一点，最后没说出口”。"
    "不再出现“还在暧昧里”。"
)
para(
    "小口径差异：指南 T39 写“一个人也很好（差一点）”，实际标签是“一个人也很好”，"
    "“差一点”出现在标题/后文而不是标签；如果验收要按字面匹配，应把标签改成“一个人也很好（差一点）”或更新指南。",
    size=9.2, color=MUTED,
)

para("2.2　不谈恋爱 / 意向", style="Heading 2")
para(
    "设置 romanceIntent=none 后自动 84 月：romance 始终为空、noRomance=true；afterGrad 为 exam 时结局为考研上岸（符合指南“读研/备考仍按学术结局”）；"
    "把 afterGrad 改为 work 后，结局为“独行的七年 / 你选择了不谈恋爱”。身份页已提供“看缘分 / 大学里不谈恋爱”两个选项，"
    "并有“工作→独行的七年；读研/备考仍按学术结局”的提示。",
    size=9.4,
)
para(
    "注意：不谈恋爱不是“不结束”，而是按去向收束；这与指南一致，不再出现旧版“独行的四年”字样（当前实际为独行的七年）。",
    size=9.1, color=MUTED,
)

doc.add_heading("3　快速版：9 节点与揭示页", level=1)
para(
    "按真实按钮推进快速版均衡：实际节点序列为 0/1/13/18/19/30/32/45/46，共 9 个。"
    "m18 出现两张候选卡（选择 talka），m19 说开（confess），m45 毕业抉择（together），m46 毕业去向（grad）；"
    "m20 的手机节点因 m13 已处理 bigPhone 被跳过，m47 被 after-grad 填充跳过，m72/m74 因已 dating 跳过。"
)
node_rows = [
    ("1", "第1年9月", "开学采购", "首个节点保留完整分配器"),
    ("2", "第1年10月", "这学期更常去哪", "focus 文案已写“影响你遇见谁”"),
    ("3", "第2年10月", "手机", "big-phone"),
    ("4", "第2年3月", "遇见", "两张候选卡，选 talka"),
    ("5", "第2年4月", "要不要说开", "confess"),
    ("6", "第3年3月", "电脑", "big-pc"),
    ("7", "第3年5月", "实习提前批", "win-intern"),
    ("8", "第4年6月", "毕业前的岔路", "love-graduation → together"),
    ("9", "第4年7月", "毕业去向", "after-grad → grad"),
]
add_table(["节点", "日期", "事件", "实测"], node_rows, [1.2, 2.6, 5.0, 7.2], font_size=8.2,
          caption="表 1　v107 快速版 9 节点（均衡）")
para(
    "节点后进入长线、揭示页显示“你做了 9 次关键选择。”；随后进入结局（both-up）。揭示例句已从“两次选择”改为动态节点数，v106 修复生效。",
    size=9.3, color=MUTED,
)

doc.add_heading("4　测试直达：5 倾向与现金", level=1)
para("v107 快速版测试直达结果：与指南 T34 的结局/现金一致，且无负现金、负债 0。")
direct_rows = [
    ("均衡", "both-up", "0", "0", "学业 10 / 社交 6.5 / 经历 10 / 身体 2.6"),
    ("学业优先", "baoyan", "9,590", "0", "学业 10 / 社交 3.5 / 经历 10 / 身体 5.2"),
    ("恋爱优先", "together", "8,900", "0", "学业 1.4 / 社交 10 / 经历 10 / 身体 5"),
    ("体验优先", "together", "9,750", "0", "学业 1.4 / 社交 10 / 经历 10 / 身体 2.3"),
    ("省钱优先", "ontheroad", "11,330", "0", "学业 8 / 社交 0 / 经历 9 / 身体 10"),
]
add_table(["倾向", "结局", "终局现金", "负债", "终局四维"], direct_rows, [2.2, 3.2, 2.3, 1.7, 7.0], font_size=8.2,
          caption="表 2　测试直达 5 倾向（实测）")
para(
    "与指南 T34 的差异只有一处：指南写均衡“社交 10”，本轮实测为 6.5（学业 10 / 经历 10 / 身体 2.6 与指南一致）。"
    "其余四组四维与现金/负债/结局全部命中。指南 T34 的均衡社交值需要更新，或确认它对应的是另一个种子/版本。",
    size=9.2, color=MUTED,
)

doc.add_heading("5　v106 / v107 的其它验收点", level=1)
bullet("快速版揭示页：9 节点显示“你做了 9 次关键选择”；完整版由“你走完了这 84 个月”替代旧“两次选择”——不再出现数字矛盾。")
bullet("省钱直达终局现金 11,330、负债 0；5 倾向均无负现金月份。v106 的 moveToMoney/双重上限修复通过。")
bullet("快速版弹层已写“约 8–9 个节点”、habit=3、封面挑战会在进入时清空、默认恋爱意向看缘分；文案与行为一致。")
bullet("测试直达每项约 0.7–1.2 秒；快速版节点版实测 9 个；5 倾向均无 JS 异常。")
bullet("身份页恋爱意向、focus 五个选项的“更容易遇见谁”、pursued 具名与角色开场、meet A/B 候选卡、love-distance/love-future/love-parents 的场景化文本都已上线。")

doc.add_heading("6　仍未对齐的地方", level=1)
para("6.1　快速版弹层的“关键节点”一览仍是旧列表", style="Heading 2")
para(
    "弹层正文写“关键节点：开学采购 · 这学期更常去哪 · 手机 · 电脑 · 实习提前批 · 毕业前的岔路 · 毕业去向 · 有人先开口 / 要不要说开”，"
    "没有“遇见”；但实际快速版第 4、5 节点正是 m18 遇见、m19 要不要说开，指南 T32 也把“第2年3月 遇见 / 要不要说开”列入关键节点。"
    "玩家会按旧列表以为没有早期恋爱节点；这是当前最该改的文案。"
)
para("6.2　指南数值与实跑不一致", style="Heading 2")
bullet("T34：均衡社交写 10，实测 6.5（见 §4）。")
bullet("T37/T38：写 3/4 在第 4 年 6 月前 dating；实测 4/4 的首次 dating 为 m19/m14/m19/m36，按 m36 < m45 计应算 4/4。若指南把 m36 当“第4年9月”在 m45 后，需要补充日期口径，否则指标与样本表自相矛盾。")
bullet("T39：写 crush 兜底结局“一个人也很好（差一点）”；实际标签是“一个人也很好”，差一点只在标题/后文。")
bullet("指南仍列 5 个角色 × 5 生日 × 5 倾向未穷举；本轮同样只覆盖 4 种子、快速 9 节点、5 倾向直达，结论按这些样本成立。")
para("6.3　仍有模板感的内容", style="Heading 2")
para(
    "v107 重写了 meet/pursued/mine/friction/distance/future/parents/slow/dating，人物故事仍是最自然的部分；"
    "指南自己也承认 money-aa、money-gift、love-family、love-save 仍是模板，遇见簿常驻卡、真正的“换一个”重抽、租房提前也还没做。"
    "这些不影响本轮主验收，但“语言 AI 化”的残余主要就在这里。"
)

doc.add_heading("7　结论", level=1)
para(
    "v107 的主要修复通过：时间线前移与保底、crush 出口、A/B 候选、具名被追求、身份页恋爱意向、快速版 9 节点/揭示页、5 倾向现金与 v106 修复均成立；"
    "4 个种子全部 early meet + dating + both-up，无 crush，4/4 触发 love-graduation。"
)
para(
    "当前不需要再改玩法结构；建议先修快速版弹层关键节点列表，再更新指南 T34/T37/T38/T39 的数字/标签口径，最后拆掉 money-aa/gift/family/save 的模板文案并补遇见簿。",
    size=9.3, color=MUTED,
)

doc.add_heading("8　边界", level=1)
bullet("完整版 4 种子为自动 84 月跑测，不是 4 次真人逐月点击；快速版 9 节点用真实按钮推进；测试直达 5 倾向用真实按钮/调试。")
bullet("没有穷举 5 角色 × 5 生日 × 5 倾向；没有做真机/读屏/人工 4 分钟计时。")
bullet("指南 T34/T37/T38/T39 的差异已按实际读数标出；不排除指南保留了另一组种子或旧版读数。")
doc.save(OUT)
print(OUT)
'''

out = root / "build_v107_report.py"
out.write_text(prefix + body, encoding="utf-8")
print(out)
