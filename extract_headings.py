from docx import Document
import sys
sys.stdout.reconfigure(encoding="utf-8", errors="replace")
doc = Document(r"C:\Users\SEZ\Desktop\M1-M4改动说明与测试指引_v94.docx")
for p in doc.paragraphs:
    if p.style and p.style.name.startswith("Heading"):
        print(p.style.name, "|", p.text.strip())
