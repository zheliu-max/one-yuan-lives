import sys
from pathlib import Path
sys.stdout.reconfigure(encoding="utf-8")
p = Path(r"C:\Users\SEZ\Documents\deepseek-harness\default-workspace\build_v97_report.py")
t = p.read_text(encoding="utf-8")
parts = t.split("doc.add_page_break()")
# Keep the cover and summary breaks; let all later sections flow.
t2 = "doc.add_page_break()".join(parts[:3]) + "".join(parts[3:])
# The join above needs the separator for the kept breaks; reconstruct carefully.
if len(parts) > 2:
    t2 = parts[0] + "doc.add_page_break()" + parts[1] + "doc.add_page_break()" + "".join(parts[2:])
else:
    t2 = t
p.write_text(t2, encoding="utf-8")
print("breaks before", len(parts) - 1, "after", t2.count("doc.add_page_break()"))
