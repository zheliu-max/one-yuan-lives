# -*- coding: utf-8 -*-
"""Builds the v96 verification report by reusing the v95 report helpers."""
from pathlib import Path

base = Path(__file__).with_name("build_v95_report.py").read_text(encoding="utf-8")
prefix = base.split("\ndoc = Document()", 1)[0]
prefix = prefix.replace("report_assets_v95", "report_assets_v96")
prefix = prefix.replace("一块钱的两万种人生_v95_回归复测报告.docx", "一块钱的两万种人生_v96_验收复测报告.docx")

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
hr = hp.add_run("一块钱的两万种人生  ·  v96 验收复测报告")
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
r = p.add_run("AI 创客大赛 · 数字内容与创意表达类  /  v95 报告后续")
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
r = p.add_run("v96 验收复测报告")
set_run_font(r, "微软雅黑", 16, bold=True, color=INK)

p = doc.add_paragraph()
p.paragraph_format.space_after = Pt(12)
r = p.add_run("确认框回归 · 借前披露 · D8/D9 · 关键回归烟测")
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
qr = qp.add_run("「共享确认框还在，\n7% 也写清楚了。」")
set_run_font(qr, "微软雅黑", 13.2, bold=True, color="F4E7D2")
qp2 = qc.add_paragraph()
qp2.paragraph_format.space_after = Pt(0)
qr2 = qp2.add_run("v96 修复验证  ·  独立复测")
set_run_font(qr2, "等线", 8.5, color="BFAE96")
doc.add_paragraph().paragraph_format.space_after = Pt(4)

meta_rows = [
    ("测试对象", "https://one-yuan-lives.poteto.best  ·  app.js?v=96，data/*.js?v=96"),
    ("依据文档", "《M1-M4改动说明与测试指引_v96.docx》；《…v95_回归复测报告.docx》"),
    ("测试日期", "2026-12-17（Asia/Shanghai）"),
    ("测试方式", "无头 Edge + CDP；本地镜像注入 __probe；真实 UI 点击；分享/自动局/低分样本烟测"),
    ("覆盖范围", "D9；D8；D1 分享四例；D2 事件；D4 账单；C9 低分样本；借前披露"),
    ("报告结论", "D9 通过；v95 的 P1 确认框回归已修复；无新增阻断；仅余一处 P3 文案残余与人工项"),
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
r = p.add_run("本报告未修改线上或线下游戏逻辑；所有结论来自 v96 的公开页面、调试接口与本地镜像测试。")
set_run_font(r, "等线", 8.6, italic=True, color=MUTED)

doc.add_page_break()

# ---------------- SUMMARY ----------------
doc.add_heading("摘要", level=1)
para(
    "v96 的修复经复核是有效的：v95 复测发现的唯一新增 P1 回归——借钱弹窗误删共享确认框 #payConfirm——已经修好。"
    "真实点击路径为：点击首月 500 元采购 → 弹出共享确认 → 确认 → 借钱弹窗；打开借钱弹窗、按 Esc、选网贷后，"
    "#payConfirm 始终存在；再次点击事件仍会弹共享确认；把应急金设为 1,000 后点击双十一，也能看到“动用应急备用金”确认。",
)
para(
    "借前披露也已补齐：弹窗现在写“网贷每月 2% 利息；若当月现金 < 200，再加收 5% 逾期（合计约 7%/月）”。"
    "实测选网贷后首月债务 online=503（470 元 + 首月 7%），与披露一致；1200 生存零额度仍只显示“买不起”且 #payConfirm 仍在。"
    "分享四例、D2 事件、D4 1200 首月账单、C9 低分样本（17 分、网贷 5,178）在 v96 烟测中保持不变；未发现新的 JS 异常。",
)
callout(
    "总体判断",
    "v96 可以作为 v95 复测问题的关闭版本：P1 确认框回归已修复，7% 披露已补齐，分享/自动局/低分样本未见回归。"
    "仅余一处 P3 文案：借前共享确认仍只写 2%，到最终借钱选择弹窗才出现 5%/7%；D5 自然分手、D7 多组合、"
    "真机/价格双人复核仍按指南保留人工。",
)

para("修复对照", style="Heading 2")
fix_rows = [
    ("#payConfirm 被误删", "改为 .pay-confirm:not(#payConfirm)；共享确认框保留", "通过：打开/关闭/选源后均存在", "通过"),
    ("5% 逾期未披露", "借钱弹窗写 2%+5%、合计约 7%/月", "通过：470→503 与披露一致", "通过"),
    ("借前共享确认文案", "仍写“网贷每月 2% 利息”", "最终选择弹窗已有 7%；共享确认未同步", "P3 残余"),
    ("D5 还款算术", "指南改为现金 200、余债 220", "与代码一致", "已更正"),
    ("§8 网贷持续增长", "改写为春节前增长、春节入账清偿", "与默认 1200 路径一致", "已更正"),
]
add_table(["v95 复测问题", "v96 处理", "本轮实测", "结果"], fix_rows,
          [3.5, 6.2, 5.4, 1.5], font_size=8.3, status_col=3,
          caption="表 0　v96 修复对照")

doc.add_page_break()

# ---------------- D9 ----------------
doc.add_heading("1　D9：确认框回归（v96 新增）", level=1)
para(
    "测试档：1200 普通，首月 500 元采购。下表每一步都通过真实 UI 点击完成；共享确认框是页面原有的 #payConfirm，"
    "借钱弹窗是动态创建的 .pay-confirm[role=dialog]。"
)
d9_rows = [
    ("打开借钱弹窗前", "#payConfirm 存在且 hidden=true", "正常"),
    ("点击采购选项", "共享确认显示；文案“现金和口袋都不够了，还差 470 元”；确认框存在", "通过"),
    ("点“还是用”", "进入借钱弹窗；文案含 2%+5%、合计约 7%/月；#payConfirm 仍存在", "通过"),
    ("按 Esc", "借钱弹窗关闭；#payConfirm 仍存在且 hidden=true", "通过"),
    ("再次点击采购选项", "共享确认再次显示；不是静默放行", "通过"),
    ("再次确认并选网贷", "debt.online=503；#payConfirm 仍存在；无残留借钱弹窗", "通过"),
    ("把应急金设为 1,000 后点双十一", "出现“动用应急备用金 420 元”确认；页脚有“算了/还是用”", "通过"),
]
add_table(["步骤", "观察", "结果"], d9_rows,
          [4.2, 10.2, 1.7], font_size=8.5, status_col=2,
          caption="表 1　D9 真实点击序列")
para(
    "补充：v95 的回归根源是删除 .pay-confirm 时命中了排在前面的静态 #payConfirm；v96 的清理已改为 "
    "document.querySelectorAll('.pay-confirm:not(#payConfirm)')，只删上一轮借款弹窗。"
    "实际点击中，#payConfirm 在弹窗打开、Esc、选网贷、零额度、应急金确认等状态均保留。",
)
add_picture(ASSETS / "borrow_v96_popup_crop.png", 11.0,
            "图 1　v96 借钱弹窗：已披露“2% 利息 + 现金 <200 加收 5% 逾期（合计约 7%/月）”")

# ---------------- D8 & SMOKE ----------------
doc.add_heading("2　D8 与关键回归烟测", level=1)

para("2.1　D8：焦点、Esc、零额度", style="Heading 2")
d8_rows = [
    ("1200 采购弹出借钱弹窗", "焦点进入弹窗并落在“算了，不买了”；role=dialog、aria-modal=true", "通过"),
    ("按 Esc", "弹窗关闭；#payConfirm 仍存在", "通过"),
    ("1200 生存零额度", "只显示“本局不能借钱”和“买不起，这次就算了”；payConfirm 仍存在", "通过"),
]
add_table(["场景", "观察", "结果"], d8_rows, [4.6, 10.0, 1.6],
          font_size=8.5, status_col=2, caption="表 2　D8 无障碍与零额度")

para("2.2　分享、事件、账单与低分样本", style="Heading 2")
smoke_rows = [
    ("D1 分享四例", "1800/2500/1200 生存/1500 逆袭；清空本机进度后打开链接，现金/钱袋/恋爱花销/毕业去向/评分/结局文案一致；坏链接回封面", "通过"),
    ("D2 一次性事件", "1500 逆袭与 2500 平衡自动局：手机/电脑/相机/实习/毕业去向均出现；1500 毕业 46、2500 毕业 47；自动局 0 个借钱弹窗", "通过"),
    ("D4 首月账单", "1200：收入 1200 / 固定 1170 / 每天省下 30 / 结余 0 / 现金 0 / 钱袋 30；现金不为负", "通过"),
    ("C9 低分样本", "1500 逆袭 84 月：17 分；负债 5178（全部网贷）；结局“身体先亮了红灯”；逾期 true", "通过"),
    ("运行时", "上述测试无未捕获 JS 异常；分享链接长度约 7.1–7.7KB", "通过"),
]
add_table(["项目", "本轮 v96 观察", "结果"], smoke_rows,
          [2.8, 12.1, 1.7], font_size=8.4, status_col=2,
          caption="表 3　v96 回归烟测")
para(
    "说明：v96 的代码改动集中在 askBorrow 的清理选择器与借款弹窗文案；上述烟测用于确认这些改动没有波及"
    "分享、事件调度、账单、评分与成就。D5 自然分手点击、D7 高学业期末/多组合剧情、真机/价格复核仍按指南人工处理。",
)

# ---------------- RESIDUAL ----------------
doc.add_heading("3　残余与人工项", level=1)

para("P3：借前共享确认的文案未同步 7%", style="Heading 2")
para(
    "共享确认（点击采购选项后、借钱弹窗之前）仍写“只能借钱：家里 → 朋友 → 网贷，各有上限（3,600 / 2,000 / 1,000），"
    "网贷每月 2% 利息。”最终借钱弹窗才出现 5% 逾期/约 7%/月。由于玩家必须经过最终借钱弹窗再选来源，"
    "7% 信息不会完全缺失；但两张连续的提示口径不一致。建议把共享确认中的网贷说明同步为“2% + 现金<200 加收 5%，"
    "合计约 7%/月”，或至少注明“详见下一步借钱选择”。"
)
para(
    "其余人工项：D5 自然分手点击（自动路径 love-save m66 后未自然接分手，需 money-break/love-distance 的“分开”）；"
    "D7 高学业期末优先级 2 可能被抢占与多组合抽查；真机/触摸/读屏/窄屏与借钱弹窗/确认框回归；价格双人复核；"
    "旧 relations/friends 并存、单图场景补图（指南标不阻塞）。",
)

doc.add_heading("4　结论", level=1)
callout(
    "建议验收口径",
    "v96 关闭了 v95 复测的 P1 确认框回归与 P2 借前披露；D1/D2/D4/D8/D9、分享四例、低分样本均通过本轮烟测，"
    "未发现新的阻断。建议：把共享确认的 2% 文案列为 P3 文案修正；D5/D7 与真机/价格继续人工；之后可进入最终验收。",
)
para(
    "最终判断：v96 在本轮测试范围内可视为“无新增代码阻断”。唯一值得再改的是借前共享确认的网贷说明，"
    "让玩家在第一次确认时就看到 5%/7%，而不是在第二个弹窗才看到。",
)

doc.save(OUT)
print(OUT)
'''

out = Path(__file__).with_name("build_v96_report.py")
out.write_text(prefix + body, encoding="utf-8")
print(out)
