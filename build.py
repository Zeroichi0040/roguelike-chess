#!/usr/bin/env python3
"""Pack src/ and assets/ into one offline file: mini-chess.html"""
import base64, json, re
from pathlib import Path

ROOT = Path(__file__).parent

def data_uri(path, mime):
    return f"data:{mime};base64," + base64.b64encode(path.read_bytes()).decode()

def read(name):
    return (ROOT / "src" / name).read_text(encoding="utf-8")

rules = read("rules.js")
# Bundle the icons the piece registry names (icon:"king" -> white-king.svg and black-king.svg).
icons = sorted(set(re.findall(r'icon:"([a-z]+)"', rules)))
img = {f"{side}-{icon}": data_uri(ROOT / f"assets/pieces/{side}-{icon}.svg", "image/svg+xml")
       for icon in icons for side in ("white", "black")}
script = f"const IMG={json.dumps(img)};\n" + rules + read("ui.js")
html = read("index.html").replace("/*STYLE*/", read("style.css")).replace("/*SCRIPT*/", script)
(ROOT / "mini-chess.html").write_text(html, encoding="utf-8", newline="\n")
print("built mini-chess.html")
