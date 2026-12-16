"""Browser tests, run offline. Build first: python3 build.py && python3 tests/test_game.py"""
import json
import re
from pathlib import Path
from playwright.sync_api import sync_playwright

URL = (Path(__file__).resolve().parent.parent / "mini-chess.html").as_uri()
E = ["", "", ""]

def new_page(b, **kw):
    ctx = b.new_context(viewport={"width": 400, "height": 800}, **kw)
    ctx.set_offline(True)
    g = ctx.new_page(); g.errs = []
    g.on("pageerror", lambda e: g.errs.append(str(e)))
    g.on("console", lambda m: g.errs.append(m.text) if m.type == "error" else None)
    g.goto(URL)
    return g

def cell(r, c): return f'[data-r="{r}"][data-c="{c}"]'
def card(t): return f'#cards .card[data-t="{t}"]'

def start(g):
    """Both sides press Ready with the remembered layout."""
    g.click("#ready"); g.click("#ready")
    assert g.inner_text("#status") == "White to move"

def setup(g, rows, turn="w"):
    g.evaluate("([r,t])=>{game.board=r;game.turn=t;game.winner=null;phase='play';render()}", [rows, turn])

def test_rules(p):
    b = p.chromium.launch(); g = new_page(b)
    st = lambda: g.inner_text("#status")
    def mv(a, z):
        for r, c in (a, z): g.click(cell(r, c))
    assert g.evaluate("document.documentElement.scrollHeight<=800")
    assert g.evaluate("[...document.querySelectorAll('.sq img')].every(i=>i.naturalWidth>0)")
    assert g.locator(".sq img").count() == 8
    start(g)
    g.click(cell(4, 1)); assert g.locator(".move").count() == 1 and g.locator(".capture").count() == 0
    g.click(cell(4, 1)); assert g.locator(".sel").count() == 0
    mv((4, 1), (3, 1)); assert st() == "Black to move"
    mv((1, 0), (2, 0)); mv((3, 1), (2, 1)); mv((2, 0), (3, 0)); assert st() == "White to move"
    g.click("#undo"); assert st() == "Black to move"
    # kings side by side, then a king capture ends the game
    setup(g, [E, ["", "bK", "bP"], E, ["", "wK", ""], ["wP", "", ""], E])
    mv((3, 1), (2, 1)); assert st() == "Black to move"
    mv((1, 1), (2, 1)); assert st() == "Black wins: king captured!", st()
    g.click("#undo"); assert st() == "Black to move"
    # a pawn reaching the far row wins, for either side
    setup(g, [E, ["wP", "", ""], ["", "", "bK"], ["", "", "bP"], E, ["", "wK", ""]])
    mv((1, 0), (0, 0)); assert st() == "White wins: pawn reached the end!", st()
    g.click("#undo"); assert st() == "White to move"
    setup(g, [["", "bK", ""], E, E, ["", "", "wP"], ["bP", "", ""], ["", "", "wK"]], "b")
    mv((4, 0), (5, 0)); assert st() == "Black wins: pawn reached the end!", st()
    # draw when the last pawns are gone
    setup(g, [["", "bK", ""], E, ["", "bP", ""], ["", "wK", ""], E, E])
    mv((3, 1), (2, 1)); assert st() == "Draw: only kings left", st()
    g.click("#restart"); assert st() == "White: arrange your pieces"
    assert not g.errs, g.errs
    b.close()

def test_controls(p):
    b = p.chromium.launch(); g = new_page(b); start(g)
    st = lambda: g.inner_text("#status")
    def xy(r, c):
        q = g.locator(cell(r, c)).bounding_box(); return q["x"] + q["width"] / 2, q["y"] + q["height"] / 2
    def click(r, c): g.mouse.click(*xy(r, c))
    def drag(a, z, button="left"):
        g.mouse.move(*xy(*a)); g.mouse.down(button=button); g.mouse.move(*xy(*z), steps=6); g.mouse.up(button=button)
    ev = g.evaluate
    drag((4, 1), (3, 1)); assert st() == "Black to move"
    drag((1, 0), (4, 0)); assert st() == "Black to move" and ev("game.board[1][0]") == "bP"  # illegal drop
    g.mouse.move(*xy(1, 0)); g.mouse.down(); g.mouse.move(2, 2, steps=4); g.mouse.up()
    assert ev("game.board[1][0]") == "bP" and g.locator(".ghost").count() == 0
    drag((4, 0), (3, 0)); assert ev("game.board[4][0]") == "wP"  # not White's turn
    click(1, 0); click(2, 0); assert st() == "White to move"
    assert ev("document.getAnimations().length") == 1
    drag((5, 1), (2, 2), "right"); g.mouse.click(*xy(3, 2), button="right")
    assert g.locator("#arrows line").count() == 1 and g.locator(".mark").count() == 1
    g.mouse.move(*xy(4, 1)); drag((4, 2), (1, 1), "right")
    drag((5, 1), (2, 2), "right"); assert g.locator("#arrows line").count() == 1
    click(0, 0); assert g.locator("#arrows line").count() == 0 and g.locator(".mark").count() == 0
    g.mouse.move(*xy(4, 0)); g.mouse.down(); g.mouse.move(*xy(3, 0), steps=6)
    g.mouse.down(button="right"); g.mouse.up(button="right"); g.mouse.up()
    assert st() == "White to move" and g.locator(".ghost").count() == 0
    click(4, 0); click(4, 0); assert g.locator(".sel").count() == 0
    drag((4, 0), (3, 0)); g.click("#undo"); assert st() == "White to move"
    setup(g, [E, ["", "bK", ""], ["", "wK", ""], E, ["wP", "", ""], ["", "", "bP"]])
    drag((2, 1), (1, 1)); assert "White wins" in st()
    g.focus(cell(1, 1)); g.click("#restart"); start(g)
    g.focus(cell(4, 1)); g.keyboard.press("Enter"); g.focus(cell(3, 1)); g.keyboard.press("Enter")
    assert st() == "Black to move"
    assert not g.errs, g.errs
    # touch drag
    t = new_page(b, has_touch=True, is_mobile=True); start(t)
    g = t; c = t.context.new_cdp_session(t)
    def touch(kind, pt=None):
        c.send("Input.dispatchTouchEvent", {"type": kind, "touchPoints": [{"x": pt[0], "y": pt[1]}] if pt else []})
    a, z = xy(4, 1), xy(3, 1); touch("touchStart", a)
    for i in range(1, 6): touch("touchMove", (a[0] + (z[0] - a[0]) * i / 5, a[1] + (z[1] - a[1]) * i / 5))
    touch("touchEnd"); assert t.inner_text("#status") == "Black to move"
    b.close()

def test_prep(p):
    b = p.chromium.launch(); g = new_page(b)
    st = lambda: g.inner_text("#status")
    ev = g.evaluate
    assert st() == "White: arrange your pieces" and g.locator("#cards").is_visible()
    assert g.inner_text("#title") == "Mini Chess 3\u00d76" and g.title() == "Mini Chess 3x6"
    assert g.locator("#cards .card").count() == ev("Object.keys(PIECES).length")  # cards follow the registry
    assert re.fullmatch(r"\d:\d\d", g.inner_text("#timer")) and g.input_value("#secs") == "30"
    assert g.locator(card("K")).is_disabled() and g.locator(card("P")).is_disabled()  # classic layout is full
    assert g.locator(".sq.dim").count() == 12 and g.locator("#undo").is_hidden()
    g.click("#clear")
    assert ev("game.board[4].concat(game.board[5]).every(p=>p==='')") and ev("game.board[0][1]") == "bK"
    assert g.locator("#ready").is_disabled() and g.inner_text(card("P") + " .cnt") == "\u00d73"
    # card hover grows, selecting highlights, leaving shrinks but keeps the highlight
    scale = lambda: ev("new DOMMatrix(getComputedStyle(document.querySelector('#cards .card[data-t=\"P\"]')).transform).a")
    g.hover(card("P")); g.wait_for_timeout(350); assert scale() > 1
    g.click(card("P")); g.mouse.move(5, 5); g.wait_for_timeout(350)
    assert scale() == 1 and g.locator(card("P") + ".sel").count() == 1
    # preview: transparent on valid cells, red on invalid ones
    g.hover(cell(4, 0)); assert g.locator(".pv").count() == 1 and g.locator(".pv.bad").count() == 0
    for r, c in [(2, 0), (1, 0), (0, 0)]:
        g.hover(cell(r, c)); assert g.locator(".pv.bad").count() == 1, (r, c)
    for c in range(3): g.click(cell(4, c))
    assert ev("game.board[4].join()") == "wP,wP,wP"
    assert g.locator(card("P")).is_disabled() and g.locator(".card.sel").count() == 0
    g.hover(cell(4, 1)); g.click(cell(4, 0), button="right"); assert ev("game.board[4][0]") == ""
    assert g.inner_text(card("P") + " .cnt") == "\u00d71" and not g.locator(card("P")).is_disabled()
    g.click(card("P")); g.keyboard.press("Escape"); assert g.locator(".card.sel").count() == 0
    g.click(card("K")); g.click(cell(5, 1)); assert ev("game.board[5][1]") == "wK" and g.locator("#ready").is_enabled()
    g.click("#ready")
    assert st() == "Black: arrange your pieces" and g.get_attribute("#cards", "data-side") == "b"
    assert g.locator(".sq.dim").count() == 12
    g.click("#clear"); assert ev("game.board[0].concat(game.board[1]).every(p=>p==='')") and ev("game.board[5][1]") == "wK"
    # time running out with no king auto-places it and starts the game
    ev("deadline=Date.now()-1"); g.wait_for_timeout(600)
    assert st() == "White to move" and ev("game.board[0][1]") == "bK"
    # the layout is restored for the next game, and survives a reload
    g.click("#restart"); assert st() == "White: arrange your pieces"
    assert ev("JSON.stringify(game.board)") == ev("JSON.stringify(layout)") and ev("game.board[4][0]") == "" and ev("game.board[4][1]") == "wP"
    g.fill("#secs", "45"); g.locator("#secs").evaluate("e=>e.blur()")
    g.reload(); assert g.input_value("#secs") == "45" and ev("game.board[4][0]") == "" and ev("game.board[0][1]") == "bK"
    assert ev("game.board[1].every(p=>p==='')")
    assert not g.errs, g.errs
    # on touch, tapping a placed piece (no card selected) removes it
    t = new_page(b, has_touch=True)
    t.tap(cell(4, 0)); assert t.evaluate("game.board[4][0]") == ""
    t.tap(card("P")); t.tap(cell(4, 0)); assert t.evaluate("game.board[4][0]") == "wP"
    b.close()

with sync_playwright() as p:
    for test in (test_rules, test_controls, test_prep):
        test(p); print("passed:", test.__name__)
