from docx import Document
import json
import sys

sys.stdout.reconfigure(encoding="utf-8", errors="replace")

path = r"C:\Users\SEZ\Desktop\M1-M4改动说明与测试指引_v94.docx"
doc = Document(path)
lines = []
for p in doc.paragraphs:
    t = p.text.strip()
    if t:
        lines.append(t)
print("PARAGRAPHS", len(lines))
print("\n".join(lines))
print("\nTABLES", len(doc.tables))
for i, table in enumerate(doc.tables):
    print("\n=== TABLE", i, "rows", len(table.rows), "cols", len(table.columns))
    for row in table.rows:
        cells = [c.text.replace("\n", " / ").strip() for c in row.cells]
        print(" | ".join(cells))
