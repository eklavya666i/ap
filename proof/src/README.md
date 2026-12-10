# PROOF: source

Confidence by doing. Launch the thing you're avoiding, keep receipts, play lines you believe on repeat (in the
device's voice or your own), and practice toward big events. Up to four people per device; everything stays on
the device. Built the same way as Math 6 (`math6/src/`): the voice player, backup and restore, the offline worker
and the install note come from there.

## What's here

- `app.html`: the shell and all the styles. The build drops the scripts below into it, in this order.
- `js/NN-name.js`, run in number order:
  - `00-core.js` helpers, saved data (`proof.v1`: people, each with lines, events, receipts, XP, reviews), days and
    "never miss twice", toast with Undo, the bottom sheet
  - `10-voice.js` Light mode: Math 6's voice player (Safari's speech rules, best voice first, silent-voice fallback)
  - `20-clips.js` media kept on the device (IndexedDB): line recordings, the best-day message and proof photos; the
    recorder; the repeat loop both modes share
  - `30-today.js` Today, people on this device, worry time for parked thoughts
  - `35-tools.js` mistake reset (60 s), imposter check (90 s), weekly review, credit for your own work, park a thought
  - `40-launch.js` Launch: countdown, stand up, two-minute start, time box ending in Ship it, receipt and proof photo
  - `50-affirm.js` Affirm: lines, belief score, line coach, repeat counts, say-it-back, walk-up track editor,
    best-day message
  - `60-vault.js` Vault: receipts with photos, "show me my proof", imperfection reps (library of 36, or your own) with
    their feared-vs-happened history
  - `70-ready.js` Ready: events, phases, practice counters, if–then plans, game-day steps, worry dump, debrief
  - `75-prep.js` today's prep by phase, guided rehearsal, pack list, proof replay, routine and cue word,
    "I'm excited", Add to Calendar (.ics)
  - `80-settings.js` Settings and the first-run welcome
  - `85-coach.js` the PIN-locked, read-only coach view and its summary to send
  - `90-boot.js` routing, taps, backup and restore, the offline worker
- `build.js`: writes `../index.html`, `../sw.js` and `../manifest.webmanifest`, plus `PROOF.html` (a single offline
  file, also used as the Claude preview).

## Checks

```
npm install
python3 make_icons.py  # draw the icons
node build.js          # rebuild; the offline cache version changes automatically
python3 check_ipad.py  # about 180 iPhone and iPad checks in headless Chrome: every screen and tool, a whole Launch with
                       # Ship it and a photo, Light mode with a stand-in voice, My voice with Chrome's fake microphone,
                       # the walk-up track, Vault, weekly review, Ready through every phase, calendar file, coach view,
                       # backup and restore, network off, World History installed first, three screen sizes
```

The root `sw.js` (World History) leaves `/proof/` alone, so the two apps can't take over each other's pages.
