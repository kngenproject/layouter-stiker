from pathlib import Path

p = Path("index.html")
src = p.read_text(encoding="utf-8")
if "html{scroll-padding:40vh 0 88px" in src:  # guard
    print("patch_mobile.py: sudah dipatch")
    raise SystemExit(0)

old = """@media(max-width:899px){
  html{scroll-padding:50vh 0 90px}
  .app{display:flex;flex-direction:column}
  .preview{position:sticky;top:0;z-index:4;padding:8px}
  canvas{margin:8px auto}
  #detail[open]{max-height:25vh;overflow:auto}
  .app:has(.settings :is(input[type=number],input[type=text],textarea):focus) :is(.stats,#detail,.pager,.bar){display:none}
}"""

new = """@media(max-width:899px){
  html{scroll-padding:40vh 0 88px;overflow-x:clip}
  body{overflow-x:clip}
  .app{display:flex;flex-direction:column;gap:8px;padding:8px 8px calc(84px + env(safe-area-inset-bottom))}
  .settings{gap:8px}
  .card,details{padding:10px 12px}
  .preview{position:sticky;top:0;z-index:4;padding:8px;max-height:36vh;overflow:auto}
  canvas{margin:6px auto;max-height:20vh;width:auto!important}
  #detail[open]{max-height:18vh;overflow:auto}
  .bar{padding:8px 10px calc(8px + env(safe-area-inset-bottom));gap:8px}
  .app:has(.settings :is(input[type=number],input[type=text],textarea):focus) :is(.stats,#detail,.pager){display:none}
}"""

assert old in src, "Target CSS block not found"
p.write_text(src.replace(old, new, 1), encoding="utf-8")
print("Patched index.html")
