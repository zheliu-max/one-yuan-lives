from docx import Document
import sys
sys.stdout.reconfigure(encoding="utf-8", errors="replace")
doc = Document(r"C:\Users\SEZ\Desktop\M1-M4改动说明与测试指引_v94.docx")
for ti, table in enumerate(doc.tables):
    print(f"\n===== TABLE {ti} ({len(table.rows)}x{len(table.columns)}) =====")
    for row in table.rows:
        print(" || ".join(c.text.replace("\n", " / ").strip() for c in row.cells))
