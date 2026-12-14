"""Browser tests, run offline. Build first: python3 build.py && python3 tests/test_game.py"""
from pathlib import Path
from playwright.sync_api import sync_playwright

URL = (Path(__file__).resolve().parent.parent / "mini-chess.html").as_uri()

def test_rules(p):
    b=p.chromium.launch(); ctx=b.new_context(viewport={"width":400,"height":800}); ctx.set_offline(True)
    g=ctx.new_page(); errs=[]; g.on("pageerror",lambda e:errs.append(str(e))); g.on("console",lambda m:errs.append(m.text) if m.type=="error" else None)
    g.goto(URL)
    st=lambda:g.inner_text("#status")
    def mv(a,b_):
        for r,c in (a,b_): g.click(f'[data-r="{r}"][data-c="{c}"]')
    assert g.evaluate("[...document.images].every(i=>i.naturalWidth>0)") and g.locator("img").count()==8
    g.click('[data-r="4"][data-c="1"]'); assert g.locator(".move").count()==1 and g.locator(".capture").count()==0
    pass; g.click('[data-r="4"][data-c="1"]'); assert g.locator(".sel").count()==0
    mv((4,1),(3,1)); assert st()=="Black to move"
    mv((1,0),(2,0)); mv((3,1),(2,1)); 
    mv((2,0),(3,0)); assert st()=="White to move"
    g.click("#undo"); assert st()=="Black to move"
    # kings adjacent, then capture
    g.evaluate("board=[['','',''],['','bK',''],['','',''],['','wK',''],['','',''],['','','']];turn='w';winner=null;render()")
    mv((3,1),(2,1)); assert st()=="Black to move"
    mv((1,1),(2,1)); assert st()=="Black wins: king captured!", st()
    g.click("#undo"); assert st()=="Black to move"
    g.click("#restart"); assert st()=="White to move"
    assert g.evaluate("document.documentElement.scrollHeight<=800") and not errs, errs
    b.close()

def test_controls(p):
    b=p.chromium.launch()
    ctx=b.new_context(viewport={"width":400,"height":800}); ctx.set_offline(True)
    g=ctx.new_page(); errs=[]; g.on("pageerror",lambda e:errs.append(str(e))); g.on("console",lambda m:errs.append(m.text) if m.type=="error" else None)
    g.goto(URL)
    st=lambda:g.inner_text("#status")
    def xy(r,c):
        q=g.locator(f'[data-r="{r}"][data-c="{c}"]').bounding_box(); return q["x"]+q["width"]/2,q["y"]+q["height"]/2
    def click(r,c): g.mouse.click(*xy(r,c))
    def drag(a,z,button="left"):
        g.mouse.move(*xy(*a)); g.mouse.down(button=button); g.mouse.move(*xy(*z),steps=6); g.mouse.up(button=button)
    ev=g.evaluate
    drag((4,1),(3,1)); assert st()=="Black to move"
    drag((1,0),(4,0)); assert st()=="Black to move" and ev("board[1][0]")=="bP"   # illegal drop
    g.mouse.move(*xy(1,0)); g.mouse.down(); g.mouse.move(2,2,steps=4); g.mouse.up(); assert ev("board[1][0]")=="bP" and g.locator(".ghost").count()==0
    drag((4,0),(3,0)); assert ev("board[4][0]")=="wP"  # not White's turn
    click(1,0); click(2,0); assert st()=="White to move"
    assert ev("document.getAnimations().length")==1
    drag((5,1),(2,2),"right"); click_=g.mouse.click(*xy(3,2),button="right")
    assert g.locator("#arrows line").count()==1 and g.locator(".mark").count()==1
    g.mouse.move(*xy(4,1)); drag((4,2),(1,1),"right")
    pass
    drag((5,1),(2,2),"right"); assert g.locator("#arrows line").count()==1
    click(0,0); assert g.locator("#arrows line").count()==0 and g.locator(".mark").count()==0
    g.mouse.move(*xy(4,0)); g.mouse.down(); g.mouse.move(*xy(3,0),steps=6); pass
    g.mouse.down(button="right"); g.mouse.up(button="right"); g.mouse.up(); assert st()=="White to move" and g.locator(".ghost").count()==0
    click(4,0); click(4,0); assert g.locator(".sel").count()==0
    drag((4,0),(3,0)); g.click("#undo"); assert st()=="White to move"
    ev("board=[['','',''],['','bK',''],['','wK',''],['','',''],['','',''],['','','']];turn='w';winner=null;render()")
    drag((2,1),(1,1))
    assert "White wins" in st()
    g.focus('[data-r="1"][data-c="1"]'); g.click("#restart")
    g.focus('[data-r="4"][data-c="1"]'); g.keyboard.press("Enter"); g.focus('[data-r="3"][data-c="1"]'); g.keyboard.press("Enter"); assert st()=="Black to move"
    assert not errs,errs
    # touch drag
    t=b.new_context(viewport={"width":400,"height":800},has_touch=True,is_mobile=True).new_page(); t.goto(URL)
    g=t; c=t.context.new_cdp_session(t)
    def touch(kind,pt=None): c.send("Input.dispatchTouchEvent",{"type":kind,"touchPoints":[{"x":pt[0],"y":pt[1]}] if pt else []})
    a,z=xy(4,1),xy(3,1); touch("touchStart",a)
    for i in range(1,6): touch("touchMove",(a[0]+(z[0]-a[0])*i/5,a[1]+(z[1]-a[1])*i/5))
    touch("touchEnd"); assert t.inner_text("#status")=="Black to move"
    b.close()

with sync_playwright() as p:
    for test in (test_rules, test_controls):
        test(p); print("passed:", test.__name__)
