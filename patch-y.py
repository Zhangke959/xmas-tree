import io
p = r"D:\money\xmas\src\scene\aurora.ts"
s = io.open(p, encoding="utf-8").read()
s = s.replace("? LAYOUT.height * .305", "? LAYOUT.height * .288")
io.open(p, "w", encoding="utf-8", newline="\n").write(s)
print("ok")
