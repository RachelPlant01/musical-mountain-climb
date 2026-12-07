"""Build the single-file app.

Edit the files in src/ (index.html, css/style.css, js/*.js), then run:
    python3 tools/build.py
This inlines the CSS and JavaScript into ONE file, index.html, in the app folder.
That single file is what GitHub Pages, the Streamlit wrapper and the offline (PWA) version use.
"""
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "src"

html = (SRC / "index.html").read_text(encoding="utf-8")

def inline_css(m):
    css = (SRC / m.group(1)).read_text(encoding="utf-8")
    return "<style>\n" + css + "\n</style>"

def inline_js(m):
    js = (SRC / m.group(1)).read_text(encoding="utf-8")
    return "<script>\n" + js.replace("</script", "<\\/script") + "\n</script>"

html = re.sub(r'<link rel="stylesheet" href="([^"]+)">', inline_css, html)
html = re.sub(r'<script src="([^"]+)"></script>', inline_js, html)
html = html.replace("<!doctype html>", "<!doctype html>\n<!-- BUILT FILE: do not edit. Edit src/ and run python3 tools/build.py -->", 1)

out = ROOT / "index.html"
out.write_text(html, encoding="utf-8")
print(f"Built {out} ({len(html)//1024} KB)")

# Teacher view: same app, everything unlocked, answers available, separate saved progress.
teacher = html.replace("<title>The Musical Mountain Climb</title>", "<title>Teacher view – The Musical Mountain Climb</title>", 1)
teacher = teacher.replace('<link rel="manifest" href="manifest.webmanifest">', '<meta name="robots" content="noindex">', 1)
teacher = teacher.replace("<script>", "<script>window.MMC_TEACHER = true;</script>\n<script>", 1)
tout = ROOT / "teacher.html"
tout.write_text(teacher, encoding="utf-8")
print(f"Built {tout}")
