from pathlib import Path

p = Path("index.html")
src = p.read_text(encoding="utf-8")

if 'id="uiStyle"' in src:
    print("Already patched.")
    raise SystemExit(0)

css = """
/* === 5 Mobile UI Styles === */
html[data-style]{transition:background .25s ease,color .25s ease}
html[data-style="1"]{--bg:#f8fafc;--card:#ffffff;--tx:#0f172a;--mut:#64748b;--line:#e2e8f0;--pri:#2563eb;--soft:#eff6ff}
html[data-style="2"]{--bg:#09090b;--card:#18181b;--tx:#f4f4f5;--mut:#a1a1aa;--line:#27272a;--pri:#6366f1;--soft:#27272a}
html[data-style="3"]{--bg:#faf8f5;--card:#ffffff;--tx:#1c1917;--mut:#78716c;--line:#e7e5e4;--pri:#ea580c;--soft:#fff7ed}
html[data-style="4"]{--bg:#f1f5f9;--card:rgba(255,255,255,.82);--tx:#0f172a;--mut:#475569;--line:#cbd5e1;--pri:#0d9488;--soft:#f0fdfa}
html[data-style="5"]{--bg:#ffffff;--card:#f4f4f5;--tx:#111111;--mut:#52525b;--line:#d4d4d8;--pri:#10b981;--soft:#ecfdf5}
@keyframes sFadeUp{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}
@keyframes sPop{from{opacity:0;transform:scale(.96)}to{opacity:1;transform:none}}
@keyframes sSlide{from{opacity:0;transform:translateX(10px)}to{opacity:1;transform:none}}
@media(max-width:899px){
  html[data-style="1"] .settings details[open]{animation:sFadeUp .22s ease}
  html[data-style="2"] .preview{backdrop-filter:blur(10px);border-radius:16px}
  html[data-style="2"] .settings details[open]{animation:sFadeUp .28s cubic-bezier(.2,.8,.2,1)}
  html[data-style="3"] .settings details[open]{animation:sSlide .22s ease}
  html[data-style="4"] .card,html[data-style="4"] details{backdrop-filter:blur(8px);animation:sPop .2s ease}
  html[data-style="5"] .settings{display:grid;grid-template-columns:1fr 1fr;gap:8px}
  html[data-style="5"] .settings details[open],html[data-style="5"] #reset{grid-column:1/-1;animation:sFadeUp .18s ease}
  html[data-style="5"] .bar button:active{transform:scale(.96)}
}
"""

css_anchor = "[hidden]{display:none!important}"
assert css_anchor in src, "CSS anchor not found"
src = src.replace(css_anchor, css + css_anchor, 1)

html_anchor = '<label>Satuan<select id="unit">'
html_add = (
    '<label>Gaya UI Mobile'
    '<select id="uiStyle">'
    '<option value="">Default</option>'
    '<option value="1">1. Soft Slate (Slide/Fade)</option>'
    '<option value="2">2. OLED Dark Studio (Blur)</option>'
    '<option value="3">3. Warm Minimal (Slide)</option>'
    '<option value="4">4. Glass Nordic (Pop)</option>'
    '<option value="5">5. Bento Grid (Monochrome)</option>'
    '</select></label>'
)
assert html_anchor in src, "HTML anchor not found"
src = src.replace(html_anchor, html_add + html_anchor, 1)

js_anchor = "setTheme(saved);"
js_add = """setTheme(saved);
function setUiStyle(v){
  if(['1','2','3','4','5'].includes(v))document.documentElement.dataset.style=v;
  else delete document.documentElement.dataset.style;
  if($('uiStyle'))$('uiStyle').value=v;
  try{localStorage.setItem('sticker-style',v)}catch(e){}
}
if($('uiStyle')){$('uiStyle').onchange=e=>setUiStyle(e.target.value);setUiStyle((()=>{try{return localStorage.getItem('sticker-style')||''}catch(e){return ''}})());}"""
assert js_anchor in src, "JS anchor not found"
src = src.replace(js_anchor, js_add, 1)

p.write_text(src, encoding="utf-8")
print("Patched 5 UI styles into index.html")
