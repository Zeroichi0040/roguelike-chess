#!/usr/bin/env python3
"""Pack src/ and assets/ into one offline file: mini-chess.html"""
import base64, json
from pathlib import Path

ROOT = Path(__file__).parent

def data_uri(path, mime):
    return f"data:{mime};base64," + base64.b64encode(path.read_bytes()).decode()

def read(name):
    return (ROOT / "src" / name).read_text(encoding="utf-8")

PIECES = {"wK": "white-king", "wP": "white-pawn", "bK": "black-king", "bP": "black-pawn"}
img = {k: data_uri(ROOT / f"assets/pieces/{v}.svg", "image/svg+xml") for k, v in PIECES.items()}
script = f"const IMG={json.dumps(img)};\n" + read("rules.js") + read("ui.js")
html = read("index.html").replace("/*STYLE*/", read("style.css")).replace("/*SCRIPT*/", script)
(ROOT / "mini-chess.html").write_text(html, encoding="utf-8", newline="\n")
print("built mini-chess.html")
