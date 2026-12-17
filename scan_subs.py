import re, sys
sys.stdout.reconfigure(encoding="utf-8")
t = open(r"C:\Users\SEZ\Documents\deepseek-harness\default-workspace\oyl\app.js", encoding="utf-8").read()
for m in re.finditer(r"sub:\s*'([^']*)'", t):
    s = m.group(1)
    if s.rstrip().endswith("+") or s.rstrip().endswith("−") or "+'" in s or "−'" in s:
        line = t.count("\n", 0, m.start()) + 1
        print(line, repr(s))
print("--- labels/sub suspicious ---")
for m in re.finditer(r"(label|sub):\s*'([^']*)'", t):
    s = m.group(2)
    if any(x in s for x in ["安全", "交心", "越界", "看你们", "可能", "概率", "随机"]):
        line = t.count("\n", 0, m.start()) + 1
        print(line, m.group(1), repr(s))
