"""iPhone and iPad checks for PROOF, served at /ap/proof/ next to the other apps, like GitHub Pages.
Covers: first visit (welcome, offline copy saved), Today, a whole Launch (countdown, stand up, timer, receipt, parked
thought), Light mode on repeat with a stand-in voice, say-it-back, My voice (record with Chrome's fake microphone,
then play on repeat), a new line with the belief check and a bridge line, the Vault (a win, show me my proof, the
imperfection rep, delete and undo), Ready (an event, +1 reps and undo, the game-day steps, the worry dump, a debrief),
a second person, Settings, share-sheet backup and restore, network off, World History installed first (its worker must
leave /proof/ alone), and the layout at three sizes (no sideways scrolling, every control at least 44 px).
Run: python3 check_ipad.py   (needs Playwright and Chrome)"""
import asyncio, json, subprocess, sys, time
from pathlib import Path
from playwright.async_api import async_playwright

HERE = Path(__file__).parent
ROOT = HERE.parent            # proof/
REPO = ROOT.parent            # the ap repo, served at /ap/ like GitHub Pages
OUT = HERE / "shots"; OUT.mkdir(exist_ok=True)
SITE = Path("/tmp/ap-site-proof"); SITE.mkdir(exist_ok=True)
link = SITE / "ap"
if not link.exists(): link.symlink_to(REPO)
PORT = 8767
BASE = f"http://127.0.0.1:{PORT}/ap/"
URL = BASE + "proof/"
UA_PHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1"
UA_PAD = "Mozilla/5.0 (iPad; CPU OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1"
FAST = "window.__proofFast = true;"
SHARE_STUB = """
navigator.canShare = () => true;
navigator.share = async d => { const f = d.files[0]; window.__shared = {name: f.name, type: f.type, text: await f.text()}; };
"""
# A stand-in voice: records each utterance and finishes it quickly, so the repeat loop can be checked.
VOICE_STUB = """
window.__said = [];
const fakeVoice = {name: 'Samantha', lang: 'en-US', voiceURI: 'samantha'};
const synth = {
  speaking: false, pending: false,
  getVoices: () => [fakeVoice], addEventListener: () => {}, cancel() { this.speaking = false; },
  speak(u) { if (u.text) window.__said.push(u.text); this.speaking = true;
    setTimeout(() => { u.onstart && u.onstart({}); setTimeout(() => { this.speaking = false; u.onend && u.onend(); }, Math.max(15, u.text.length)); }, 5); }
};
Object.defineProperty(window, 'speechSynthesis', {value: synth, configurable: true, writable: true});
window.SpeechSynthesisUtterance = function (t) { this.text = t; };
"""
fails = []
def check(ok, what):
    print(("  ok   " if ok else "  FAIL ") + what)
    if not ok: fails.append(what)

def device(w, h, ua, **kw):
    return dict(viewport={"width": w, "height": h}, device_scale_factor=2, is_mobile=True, has_touch=True, user_agent=ua, **kw)

async def probe(page):
    return await page.evaluate("""() => {
      const small = [...document.querySelectorAll('button, label.btn, a, select, input:not(.sr)')].filter(e => {
        const r = e.getBoundingClientRect(); if (!r.width || !r.height || getComputedStyle(e).visibility === 'hidden') return false;
        const lab = e.tagName === 'INPUT' && e.closest('label');
        if (lab && lab.getBoundingClientRect().height >= 44) return false;
        if (e.type === 'range') return r.height < 30;
        return r.height < 44 || r.width < 44;
      }).map(e => (e.id || e.className || e.tagName) + ' "' + (e.textContent || '').trim().slice(0, 20) + '" ' + Math.round(e.getBoundingClientRect().width) + 'x' + Math.round(e.getBoundingClientRect().height));
      const clipped = [...document.querySelectorAll('.btn, .chip, .tile, .pill, nav a')].filter(e => e.scrollWidth > e.clientWidth + 1).map(e => (e.textContent || '').trim().slice(0, 30));
      return {overflow: document.documentElement.scrollWidth - innerWidth, small, clipped,
              fonts: document.fonts.check('700 20px "Space Grotesk"') && document.fonts.check('500 12px "JetBrains Mono"')};
    }""")

async def set_range(page, sel, v):
    await page.eval_on_selector(sel, "(el, v) => { el.value = v; el.dispatchEvent(new Event('input', {bubbles: true})); el.dispatchEvent(new Event('change', {bubbles: true})); }", str(v))

async def st(page, expr):
    return await page.evaluate(f"(() => {{ const D = PROOF.D, P = D.P[D.active]; return {expr}; }})()")

async def layout(page, name):
    r = await probe(page)
    check(r["overflow"] <= 0, f"{name}: no sideways scroll ({r['overflow']})")
    check(not r["small"], f"{name}: controls at least 44 px {r['small'][:4]}")
    check(not r["clipped"], f"{name}: no clipped labels {r['clipped'][:4]}")
    check(r["fonts"], f"{name}: fonts loaded")
    await page.screenshot(path=str(OUT / f"{name}.png"), full_page=True)

async def main():
    srv = subprocess.Popen([sys.executable, "-m", "http.server", str(PORT), "--bind", "127.0.0.1"], cwd=SITE, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    time.sleep(0.8)
    try:
        async with async_playwright() as p:
            b = await p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox",
                "--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream", "--autoplay-policy=no-user-gesture-required"])
            ctx = await b.new_context(**device(390, 844, UA_PHONE))
            await ctx.grant_permissions(["microphone"], origin=f"http://127.0.0.1:{PORT}")
            for s in (FAST, SHARE_STUB, VOICE_STUB): await ctx.add_init_script(s)
            page = await ctx.new_page()
            errors = []
            page.on("pageerror", lambda e: errors.append(str(e)))
            page.on("console", lambda m: m.type == "error" and errors.append(m.text))

            print("First visit")
            await page.goto(URL)
            check(await page.locator(".wordmark").count() == 1, "welcome screen on first visit")
            check(await page.locator("nav.tabs a").count() == 0, "no tabs before a name")
            await layout(page, "01-welcome")
            await page.locator("#w-name").fill("Alex")
            await page.locator('[data-act="w-start"]').click()
            await page.wait_for_selector("h1:text('Today')")
            check(await page.locator(".avatar").inner_text() == "A", "Today shows Alex's initial")
            await page.wait_for_function("navigator.serviceWorker && navigator.serviceWorker.controller", timeout=10000)
            keys = await page.evaluate("caches.keys()")
            check(any(k.startswith("proof-") for k in keys), f"offline copy saved ({keys})")
            await layout(page, "02-today")

            print("Today's line, Light mode on repeat")
            await page.locator('[data-act="play-today"]').click()
            await page.wait_for_function("!PROOF.Rep.run", timeout=8000)
            line = await page.evaluate("fill(todaysLine().t)")
            said = await page.evaluate("t => window.__said.filter(x => x === t)", line)
            check(len(said) >= 5 and "{" not in line, f"today's line read 5 times, live parts filled in ({len(said)}: {line})")
            check(await st(page, "P.xp") == 3, "a played line earns 3 XP")

            print("Launch")
            await page.goto(URL + "#/launch")
            await page.locator("#l-task").fill("Practice test, section 2")
            await page.locator('[data-act="l-stall"][data-id="loop"]').click()
            await page.locator("#l-park").fill("They'll see I'm not good enough")
            await page.locator("#l-bar").fill("one section, no re-checking")
            await layout(page, "03-launch")
            await page.locator('[data-act="l-go"]').click()
            check(await page.locator("#cd").count() == 1, "countdown shows")
            check(await page.evaluate("document.body.classList.contains('focus')"), "tabs hidden while launching")
            await page.wait_for_selector("text=Stand up.")
            await page.screenshot(path=str(OUT / "04-stand-up.png"))
            check(any("Stand up" in t for t in await page.evaluate("window.__said")), "says Stand up out loud")
            await page.locator('[data-act="l-up"]').click()
            await page.wait_for_selector("#tm")
            await page.screenshot(path=str(OUT / "05-timer.png"))
            await page.wait_for_selector('[data-act="l-more"]', timeout=5000)
            await page.locator('[data-act="l-more"]').click()
            await page.wait_for_selector('[data-act="l-more"]', timeout=5000)
            await page.locator('[data-act="l-log"]').first.click()
            await page.wait_for_selector(".receipt")
            await page.screenshot(path=str(OUT / "06-receipt.png"))
            r = await st(page, "P.receipts[0]")
            check(r["k"] == "launch" and r["t"] == "Practice test, section 2" and r["bar"] == "one section, no re-checking", "launch receipt saved with the good-enough bar")
            check(await st(page, "P.parked.length") == 1, "the looping thought is parked")
            check(await st(page, "P.xp") == 13, "launch earns 10 XP")
            await page.locator('a.btn', has_text="Done").click()
            await page.wait_for_selector("h1:text('Today')")
            check(await page.locator("text=parked until").count() == 1, "Today mentions the parked thought")
            await page.evaluate("PROOF.D.P[PROOF.D.active].parked[0].at -= 2 * 864e5; PROOF.D.upd++")
            await page.goto(URL + "#/vault"); await page.goto(URL + "#/today")
            check(await page.locator('[data-act="worry"]').count() == 1, "worry time card once the time has passed")
            await page.locator('[data-act="worry"]').click()
            await page.locator('[data-act="unpark"]').click()
            check(await st(page, "P.parked.length") == 0, "let it go clears the parked thought")

            print("Affirm: Light mode, say it back, a new line")
            await page.goto(URL + "#/affirm")
            await layout(page, "07-affirm-light")
            lines = await st(page, "P.lines.map(l => l.id)")
            await page.locator(f'[data-act="line-pick"][data-id="{lines[1]}"]').click()
            await page.locator('[data-act="reps"][data-n="3"]').click()
            await page.locator("#sayback").check()
            n0 = await page.evaluate("window.__said.length")
            await page.locator('[data-act="play"]').click()
            await page.wait_for_selector(".status.turn", timeout=5000)
            check(True, "say-it-back shows Your turn")
            await page.wait_for_function("!PROOF.Rep.run", timeout=8000)
            n1 = await page.evaluate("window.__said.length")
            check(n1 - n0 == 3, f"×3 reads the line 3 times ({n1 - n0})")
            await page.locator("#sayback").uncheck()
            await page.locator('[data-act="line-new"]').click()
            await page.locator("#ln-t").fill("I belong in that room.")
            await set_range(page, "#ln-b", 3)
            check(await page.locator("#ln-bridge").is_visible(), "low belief offers a bridge line")
            await page.screenshot(path=str(OUT / "08-new-line.png"))
            await page.locator('[data-act="bridge"]').nth(1).click()
            check("{reps}" in await page.locator("#ln-t").input_value(), "bridge line with a live number")
            await page.locator('[data-act="line-save"]').click()
            last = await st(page, "P.lines[P.lines.length - 1]")
            check(last["t"] == "Every rep counts. I’ve logged {reps} so far." and last["b"] == 7, "bridge line saved")
            check(await page.locator("text=I’ve logged 0 so far").count() == 1, "the live number shows in the list")

            print("Affirm: My voice")
            await page.locator('[data-act="mode"][data-m="voice"]').click()
            await page.locator('[data-act="line-pick"]').first.click()
            await page.locator('[data-act="rec-start"]').click()
            await page.wait_for_selector("#rect", timeout=5000)
            await page.wait_for_timeout(1600)
            await page.screenshot(path=str(OUT / "09-recording.png"))
            await page.locator('[data-act="rec-stop"]').click()
            await page.wait_for_function("PROOF.D.P[PROOF.D.active].lines[0].clip > 0", timeout=5000)
            check(True, "recording saved")
            await page.wait_for_selector("text=MY VOICE")
            await layout(page, "10-affirm-voice")
            await page.locator('[data-act="reps"][data-n="3"]').click()
            n0 = await page.evaluate("window.__said.length")
            await page.locator('[data-act="play"]').click()
            await page.wait_for_function("PROOF.Rep.run && PROOF.Rep.run.n === 2", timeout=8000)
            check(True, "the recording plays and loops")
            await page.wait_for_function("!PROOF.Rep.run", timeout=15000)
            check(await page.evaluate("window.__said.length") == n0, "My voice plays the recording, not the app voice")
            check(await st(page, "P.xp") == 19, "three played lines earn 3 XP each")
            await page.reload()
            await page.wait_for_selector('[data-act="play"]', timeout=5000)
            check(True, "the recording is still there after a reload")
            await page.locator('[data-act="mode"][data-m="light"]').click()

            print("Vault")
            await page.goto(URL + "#/vault")
            await page.locator('[data-act="win-new"]').click()
            await page.locator("#win-t").fill("Answered first in class without being sure")
            await page.locator('[data-act="win-save"]').click()
            await page.locator('[data-act="imp-did"]').click()
            await set_range(page, "#imp-a", 5)
            await page.locator('[data-act="imp-save"]').click()
            check(await st(page, "P.receipts.length") == 3, "win and imperfection rep become receipts")
            check(await st(page, "P.xp") == 39, "win +5, imperfection rep +15")
            await page.locator('[data-act="proof"]').click()
            check(await page.locator("text=Your receipts say otherwise").count() == 1, "show me my proof")
            await layout(page, "11-vault")
            await page.locator('[data-act="r-del"]').first.click()
            check(await st(page, "P.receipts.length") == 2, "delete a receipt")
            await page.locator("#undo").click()
            check(await st(page, "P.receipts.length") == 3 and await st(page, "P.xp") == 39, "undo puts it back")

            print("Ready")
            await page.goto(URL + "#/ready")
            await page.locator('[data-act="ev-new"]').first.click()
            await page.locator("#ev-n").fill("Regional qualifier")
            day4 = await page.evaluate("addD(today(), 4)")
            await page.locator("#ev-d").fill(day4)
            await page.locator("#ev-t").fill("08:10")
            await page.locator('[data-act="ev-save"]').click()
            check(await page.locator(".tminus").inner_text() == "T−4", "event counts down")
            await page.locator('[data-act="rep"][data-k="pressure"]').click()
            check(await st(page, "P.events[0].done.pressure") == 1 and await st(page, "P.receipts[0].k") == "pressure", "+1 pressure rep is a receipt")
            await page.locator("#undo").click()
            check(await st(page, "P.events[0].done.pressure") == 0, "undo a +1")
            await page.locator('[data-act="rep"][data-k="practice"]').click()
            await page.locator('[data-act="it-new"]').click()
            await page.locator("#it-i").fill("I start badly"); await page.locator("#it-t").fill("reset and play the next one only")
            await page.locator('[data-act="it-save"]').click()
            check(await st(page, "P.events[0].ifthen.length") == 1, "if–then plan saved")
            await layout(page, "12-ready-practice")
            await page.locator('[data-act="rd-tab"][data-t="day"]').click()
            await page.locator('[data-act="day"][data-k="dump"]').click()
            await page.locator("#dump").fill("What if I freeze")
            await page.locator('[data-act="dump-done"]').click()
            check(await st(page, "P.events[0].day.dump") and not await page.locator("text=What if I freeze").count(), "worry dump done and not kept")
            await page.locator('[data-act="day"][data-k="excited"]').click()
            check(await st(page, "P.events[0].day.excited"), "game-day step ticks")
            await layout(page, "13-ready-gameday")
            await page.evaluate("const e = PROOF.D.P[PROOF.D.active].events[0]; e.date = addD(today(), -1); save();")
            await page.goto(URL + "#/today"); await page.goto(URL + "#/ready")
            await page.locator('[data-act="debrief"]').click()
            await page.locator("#db-1").fill("Stayed patient after a slow start")
            await page.locator("#db-l").fill("first-hole routine")
            await page.locator('[data-act="db-save"]').click()
            check(await st(page, "P.receipts[0].k") == "debrief" and await st(page, "!!P.events[0].debrief"), "debrief saved as a receipt")

            print("People, Settings, backup")
            await page.goto(URL + "#/today")
            await page.locator('[data-act="who"]').click()
            await page.locator('[data-act="person-new"]').click()
            await page.locator("#p-name").fill("Sam")
            await page.locator('[data-act="person-add"]').click()
            try: await page.wait_for_function("document.querySelector('.avatar') && document.querySelector('.avatar').textContent.trim() === 'S'", timeout=5000)
            except Exception: pass
            check(await page.locator(".avatar").inner_text() == "S", "second person")
            check(await st(page, "P.receipts.length") == 0 and await st(page, "D.order.length") == 2, "each person has their own receipts")
            await page.goto(URL + "#setup")
            await layout(page, "14-settings")
            await page.locator('[data-act="switch"]').first.click()
            check(await st(page, "P.name") == "Alex", "switch back")
            await page.goto(URL + "#setup")
            await page.locator('[data-act="backup"]').click()
            await page.wait_for_function("window.__shared", timeout=5000)
            shared = await page.evaluate("window.__shared")
            check(shared and shared["name"].startswith("proof-backup-") and '"Alex"' in shared["text"], "backup through the share sheet")
            backup = HERE / "shots" / "backup.json"; backup.write_text(shared["text"])
            await page.evaluate("PROOF.D.P[PROOF.D.active].xp = 0; save();")
            await page.locator("#rst").set_input_files(str(backup))
            await page.locator('[data-act="restore-go"]').click()
            check(await st(page, "P.xp") == 64, f"restore brings progress back ({await st(page, 'P.xp')})")

            print("Network off")
            await ctx.set_offline(True)
            await page.goto(URL + "#/today")
            check(await page.locator("h1:text('Today')").count() == 1, "opens offline")
            await ctx.set_offline(False)
            check(not errors, f"no script errors {errors[:3]}")
            await ctx.close()

            print("World History first, then PROOF")
            c2 = await b.new_context(**device(820, 1180, UA_PAD))
            for s in (FAST, VOICE_STUB): await c2.add_init_script(s)
            p2 = await c2.new_page()
            await p2.goto(BASE); await p2.wait_for_function("navigator.serviceWorker && navigator.serviceWorker.controller", timeout=15000)
            await p2.goto(URL)
            try: await p2.wait_for_selector("#w-name", timeout=8000)
            except Exception: pass
            check(await p2.title() == "PROOF" and await p2.locator("#w-name").count() == 1, f"PROOF opens, not World History ({await p2.title()})")
            await p2.locator("#w-name").fill("Riley"); await p2.locator('[data-act="w-start"]').click()
            await p2.wait_for_selector("h1:text('Today')")
            await layout(p2, "15-ipad-today")
            await p2.goto(URL + "#/affirm"); await layout(p2, "16-ipad-affirm")
            await c2.close()

            print("Small phone")
            c3 = await b.new_context(**device(375, 667, UA_PHONE))
            for s in (FAST, VOICE_STUB): await c3.add_init_script(s)
            p3 = await c3.new_page()
            await p3.goto(URL); await p3.locator("#w-name").fill("Jo"); await p3.locator('[data-act="w-start"]').click()
            for r in ["today", "launch", "affirm", "vault", "ready"]:
                await p3.goto(URL + "#/" + r); await layout(p3, f"17-se-{r}")
            await c3.close()
            await b.close()
    finally:
        srv.terminate()
    print(f"\n{'ALL CHECKS PASSED' if not fails else str(len(fails)) + ' FAILED'}")
    sys.exit(1 if fails else 0)

asyncio.run(main())
