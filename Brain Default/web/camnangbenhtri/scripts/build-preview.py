"""Dựng bản xem thử chạy qua link chia sẻ Javis (/s/<slug>/), chưa cần tên miền.
Lấy dist/ (build thường), đổi mỗi thư mục/index.html thành file .html và sửa đường dẫn tuyệt đối.
Chạy: npm run build && python3 scripts/build-preview.py
"""
import re, shutil, sys
from pathlib import Path

BASE = "/s/camnangbenhtri/"
root = Path(__file__).resolve().parent.parent
dist, out = root / "dist", root / "preview"
if out.exists():
    shutil.rmtree(out)
out.mkdir()

def target(rel: str) -> str:
    """'/bai-viet/x/' -> 'bai-viet/x.html', '/' -> '' (trang chủ)."""
    path, _, frag = rel.partition("#")
    path = path.strip("/")
    if path and not Path(path).suffix:
        path += ".html"
    return path + ("#" + frag if frag else "")

def fix(html: str) -> str:
    html = re.sub(r'(href|src)="/(?!/)([^"]*)"', lambda m: f'{m.group(1)}="{BASE}{target("/" + m.group(2))}"', html)
    return html.replace("<head>", '<head><meta name="robots" content="noindex">', 1)

for f in dist.rglob("*"):
    if f.is_dir():
        continue
    rel = f.relative_to(dist)
    if f.suffix == ".html":
        if rel.name == "index.html" and rel.parent != Path("."):
            dest = out / (str(rel.parent) + ".html")
        else:
            dest = out / rel
        dest.parent.mkdir(parents=True, exist_ok=True)
        dest.write_text(fix(f.read_text(encoding="utf-8")), encoding="utf-8")
    else:
        dest = out / rel
        dest.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(f, dest)
print("preview ok:", sum(1 for _ in out.rglob("*.html")), "trang")
