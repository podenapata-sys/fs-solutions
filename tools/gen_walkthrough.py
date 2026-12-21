#!/usr/bin/env python3
"""Render the animated walkthrough video for one clinic proposal mockup.

    python3 tools/gen_walkthrough.py path/to/config.json

Needs samples/<slug>/index.html to exist first (node tools/gen-preview.js config.json).
Writes samples/<slug>/walkthrough.mp4 (about 48 s, 1280x720, silent, captioned) and
samples/<slug>/poster.jpg.

The video is built only from things we can stand behind:
  - the clinic's name, suburb and domain,
  - three problems we actually observed on the clinic's current site (config "issues",
    each {"title", "detail"}), worded as observations, never as invented numbers,
  - the mockup itself, scrolled in a browser frame and a phone frame.

Everything renders offline: fonts come from tools/fonts, outside requests are blocked.
"""
import json
import subprocess
import sys
from html import escape
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent
FONTS = ROOT / "tools" / "fonts"
CONTACT = "fssolutionsss@gmail.com"
W, H, FPS, DUR = 1280, 720, 24, 48.0
CHROME = "/usr/bin/google-chrome"

FONT_CSS = "\n".join(
    f"@font-face{{font-family:'{fam}';font-weight:{w};font-style:normal;"
    f"src:url('{(FONTS / f'{stem}-latin-{w}-normal.woff2').as_uri()}') format('woff2')}}"
    for fam, stem, weights in [("Inter", "inter", (400, 500, 600, 700)),
                               ("Space Grotesk", "space-grotesk", (500, 600, 700))]
    for w in weights)


def block_outside(page):
    """The workspace cannot reach outside hosts; fail fast instead of waiting."""
    page.route("**/*", lambda r: r.continue_() if r.request.url.startswith(("file:", "data:"))
               else r.abort())


def shoot_preview(browser, html_path, out_dir):
    """Full-page screenshots of the mockup, desktop and phone, plus section offsets."""
    shots = {}
    for name, vp, dpr in [("desktop", {"width": 1280, "height": 800}, 1),
                          ("mobile", {"width": 390, "height": 844}, 2)]:
        ctx = browser.new_context(viewport=vp, device_scale_factor=dpr)
        page = ctx.new_page()
        block_outside(page)
        page.goto(html_path.as_uri(), wait_until="load")
        page.add_style_tag(content=FONT_CSS)
        # Sticky header would be painted once at the very top of a full-page shot anyway;
        # make it static so offsets match the picture.
        page.add_style_tag(content=".hd{position:static!important}html{scroll-behavior:auto!important}")
        page.evaluate("document.fonts.ready")
        page.wait_for_timeout(300)
        offs = page.evaluate("""() => {
            const o = id => { const e = document.getElementById(id); return e ? e.getBoundingClientRect().top + scrollY : 0; };
            return {services: o('services'), visit: o('visit'), book: o('book'),
                    height: document.documentElement.scrollHeight};
        }""")
        path = out_dir / f"_shot-{name}.png"
        page.screenshot(path=str(path), full_page=True)
        shots[name] = {"path": path, "offs": offs}
        ctx.close()
    return shots


def stage_html(c, shots):
    a = c.get("accent") or "#0e7c86"
    issues = (c.get("issues") or [])[:3]
    if len(issues) != 3:
        raise SystemExit('config needs exactly three "issues", each {"title", "detail"}')
    d, m = shots["desktop"], shots["mobile"]
    # Desktop frame shows the page at 820 px wide (scale .640625); phone at 250 px (scale .641).
    ds, ms = 820 / 1280, 250 / 390
    stops = [  # (time the scroll arrives, desktop y, mobile y, caption)
        (27.5, 0, 0, "Booking button first, where patients look"),
        (32.5, d["offs"]["services"], m["offs"]["services"], "Every service, clearly listed"),
        (37.5, d["offs"]["visit"], m["offs"]["visit"], "Address, hours and one-tap call"),
        (41.5, d["offs"]["book"], m["offs"]["book"], "Online booking, day or night"),
    ]
    stops_js = json.dumps([[t, y * ds, y2 * ms, cap] for t, y, y2, cap in stops])
    issue_html = "".join(f"""
      <div class="scene issue" id="i{n}">
        <div class="num">{n}<span>/3</span></div>
        <h2>{escape(it['title'])}</h2>
        <p>{escape(it['detail'])}</p>
      </div>""" for n, it in enumerate(issues, 1))
    domain = escape(c.get("domain") or "your current website")
    return f"""<!DOCTYPE html><html><head><meta charset="utf-8"><style>
{FONT_CSS}
*{{box-sizing:border-box;margin:0}}
html,body{{width:{W}px;height:{H}px;overflow:hidden}}
body{{background:radial-gradient(120% 90% at 85% 0%, color-mix(in srgb,{a} 34%,#0f1418) 0%, #0f1418 60%);
     color:#eef3f5;font-family:Inter,sans-serif}}
.brand{{position:absolute;left:56px;top:40px;font:600 15px/1 'Space Grotesk';letter-spacing:.08em;
        text-transform:uppercase;color:#9fb0ba}}
.brand b{{color:{a};filter:brightness(1.6)}}
.scene{{position:absolute;inset:0;padding:0 96px;display:flex;flex-direction:column;justify-content:center;opacity:0}}
h1{{font:700 64px/1.08 'Space Grotesk';letter-spacing:-.02em;max-width:1000px}}
h2{{font:700 48px/1.12 'Space Grotesk';letter-spacing:-.02em;max-width:980px}}
.sub{{font-size:24px;color:#a9b8c1;margin-top:22px}}
.accent{{color:color-mix(in srgb,{a} 55%,#fff)}}
.issue .num{{font:700 120px/1 'Space Grotesk';color:color-mix(in srgb,{a} 60%,#fff);margin-bottom:18px}}
.issue .num span{{font-size:40px;color:#5d6d77}}
.issue p{{font-size:26px;line-height:1.5;color:#b9c6cd;margin-top:20px;max-width:960px}}
#show{{padding:0}}
.browser{{position:absolute;left:56px;top:92px;width:820px;height:520px;border-radius:14px;overflow:hidden;
          background:#fff;box-shadow:0 30px 80px -20px rgba(0,0,0,.7)}}
.chrome{{height:34px;background:#e9edf0;display:flex;align-items:center;gap:7px;padding:0 14px}}
.chrome i{{width:11px;height:11px;border-radius:50%;background:#c9d1d6;display:block}}
.chrome em{{margin-left:14px;font:500 12px Inter;color:#6a7880;font-style:normal;background:#fff;
            border-radius:7px;padding:4px 12px;flex:1;max-width:420px}}
.view{{position:absolute;top:34px;left:0;right:0;bottom:0;overflow:hidden}}
.view img{{position:absolute;left:0;top:0;width:100%;will-change:transform}}
.phone{{position:absolute;right:92px;top:70px;width:270px;height:560px;border-radius:40px;background:#05080a;
        padding:10px;box-shadow:0 30px 80px -20px rgba(0,0,0,.8)}}
.phone .view{{top:10px;left:10px;right:10px;bottom:10px;border-radius:31px;background:#fff}}
.cap{{position:absolute;left:56px;bottom:40px;font:600 26px/1.2 'Space Grotesk';color:#fff;opacity:0}}
.cap::before{{content:"";display:inline-block;width:12px;height:12px;border-radius:50%;background:{a};
              filter:brightness(1.5);margin-right:14px;vertical-align:middle}}
.cta h2{{font-size:58px}}
.cta .mail{{display:inline-block;margin-top:34px;background:{a};color:#fff;font:600 24px Inter;
            padding:16px 28px;border-radius:14px;align-self:flex-start}}
.disclaimer{{position:absolute;right:56px;bottom:36px;font-size:13px;color:#6f7f88}}
</style></head><body>
<div class="brand">Future<b>Stack</b> Solutions</div>
<div class="scene" id="s1">
  <h1>A new homepage idea for<br><span class="accent">{escape(c['name'])}</span></h1>
  <p class="sub">{escape(c['suburb'])}, {escape(c['region'])} · a 45-second walkthrough</p>
</div>
<div class="scene" id="s2">
  <h2>We opened <span class="accent">{domain}</span> on a phone.</h2>
  <p class="sub">Three things could be costing {escape(c['short'])} new patients.</p>
</div>
{issue_html}
<div class="scene" id="s4">
  <h2>Here’s the same clinic,<br><span class="accent">rebuilt.</span></h2>
  <p class="sub">Your name and your services. Your photos go in once you say yes.</p>
</div>
<div class="scene" id="show">
  <div class="browser"><div class="chrome"><i></i><i></i><i></i><em>{escape(c['short'])} · proposal mockup</em></div>
    <div class="view"><img id="dimg" src="{d['path'].as_uri()}"></div></div>
  <div class="phone"><div class="view"><img id="mimg" src="{m['path'].as_uri()}"></div></div>
  <div class="cap" id="cap"></div>
</div>
<div class="scene cta" id="s6">
  <h2>Like it? <span class="accent">Reply to the email.</span></h2>
  <p class="sub">The full site can be live in about a week. No cost to look.</p>
  <span class="mail">{CONTACT}</span>
</div>
<div class="disclaimer">Proposal only. Not {escape(c['short'])}'s website.</div>
<script>
const STOPS = {stops_js};
const ease = x => x<0?0:x>1?1:(x<.5?2*x*x:1-Math.pow(-2*x+2,2)/2);
const win = (t,a,b,f=.45) => Math.min(ease((t-a)/f), ease((b-t)/f));
const scenes = [['s1',0,4.5],['s2',4.5,8.5],['i1',8.5,13.5],['i2',13.5,18.5],['i3',18.5,23.5],
                ['s4',23.5,26.5],['show',26.5,42.6],['s6',42.6,48.2]];
function setT(t){{
  for (const [id,a,b] of scenes){{
    const el=document.getElementById(id), o=win(t,a,b);
    el.style.opacity=o; el.style.transform=`translateY(${{(1-o)*18}}px)`;
  }}
  // scroll: ease between stops, each move takes 1.6 s and lands at the stop's time
  let dy=0,my=0,cap='',capO=0;
  for (let i=0;i<STOPS.length;i++){{
    const [ts,y1,y2,c]=STOPS[i], prev=STOPS[i-1]||[0,0,0,''];
    if (t>=ts-1.6){{ const k=ease((t-(ts-1.6))/1.6); dy=prev[1]+(y1-prev[1])*k; my=prev[2]+(y2-prev[2])*k; }}
    const next=STOPS[i+1]?STOPS[i+1][0]-1.6:42.6;
    if (t>=ts-1.2 && t<next){{ cap=c; capO=win(t,ts-1.2,next,.35); }}
  }}
  document.getElementById('dimg').style.transform=`translateY(${{-dy}}px)`;
  document.getElementById('mimg').style.transform=`translateY(${{-my}}px)`;
  const ce=document.getElementById('cap'); ce.textContent=cap; ce.style.opacity=capO;
}}
setT(0);
</script></body></html>"""


def render(c):
    out = ROOT / "samples" / c["slug"]
    html_path = out / "index.html"
    if not html_path.exists():
        raise SystemExit(f"{html_path} not found: run node tools/gen-preview.js first")
    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path=CHROME, args=["--no-sandbox"])
        shots = shoot_preview(browser, html_path, out)
        stage = out / "_stage.html"
        stage.write_text(stage_html(c, shots), encoding="utf-8")
        ctx = browser.new_context(viewport={"width": W, "height": H}, device_scale_factor=1)
        page = ctx.new_page()
        block_outside(page)
        page.goto(stage.as_uri(), wait_until="load")
        page.evaluate("document.fonts.ready")
        page.wait_for_timeout(300)
        mp4 = out / "walkthrough.mp4"
        ff = subprocess.Popen(
            ["ffmpeg", "-y", "-loglevel", "error", "-f", "image2pipe", "-framerate", str(FPS),
             "-i", "-", "-c:v", "libx264", "-preset", "veryfast", "-crf", "27",
             "-pix_fmt", "yuv420p", "-movflags", "+faststart", str(mp4)],
            stdin=subprocess.PIPE)
        n = int(DUR * FPS)
        for i in range(n):
            t = i / FPS
            page.evaluate(f"setT({t})")
            ff.stdin.write(page.screenshot(type="jpeg", quality=88))
            if abs(t - 30.0) < 1e-6:
                (out / "poster.jpg").write_bytes(page.screenshot(type="jpeg", quality=82))
        ff.stdin.close()
        if ff.wait() != 0:
            raise SystemExit("ffmpeg failed")
        ctx.close()
        browser.close()
    for f in [stage, shots["desktop"]["path"], shots["mobile"]["path"]]:
        f.unlink(missing_ok=True)
    print(f"wrote {mp4.relative_to(ROOT)} ({mp4.stat().st_size // 1024} KB) and poster.jpg")


if __name__ == "__main__":
    if len(sys.argv) != 2:
        raise SystemExit("usage: python3 tools/gen_walkthrough.py config.json")
    render(json.loads(Path(sys.argv[1]).read_text(encoding="utf-8")))
