import re, sys
sys.stdout.reconfigure(encoding="utf-8")
t = open(r"C:\Users\SEZ\Documents\deepseek-harness\default-workspace\oyl\app.js", encoding="utf-8").read()
for m in re.finditer(r"\{[^{}]*?label:\s*'([^']+)'[^{}]*?sub:\s*'([^']*)'[^{}]*?gain:\s*(\d+)", t):
    line = t.count("\n", 0, m.start()) + 1
    print(line, "|", m.group(1), "|", m.group(2), "| gain", m.group(3))
print("--- gain occurrences ---")
for m in re.finditer(r"gain:\s*(\d+)", t):
    line = t.count("\n", 0, m.start()) + 1
    print(line, m.group(0))
