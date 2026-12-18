import io
path = r"D:\money\xmas\src\scene\aurora.ts"
src = io.open(path, encoding="utf-8").read()
old = "tall: { treeFrac: .79, baseFrac: .69, titleFrac: .916, titleWidth: .52, auroraBottom: .40, snow: 150 },"
new = "tall: { treeFrac: .79, baseFrac: .69, titleFrac: .872, titleWidth: .52, auroraBottom: .40, snow: 150 },"
assert old in src
io.open(path, "w", encoding="utf-8", newline="\n").write(src.replace(old, new))
print("ok")
