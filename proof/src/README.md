# PROOF: source

Confidence by doing. Launch the thing you're avoiding, keep receipts, play lines you believe on repeat (in the
device's voice or your own), and practice toward big events. Up to four people per device; everything stays on
the device. Built the same way as Math 6 (`math6/src/`): the voice player, backup and restore, the offline worker
and the install note come from there.

## What's here

- `app.html`: the shell and all the styles. The build drops the scripts below into it, in this order.
- `js/NN-name.js`, run in number order:
  - `00-core.js` helpers, saved data (`proof.v1`: people, each with lines, events, receipts, XP), days and
    "never miss twice", toast with Undo, the bottom sheet
  - `10-voice.js` Light mode: Math 6's voice player (Safari's speech rules, best voice first, silent-voice fallback)
  - `20-clips.js` My voice: recordings in IndexedDB, the recorder, and the repeat loop both modes share
  - `30-today.js` Today, people on this device, worry time for parked thoughts
  - `40-launch.js` Launch: countdown, stand up, two-minute timer, receipt
  - `50-affirm.js` Affirm: lines, belief score and bridge lines, repeat counts, say-it-back, walk-up track
  - `60-vault.js` Vault: receipts, "show me my proof", the imperfection rep of the week
  - `70-ready.js` Ready: events, practice counters, if–then plans, game-day steps, worry dump, debrief
  - `80-settings.js` Settings and the first-run welcome
  - `90-boot.js` routing, taps, backup and restore, the offline worker
- `build.js`: writes `../index.html`, `../sw.js` and `../manifest.webmanifest`, plus `PROOF.html` (a single offline
  file, also used as the Claude preview).

## Checks

```
npm install
python3 make_icons.py  # draw the icons
node build.js          # rebuild; the offline cache version changes automatically
python3 check_ipad.py  # iPhone and iPad checks in headless Chrome: every screen, a whole Launch, Light mode with a
                       # stand-in voice, say-it-back, My voice with Chrome's fake microphone, Vault, Ready, a second
                       # person, backup and restore, network off, World History installed first, three screen sizes
```

The root `sw.js` (World History) leaves `/proof/` alone, so the two apps can't take over each other's pages.
