"""Renders the PROOF icons (ink tile, a volt "P" with a full stop, in Space Grotesk) into ../ (the proof folder).
Run: python3 make_icons.py   (needs Playwright and Chrome; the font comes from node_modules/@fontsource-variable)."""
import asyncio, base64, re
from pathlib import Path
from playwright.async_api import async_playwright

HERE = Path(__file__).parent
ROOT = HERE.parent
FONTS = HERE / "node_modules/@fontsource-variable"

css = (FONTS / "space-grotesk/wght.css").read_text()
face = re.search(r"/\* space-grotesk-latin-wght-normal \*/\s*(@font-face\s*{[^}]*})", css).group(1)
face = re.sub(r"url\(\./files/([\w.-]+)\) format\('woff2-variations'\)",
              lambda m: "url(data:font/woff2;base64," + base64.b64encode((FONTS / "space-grotesk/files" / m.group(1)).read_bytes()).decode() + ") format('woff2')",
              face).replace("font-family: 'Space Grotesk Variable'", "font-family: 'Space Grotesk'")

def page(size, k):
    s = size * k
    return f"""<!DOCTYPE html><html><head><style>{face}
html,body{{margin:0;background:#0e0f0c}}
.i{{width:{size}px;height:{size}px;background:#0e0f0c;display:flex;align-items:center;justify-content:center}}
.t{{font:700 {s*0.66:.2f}px/1 'Space Grotesk';letter-spacing:-0.04em;color:#c8f24b;margin-top:{s*0.02:.2f}px;margin-left:{s*0.05:.2f}px}}
.t i{{font-style:normal;color:#f2f1ea}}
</style></head><body><div class="i"><div class="t">P<i>.</i></div></div></body></html>"""

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
        for name, size, k in [("icon-512.png", 512, 1), ("icon-192.png", 192, 1), ("icon-180.png", 180, 1), ("icon-maskable-512.png", 512, 0.74)]:
            pg = await b.new_page(viewport={"width": size, "height": size})
            await pg.set_content(page(size, k))
            await pg.evaluate("document.fonts.ready")
            assert await pg.evaluate("document.fonts.check('700 40px \"Space Grotesk\"')"), "Space Grotesk did not load"
            await pg.locator(".i").screenshot(path=str(ROOT / name), omit_background=False)
            await pg.close()
            print("wrote", name)
        await b.close()

asyncio.run(main())
