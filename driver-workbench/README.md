# Pin High (formerly Driver Workbench)

Golf performance analysis for two golfers from GSPro shot exports. Renamed Pin High on Nov 27, 2026; the folder, the database paths and the backup format keep the old `driver-workbench` id so nothing stored or installed breaks. It is one app with two views:

- **Import station**: on the Windows PC that runs GSPro. Drop exports here.
- **Analysis**: on the iPad, by player. Dashboards, consistency, a realistic outlook, topics, history and the backlog.

The app is a Claude artifact. It runs inside Claude (the Windows desktop app, the iPad app or claude.ai) and keeps its data in the artifact's own database on the owner's Claude account. This folder, `driver-workbench/` in the [eklavya666i/ap](https://github.com/eklavya666i/ap) repository, holds its source. Unlike the other apps there, it isn't run from that repository's GitHub Pages site.

Live app: **Driver Workbench** in the owner's Claude artifacts (private to the owner).

## Install

### Windows PC with GSPro: the import station

1. Install the Claude desktop app for Windows from https://claude.ai/download and sign in with the account that owns the workbench.
2. In the desktop app, open the Driver Workbench: from the chat it was built in, or from your artifacts.
3. Click **Install as desktop app** at the top of the page (or choose **Install as app** from the artifact's menu) and confirm.
4. The workbench opens in its own window with its own icon, in the **Import** view. Pin it to the taskbar.

The installed app asks for no access to your disk: it reads only the files you drop on it or pick.

### Mac

1. Install the Claude desktop app for Mac from https://claude.ai/download and sign in with the same account.
2. Open the Driver Workbench and click **Install as desktop app** (or **Install as app** from the artifact's menu).
3. It opens in its own window. Switch to **Analysis** at the top right; the Mac remembers the choice.

To keep the code on the Mac: `git clone https://github.com/eklavya666i/ap.git` in Terminal (or *Clone repository* in GitHub Desktop, with `eklavya666i/ap`). The workbench is in `ap/driver-workbench`; `git pull` inside `ap` brings later changes.

### iPad: analysis

1. Install the Claude app from the App Store and sign in with the same account.
2. Open the Driver Workbench from the same chat or from your artifacts.
3. It opens in the **Analysis** view. Pick the golfer at the top.

Both devices read the same data. An import on the PC shows on the iPad within seconds, or within about half a minute when the live connection falls back to refreshing. The switch at the top right changes view on either device.

## Weekly use

1. In GSPro's Practice Range, open the shot list with the clipboard icon at the top left and choose **Export CSV**. Save each golfer's files in their own folder.
2. On the PC, drag the week's files onto **Sort by club speed**, or onto a golfer's card when you know whose they are.
3. Check the preview, then **Save**.

## Loading history

Drop any number of older exports at once (up to 300 files per drop):

- Files are split into **sessions by date**, from a date column in the file, or a date in the file name, or else the day the file was saved. Sessions dated only by the file's save time are marked with `*` in the preview; check their weeks.
- Each session goes to a golfer by **driver club speed**: the faster golfer's typical speed is learned from their saved data, and the other golfer's from the files. A session where both hit is **split shot by shot**. Other clubs are matched using tour-average speed ratios.
- **Weeks** are counted from each golfer's week 1. Sessions before week 1 get week 0 or below.
- Rows the importer skips (summary rows, rows without a ball speed) are listed in the preview with their line and reason.
- **Undo this import** removes the sessions of the most recent import, for two hours after it.
- Sessions already saved are **skipped**, so dropping the same folder twice is safe. They are matched by their shots as well as their date, so sessions saved before dates were read from GSPro file names are recognized too, and get their original files attached.
- Every row of the preview can be changed before saving. After saving, a session's week can be changed, or the session removed, under **Imported files**.

## Golfer settings

On the import station, under **Golfer settings**:

- **Monday of week 1**: sets the week numbers.
- **Typical driver club speed**: used for sorting. Leave it blank to learn it from saved files. Set it when the two golfers' speeds are within about 6 mph of each other.
- **Add golfer**: up to 8.

## What the analysis shows

**Look (Nov 29, b85):** white by default (`<html data-look="day">`): Inter type, white panels on a light grey frame, a vivid blue for actions and the selected screen, amber for the 260 line, a daytime range in the hero and the Driver screen, and a light driver face in Swing and strike. Sunlight mode in the Round journal still overrides it. Each screen opens with a plain line saying what it answers (`WB.viewPurpose`), above its computed headline. The design and workflow audit and its phases are in the project doc claude/design-audit-2026-11-29.md.

- **Equipment tests** (b11, Dec 3; `eqtest.js`; Bag, under More detail): A/B tests of loft, weight, shaft or ball. A test names a club and two setups, each a session and a range of its shot numbers, so A and B can share a session. The card compares the typical (median) club speed, ball speed, smash, launch, spin, carry, total and offline, and the carry and offline spread; a difference is Clear when it is more than twice the noise of the two averages, and the finding leads with carry and total. Stored at `golfers/{id}/tests/{id}` (`WB.testsFor`), in the backup and restore; a test can be removed.
- **This week's plan** (b12, Dec 3; `weekplan.js`, Drill studio): the coach picks up to three drills for the week (this week's suggestions, the drill library, the coaches' drills), each with a note for the golfer, with Use the suggestions and Copy last week's plan. Plans are stored per golfer per week, `golfers/{id}/plans/{key}` (`WB.planKey`: the program week, else the Monday's date; `WB.weekPlan`, `WB.plansFor`), and are in the backup and restore. Once saved, the coach's plan is the week's plan on This week (Your plan, with the note, keeping the suggestion's reason and model gain where the drill matches) and the first plan in the Drill Runner, which shows the coach's note during the block. Until then the suggestions stand.
- **Voice clips in Golf notes** (b71, Dec 3): the Golf notes app (offline copy `golf-notes-v3`) has Record a voice clip on each note: up to 5 clips of up to 60 seconds, recorded with the phone's mic (audio/mp4 where the browser offers it), kept with the note in IndexedDB, played back and removable before saving. Record-only tournament notes add new clips and keep earlier ones hidden until the round is complete. Send to coach includes each clip as a data URL (`clips: [{data, type, secs, at}]`). Pin High's Import notes from a phone decodes each audio clip and keeps it privately with the round as an asset (`clips: [{asset, secs, at}]`, anything not audio is left out), and the Round journal plays them. Editing a round keeps its clips. If a home-screen app loses the mic after reopening, close it fully and open it again; the keyboard mic stays the dependable way to get text.
- **Sessions filter and the inspector's top view** (b78, Dec 3): the filter row has Sessions (all, range sessions, drill runs; param `stype`). A drill run is a session with Drill Runner or drill tags (`WB.isDrillRun`); the filter applies to every view through the `imports` data, while `imports_all` keeps every session. Course and game sessions join once GSPro round and game exports can be read (b09, b10). The shot inspector shows a top view beside the side view: the start direction (HLA) and where the ball finished across the target line, right of the line drawn down.
- **Sources and pipeline** (b77, Dec 3; `datasrc.js`; Your data, under More detail): pipeline figures for the golfer in the date range (files, shots stored, flagged, sessions from altitude, tagged shots) and a sources table: GSPro range exports, auto-import, Golf notes from the phone, scorecard photos and coaching transcripts as In use or Ready; GSPro round shots, practice games and live capture as Waiting.
- **Swing-length tagging** (b60, Dec 3; `swingtag.js`; Your data, under More detail, and a Tag swing lengths button in Partial shots): a session's shots in order as a strip (bar height = club speed), each untagged wedge or short-iron shot coloured by the length club speed says, its share of the club's full-swing speed (the 90th percentile of its shots; full from 92%, ¾ from 80%, ½ from 65%, else ¼, the Partial shots rule). Neighbouring shots with the same club and length form a block, sure when it has 3 or more shots whose typical share is 3 points or more from a boundary. Each block can be saved with its shots nudged and its length changed; Confirm saves every sure block. Tags are appended to the session's `tags` list with `src: 'speed'`, never replacing a stored tag; Drill Runner tags already show as tagged.
- **Simulator check: drift watch and data health** (b35, Dec 3; `calibx.js`): the 7 iron is the reference club. Each week's median carry of full 7 irons (5 or more, not drill shots) is drawn against the band from the weeks before it (±2 standard deviations, at least 3 yards); a latest week outside the band reads as drift and asks for a recheck (the same rule as `WB.drift7`, which drives the signal on This week). Data health lists the sessions in the date range (auto-import against dropped by hand), those restated from altitude, the shots flagged as misreads, the sessions without their own GSPro conditions, the sessions with an audit answer, and a table of sessions by GSPro conditions profile. Bias against outdoor laser carry waits on the range test (b20, parked).
- **Driver: speed to 260 and where the yards come from** (b58 and b75, Dec 3; `driver260.js`): at the top of Driver, a figures row of eight (carry, roll, total, ball speed, strike (smash), launch, spin, and attack angle as Not measured while the monitor sends no club data) for the last two weeks' counted drives against the two weeks before, following the Carry filter; **Speed to 260**, driver total by ball speed at sea level with a good strike and the best launch and spin (solid) and at today's launch and spin (dashed), the golfer's dot, the 260 line and the ball speed it needs; **Where the 260 yards come from**, a waterfall from today's typical drive through strike, launch and spin, and speed (`WB.levers`); and **Carry for the ball speed**, GSPro's typical carry against the model at today's and the best launch and spin, at GSPro's own conditions. **Driver sessions** (under More detail) lists each session's drives with a date that opens its shots. The model's best-launch searches are kept by their inputs (smash target, attack angle, the model fit, today's speeds and conditions), so they run once.
- **Yardage ranges** (b87, Dec 3): Import → Golfer settings has a Yardage ranges form for the golfer picked at the top: from and to yards for each club (driver as total). It reads and saves `config/yardages` (the ranges Eki gave by voice on Nov 29); saving rewrites the whole document with every other golfer's ranges, the note and extra fields kept, adds `edited`, and drops `est` (filled in from the spacing) only from a range whose numbers changed. Bag's whole-bag chart draws each stated range as a dashed box on the club's track, with "you said 145–155" (or "filled in …") under its numbers and a You said column in its table. The data audit uses the same ranges.
- **Screen names and More detail** (b85 phase 2, Nov 29): plain screen names: This week (was Command center), Progress (Progress and forecast), Driver (Driver lab), Simulator check (Calibration lab) and Your data (Data hub); `WB.viewName` and the rail carry them. Each long screen opens on the cards that answer its question, and the rest wait under a **More detail** bar that lists them: This week folds Insights, Signals, Questions to ask, Recent sessions and Weekly digest; Progress folds the speed outlook, Compare two weeks and History; Driver folds Consistency, Do the numbers add up? and the realistic look; Bag folds roll and landing angle, Bag changes and Club by club; Drill studio folds Topics to cover; Your data folds the logged week check, Log a week by hand, Data to capture, Benchmarks and Backlog. A folded section carries `data-more="<label>"` and the bar `data-more-bar`; the fold is per view and remembered on the device (`wb-more`; `WB.more(view)`, `WB.setMore(view, open)`). Folded cards aren't drawn until opened. An Ask answer or a #link that points into a fold opens it (`WB.reveal(el)`). Every view shows all cards with no bars.
- **Your week** (Home, b85 phase 2): the weekly loop in four steps for the current program week: import this week's sessions, see what changed (the Progress headline), plan the practice (the suggested drills) and log rounds and lessons, each with what's done and a button to the screen that does it. The rail shows six areas (Dec 3, the audit's fewer places): This week, Progress, Clubs, Practice, Rounds and Data. Clubs (Driver, Ball flight, Swing and strike, Bag, Partial shots), Practice (Drill studio, Coaching) and Data (Your data, Simulator check) show their screens as tabs above the screen (`data-area-tabs`), and an area's rail button (`data-area`) reopens the screen used last there (`wb-area-last`; `WB.areaOf`, `WB.openArea`). Notes about the data read as information (no club data) or a caution (low spin), not as errors.
- **This week** (was Command center; design package §3): the hero (the last two weeks' stock drives seen from the side, landing short of or past the 260 flag, with the median standard total), the figures row, what's happening, how it's moving and what needs to happen, then:
  - **Insights** (b49), checked on every import: what moved for real between the last two weeks with drives (a change of at least twice its standard error), the club speed trend over up to 8 weeks (Theil–Sen), the most common miss, and which tagged drills moved their number. Each carries the metric, the change, the shots behind it, how sure it is, the evidence and what to do.
  - **Next week's plan**: up to three drills from the prescriptions, each with why, the change to expect and the flight model's gain; drills from the coaches' latest lessons fill open places.
  - **Signals**: the spin check, unset GSPro conditions, 7-iron carry drift, an issue that keeps costing strokes in rounds, misread shots in the latest week, sessions restated from altitude, auto-import status, no recent sessions and open coaching homework, each opening its view.
  - **Recent sessions** (date, file, source, shots, the driver's median total; a tap opens the session) and the **Weekly digest**: one program week in a few lines, copied as text for the golfer or a coach.
- **Progress** (was Progress and forecast; design package v1, b74): the goal tracker sets the first two program weeks against the last two (each pooled, totals and carries restated at sea level and firmness 3) for driver total (260), the share of drives in the corridor (65%), smash (the target in settings), club speed (against the speed 260 needs), the ½ sand wedge's carry spread (3 yds; tagged half swings, or untagged ones at 65–80% of the club's 90th-percentile club speed, as in Partial shots), rushed-tempo holes per tournament round (completed rounds, from the per-hole journal) and long and straight, each with its target and change. Below it: the weekly driver total (median, middle half, the 260 line and the Theil–Sen trend carried up to 8 weeks ahead), small multiples (club speed against the speed 260 needs, smash against the target, corridor % against 65), what changed between the two windows as dumbbells (club speed, smash, curve spread as the spin axis's SD, launch and spin toward the driver's window, carry, total, start-line spread as the HLA's SD, corridor %), and milestones (the longest drive, restated, opening its shot; the best corridor week; the first 245+ week; the best smash week; weeks with 5 drives or more).
- **Coaching across the years** (b86, Nov 29): in the Coaching overview, from Claude's theme tags on each lesson (lower case, trailing s dropped): what is **still being called out** (3 or more lessons over six months or more, and again in the last 12 months), what is **new or growing** (more in the last 12 months than before), what has **gone quiet** (3 or more before, none in the last 12 months), what **more than one coach says**, and **themes by year** with the coaches who raised them.
- **Data audit** (Your data, Nov 28): checks every session of every golfer for drives filed under the wrong golfer (by driver ball speed), sessions holding both golfers' drives, sessions unlike the golfer's normal drives, a club that reads like the driver, single shots that fit another club, sessions with no driver to tell the golfer by, and dates unlike the GSPro file name. Clear cases apply in one tap; unclear ones are questions; every fix in place has Undo. The shot inspector moves a single shot to the other golfer and says why a shot was removed. Each finding has **Show the data** (Nov 28): the day and the GSPro file's time, the day's other sessions with their golfer, each club's ball speed (median, top at the 85th percentile) and carry against both golfers' numbers (median, top, fastest at the 98th percentile, carry, shots), and the share of each golfer's sessions within an hour of that time. Golfers' numbers come only from certain sessions: drives within 12 mph of that golfer's ball speed and 15 or more from the other's, or a session Eki answered. Questions about who hit a session say where the data points: a club whose top speed is over a golfer's fastest with it (by 4% and 2 mph, from 20 shots or more) rules that golfer out ("Points to"); top speeds within 8% of one golfer's and 15% or more off the other's, or a day whose other certain sessions are all one golfer's, make a lean. A session where one club rules a golfer out and another fits that golfer only leans (it could hold both golfers). **Answer the N the data points to** answers every "Points to" question in one tap, with the reason in the fix; each answer can be undone, and each golfer named adds that session to that golfer's numbers. Questions are listed newest first, and Copy the audit as text includes the data. From Nov 29 each finding reads as a plain question: the session by the golfer it's filed under, its day and time and its shot count; a short question ("Who hit this session?", "Iva's drives filed under Ira?", "Shot 102: a 9 iron, not a 6 iron?"); the facts behind it; and choices that say what they do ("Not sure (keep with Ira)", "Someone else (leave it out)"). Where the data leans, it says "Probably", "Maybe" or "Can't tell" and why, and **Accept the N "Probably" answers** answers those in one tap. The yardages Eki gave for each golfer's clubs (`config/yardages`) count too: a club whose carry (or total, where he gave total) sits within 8% of one golfer's range and 15% or more outside the other's matches that golfer, and clubs that all match one golfer settle the session ("sessions with the shorter yardages are Iva's") unless the speeds rule that golfer out. Each club row shows "you said" with the range.
- **Driver trends** (Driver): weekly trends for club speed, ball speed, smash, launch, spin and carry, with the spread of shots in each week and target windows; where drives land, with a ring holding about 86% of drives; shot shape and delivery (start direction, curve, face, path, attack angle, peak height, descent); golfers side by side.
- **Bag** (design package v1, b51): under the whole bag, **Landing angle sets the roll** (each club's median descent against the share of its total that is roll, over the single shots, with the trend across clubs), **Club detail** (a page per club, opened from the chips or by tapping a club in the whole bag: figures, carry by week with bag changes marked, dispersion, and roll if the fairways change, which moves GSPro's own roll by the flight model's change at each firmness) and **Bag changes** (dated changes to one club or the whole bag, saved per golfer).
- **Whole bag**: every club from the saved sessions (latest week, last 4 or 12 weeks, or all history): carry with its spread, total, speeds, smash, launch, spin, peak height and offline spread, plus a gapping chart that flags gaps under 7 yards, over 18 (25 around the woods), or clubs that carry farther than the next one up.
- **Club by club** (under Bag): each club's smash, launch, spin and descent against windows for the golfer's own speed, from the TrackMan LPGA Tour averages (spin scaled to the golfer's club speed; the driver uses the driver dashboard's windows), and carry against the tour carry scaled to the golfer's ball speed. Week by week: carry by club and week, or, with **Club** picked in the filters, that club's carry, ball speed, smash, launch, spin and descent by week against its windows. The Club filter also narrows a session's shot list in Shots.
- **Compare two weeks** (under Progress): any two imported weeks side by side for the club picked in the filters (the driver when none is): speeds, smash, share at the target smash, launch, spin, carry, total, spreads and, for the driver, share in the fairway, each marked real when the change is at least twice its standard error, and better or worse (launch and spin by distance from the club's window). **Strike over time**: every shot's smash in the date range, in the order hit, against the target smash, with a running median and weeks A and B shaded.
- **Consistency**: spread of each imported week, the share of shots at the target smash, and smash shot by shot.
- **Check**: whether ball speed ÷ club speed matches the device's smash.
- **Realistic look** and **Outlook**: carry and total from a ball-flight model calibrated to TrackMan data, step by step (strike, attack angle, speed), and the speed outlook with a range.
- **Shots**: drill down from the golfer to a week, a session and one shot; the inspector shows every field, whether the shot counts, the line it came from in the GSPro file, and a side view of its flight, and takes the shot's face-spray zone by tap (tap it again to clear it).
- **Ball flight**: the most common miss for a club from start line and curve, its shots against the rest as tracers over a night range (drawn through GSPro's launch, peak height, descent, carry and offline), side and top views, why it happens (with the swing-or-strike split once 3 of the pattern's shots have a face-spray zone), and its weekly trend.
  - **How high it flies** (b79, Dec 3): each full swing with GSPro's peak height and descent is sorted against the club's typical shot in the date range. Too high is a peak 20% over typical (or 5% over with a landing 5° steeper); too low mirrors it. Launch says why: a too-high shot launched 5° or more above typical is a **sky ball**, otherwise a **balloon** (spin lifted it); a too-low shot launched 3° or more below typical is a **low ball**, otherwise a **knuckle** (too little spin to hold it up). The card shows each family's share, its median flight from the side against normal height, and for the selected family what it usually means with its launch, spin, peak, landing, carry and total against normal. Needs 6 shots with peak height and descent.
- **Swing and strike**: club delivery measured when the monitor sends it, otherwise inferred from start line and curve (±1.5°), the strike on a driver face from face-spray zones (a shot tag's target such as “Mid center”), strike against curve (logged zones heel to toe and high to low, with smash, curve, start line, launch, spin and carry, and how much more toe and heel strikes curve than centered ones: the gear effect), delivery consistency, launch and spin, start line against curve.
- **Partial shots**: the wedge yardage book by club and swing length from shot tags; untagged wedge shots get a length suggested from their share of the club's full-swing speed, marked as suggested.
- **Drill studio**: whether each tagged drill moved its number (stock shots outside the drill blocks, two weeks before against the weeks after), prescriptions from the latest data, the tee-height ladder and the drill library.
- **Drill Runner** (in the Drill studio, made for the phone or iPad at the range): pick a plan (centered strike, tee-height ladder, speed ladder, start-line gate, wedge clock ladder, stock warm-up, or blocks of your own: drill, swing length, tee, intent, shots), then tap after every shot, on its face-spray zone when there is one. It shows the block and shot, and the time since the last shot. The run is saved after every tap, with a copy on the device if the connection drops. Once that day's GSPro file is imported, **Merge into the session** turns each block into a tag on its shot range and each zone into its shot's target, which Swing and strike reads; if shots were hit before the run started, set the run's first shot. A merge can be taken off again.
- **What's working and what isn't** (under Round journal): patterns across rounds from hole-by-hole scores and the 1–5 ratings: scoring by par type and by nine, round stats (fairways, greens, up and down, putts, three-putts, birdies, doubles) for all rounds against the last 3, ratings lately against before, the holes that cost the most on courses played twice or more, the latest things to work on, and the driver on the range (inside the fairway width) against fairways hit on the course.
- **Ask bar** (design package §3): an Ask field in the top bar, and the ten questions as chips on This week (under More detail): how far from 260, when 260 arrives, what changed with the driver this week, why drives miss, what to practice next, how far a club and swing length carries (any club, ¼ to full), how much a club rolls, whether the yardages are calibrated, what keeps going wrong in tournaments, and the golfers compared. Questions are read by their words, so “how far does my 7 iron carry” or “when does Iva get to 260” work too; naming a golfer picks them. Each answer is a card with the finding as a headline, one to three sentences with numbers, a small table, and a button that opens the view. It uses the same numbers as the views and follows the filters. A question it doesn't know lists the ten; free-text answers come later.
  - **Ask in your own words** (b80, Dec 3; `askfree.js`): a typed question that isn't one of the ten, or that has words the ten don't use ("over the season", "when it's cold", "best drive"), goes to Claude with the views' own numbers: the ten answers, every club's typical numbers (carry, total, spreads, fairway share, speeds, launch, spin, peak, landing, roll, most common miss, height families), the 260 goal and its levers, the driver week by week, the partial-shot yardages, the coach's stated yardages, the plan, the last four lessons, recent rounds (not ones in progress) and sessions, and the monitor's trust. A tool gives any club week by week. Claude answers in the card's shape (finding, one to three sentences, a table, the screen to open); the answer is checked, trimmed and shown as text, not stored, and says which numbers it came from. A question of the ten answers at once with **Ask Claude instead** one tap away; **Ask again** re-asks with fresh numbers. Without Claude in the view, the ten are listed as before.
- **Look and layout** (design package v1.1 §1): slate and sand, Sofia Sans with Extra Condensed figures; a grouped icon rail (Overview, Analyze, Improve, Trust the numbers) with the player card on laptops, a sideways tab bar under 1,100 px; the trust chip and mode switch in the top bar; filter pills (golfer, dates, fairway width, carry, club) that scroll sideways; a breadcrumb and each view's finding as its headline. On phones (under 600 px): one compact bar (Ask with only the data chips that need a check; the view switch on the import station only), the filters in one sideways row, no breadcrumb or filter note, long explanations clamped to two lines with More, and tables of 4 columns or more as blocks of label and value pairs (two to a line for wide tables), week rows labelled "Week 4". The driver trend charts sit in Driver, Topics in the Drill studio and the logged week check in Your data, so This week keeps the design package's cards.
- **Pick the GSPro export folder** (import station): one button reads every GSPro CSV in the folder, newest first, and adds only sessions not saved yet; dropping the whole folder works too. The browser asks to confirm the folder each time, and the app keeps no access to it afterwards (no desktop permissions needed).
- **Watch the GSPro export folder** (the Pin High app installed on the GSPro PC): choose the folder GSPro's Export CSV writes to once, in a small folder browser; while the app is open it checks the folder every 15 seconds and imports each new CSV like a dropped file (golfer by club speed, sessions already saved skipped, original lines kept). A file is marked done only when its save went through, so a failed save is retried at the next check. Files already in the folder are left alone unless you ask. Reading files needs the desktop app's full-access permission (declared in the page's `claude-artifacts-manifest` tag); the desktop app asks again after each newly published version, and the watch pauses with an *Allow and keep watching* button until then. The folder and the files already handled are kept on that computer only (`wb-watch` in its local storage), never in the database or git. Code: `watch.js`.
- **Sunlight mode**: paper and ink for phones used outdoors (design package §1). It comes on by itself on phones in the Round journal and the Drill studio; the switch in the Round journal sets it on or off for that device.
- **Golf notes** (`notes/`): a small offline app for a golfer's own phone, served by this repository's GitHub Pages at `/ap/driver-workbench/notes/`. Notes, ratings and scorecard photos stay on the phone (IndexedDB) until Send to coach shares one JSON file; **Import notes from a phone** in Rounds adds them to that golfer's rounds. It needs no Claude account.
  - **Hole by hole** in Golf notes: par, score, who is speaking, what went wrong, tempo, mood and energy, a note (the keyboard mic for talking) and what went well, in the same shape as Pin High's hole notes; Send to coach includes them and Import notes from a phone keeps them.
  - **Record only in tournaments**: reopening a tournament round that isn't marked complete shows no earlier notes; what's written is added to them on save, and nothing is sent until the round is complete (Rule 4.3a(3)). The offline copy is `golf-notes-v2`.
- **Hole notes** (per-hole journal): in the round form, one hole at a time for the phone: par and score, who is speaking, what went wrong (tee shot, approach, short game, putting, penalty, decision), tempo, mood and energy, a note (dictation where the device offers it) and what went well. Hole notes show under each round and in a list across rounds that filters by what went wrong, course, kind of round and hole, with scores coloured birdie, par, bogey and double. The patterns show what each issue costs against par; an issue in 3 rounds or more at over 0.3 strokes a hole becomes the Round journal headline.
- **Tournament mode** (Rule 4.3a(3)): a tournament round can be saved as in progress, record only. Notes can be added during the round, but earlier ones stay hidden; the round's notes, ratings and stats stay off the list, the patterns, the headlines and the Ask bar until it is marked complete.
- **Offline drafts**: round notes typed in the workbench are kept on the device as a draft; a round that can't be saved (no connection) waits on the device and is saved when the connection is back.
- **Rounds**: notes from rounds and practice rounds, made for the phone: ratings for driving, approach, short game, putting and the mental game, what happened, what to work on, voice notes (Claude dictation where the device offers it, else the keyboard's mic) and a scorecard photo that Claude can read into hole-by-hole scores to check and save.
- **Coaching**: lessons, calls and video reviews with the swing, putting, mental and fitness coaches: date, coach, kind, title and the transcript, pasted, dictated, or read from a file (.txt, .md, .vtt or .srt subtitles, a Word .docx, or a PDF with a text layer). Search finds words in every lesson and transcript.
  - **Claude's reading**: right after a lesson is saved, or from *Read it with Claude*, Claude reads the transcript for a short summary, the coach's cues, drills (how and how much), goals and targets, numbers mentioned, homework and themes. Only what the transcript says is kept; each list is checked and trimmed before it is saved.
  - **Numbers around a lesson**: swing lessons show driver club speed, ball speed and the share in a 30-yard fairway for the two weeks before and after (at least 5 drives each side); fitness lessons show the speeds; putting lessons show putts and three-putts per 18, and mental lessons the mental-game rating, from rounds in the four weeks either side, with the tournament rounds that followed and what happened in them (complete rounds only). Each links to its views (Ball flight and Swing and strike, the Round journal, Driver).
  - **The overview**: each coach's playbook (cues and drills from their latest two lessons), open homework to tick off (kept on the lesson), themes that come up in two or more lessons, and, once there are two coaches, *Compare the coaches*: where they agree and where they pull in different directions.
  - **From the coaches** (in the Drill studio): the drills and open homework from each coach's latest lesson.
- **Topics**, **History**, **Log a week by hand**, **Data to capture**, **Benchmarks**, **Backlog**.

Launch and spin targets follow each golfer's own club speed: the model's best launch and spin at that speed, the target smash and the target attack angle, widened to a window.

## Data and privacy

- Files are read on the device. Each session's parsed shots and its original CSV lines are stored.
- Data lives in the artifact's database on the owner's Claude account. The rule `read: view, write: owner` lets only the owner add or change data; anyone the owner shares the workbench with can only read it.
- Every club and every shot of each session is kept, so the whole-bag view and later versions can analyze all clubs from the same history.
- **Copy this golfer's shots as CSV** (import station, under Imported files) copies every saved shot to the clipboard as a backup a spreadsheet can open (as the app reads them: removed shots are labelled).
- **Shots with impossible numbers are removed from every number** (Eki, Nov 28), never from storage: smash above what the kind of club can give (wood 1.56, hybrid 1.52, iron 1.50, wedge 1.40), a wood or hybrid reading club speed above its ball speed, spin under 300 rpm or above the kind's ceiling (8,000 / 9,000 / 11,000 / 13,000), launch outside −10° to 40° (woods) or 50°, a spin axis beyond ±60°, a full-swing carry of 5 yards or less, club speed under 10 or over 130 mph, ball speed over 190 mph. The shot inspector shows the reason and can keep the shot.
- **Club speed above the ball speed on irons and wedges is a misread** (Eki, Nov 28): the shot keeps its ball numbers and drops club speed and smash.
- **Fixes** (`golfers/{id}/fixes/{session}`) sit on top of the stored shots and never change them: a club relabelled, shots taken out or kept, a date corrected, single shots given to the other golfer, or the whole session moved to them. Edits to a moved session (tags, zones, week, conditions) still go to its doc where it is stored.
- **Golfers are told apart by driver ball speed** once both have one in Golfer settings (Ira 129, Iva 100 mph): club speed read 68–93 mph on drives of one golfer that all left at about 100 mph, so the import no longer splits by club speed. Woods, hybrids and irons count by ball speed; wedges follow the session's majority; a wedge-only file falls back to club speed and the data audit asks about it.

How GSPro data is read:

- Columns a monitor fills with zeros for a club (attack angle, club path, face, dynamic loft when it reads no club data) count as not measured.
- GSPro's peak height is in feet; it is stored and shown in yards.
- The date comes from a date column, else the file name (GSPro names exports `gspro-exportMM-DD-YY-hh-mm-ss.csv`), else the file's save time.

Database layout:

| Path | Holds |
| --- | --- |
| `config/golfers` | Golfer list: id, name, week-1 Monday, typical driver club speed, typical driver ball speed (`ball`, which sorts files by golfer) |
| `config/yardages` | The yardages Eki gave for each golfer's clubs (Nov 29): `golfers.{id}.{club key}` = `{lo, hi, of: 'total' (driver) or carry, est: true where filled in from the spacing}`; read by the data audit |
| `config/conditions` | GSPro's conditions profile: altitude and elevation mode, temperature, fairway and green firmness, Use LM Carry, indoor or outdoor, ball. Until set, the SLC preset (4,450 ft) is assumed; each new session also records the conditions it was hit in |
| `golfers/{id}/sessions/{session}` | One GSPro session: date, week, file, driver label, all shots of all clubs (`shots_json`), a summary, a fingerprint for duplicates; `via: "watch"` when the GSPro PC's auto-import brought it in |
| `golfers/{id}/raw/{session}` | The session's original CSV header and lines (`-p2`, `-p3`… when longer than 200,000 characters); never loaded by the analysis |
| `golfers/{id}/weeks/w{NN}` | A week typed by hand: averages, conditions, notes |
| `golfers/{id}/sessions/{session}` → `tags` | Optional list of shot ranges with drill, swing length, tee height, intent and target; tags merged from a drill run also carry `src: "runner"` and the run's id in `run`; a zone tapped in the shot inspector is a one-shot tag with `src: "zone"` |
| `golfers/{id}/runs/{run}` | A Drill Runner run: date, plan, blocks (drill, swing, tee, intent, shots), one entry per shot (block, face-spray zone or none, seconds since the shot before), started, updated and ended times, done, and the session it was merged into with the first shot (`merged`) |
| `golfers/{id}/rounds/{round}` | A round's notes: date, course, kind, score, ratings, what happened, what to work on, hole-by-hole scores, and the scorecard photo's asset id (the photo itself is an artifact asset, never in git); a tournament round in progress has `live: true`, and `live: false` with `completed_at` once marked complete. Each hole may also carry `note`, `well`, `issues` (a list), `tempo`, `mood` and `speaker`. Saving from the form keeps any stored field the form doesn't show |
| `golfers/{id}/lessons/{lesson}` | A coaching lesson: date, area (Swing, Putting, Mental, Fitness), coach, kind (Lesson, Call, Video review), title, source and file name, characters, words, how many text parts, Claude's reading (`insights`: summary, cues, drills, goals, numbers, homework, themes; `insights_at`) and the homework ticked off (`done`, the homework's positions) |
| `golfers/{id}/lesson_text/{lesson}` | The lesson's transcript (`-p2`, `-p3`… past 180,000 characters or about 220 KB a part); read only to show, search or read a lesson. Backups copy the lessons without it |
| `golfers/{id}/coaching/compare` | Claude's comparison of the coaches: where they agree, where they pull in different directions, how many lessons it read, when |
| `golfers/{id}/bag/{id}` | A dated bag change (b51): `date`, `club` (a club key or `all`), `clubName`, `change`, `at`, `schema: 1`; in the backup and restore |
| `golfers/{id}/fixes/{session}` | Fixes from the data audit or the shot inspector for a session stored under this golfer: `clubs` (shot → club label; `Unknown…` labels belong to no club), `out` (shot → reason; "moved…" or removed), `keep` (shots kept despite the rules), `give` (shot → golfer it counts for), `to` (the whole session counts for that golfer), `date`, `ok` (checks answered "keep as it is"), `golfer` (the golfer named when asked who hit a session; the session then counts as certain for her), `why`, `by`, `at` |
| `audit/summary` | The data audit's latest counts and open items (newest first, up to 150; each with its type, golfer, session, date, file, text and, from Nov 28, `lean`, `strength` (strong, lean or none) and `why`), written by the owner's device when they change (at most every 10 minutes) so a check can read them |
| `backlog/{id}` | Backlog items: title, area, priority, status |

## Keeping history safe as the app is upgraded

- **Upgrades never touch the data.** Each upgrade publishes a new version of the same Claude artifact; its database stays as it is. Only deleting the artifact would erase it, so it is never deleted or replaced by a new artifact.
- **Everything is kept at full detail.** Each session stores every club and every shot. From this version on it also keeps the session's original CSV lines (`golfers/{id}/raw/{session}`), so later features can read columns the app doesn't use yet, such as course, hole and round data.
- **Older sessions can get their originals too.** Sessions saved before originals were kept show as already saved; dropping the same export folders again attaches the original lines to them, without duplicating anything.
- **Backups.** On the import station, *Backup and restore* copies everything as one JSON file (golfers, typed weeks, sessions under the golfer that stores them, fixes, rounds, drill runs, coaching lessons without their transcripts, backlog). Restoring adds only what is missing and never overwrites. Keep a recent backup and the GSPro export folders together.

Rules every upgrade follows (for whoever changes the code, including Claude):

1. Never rename or remove a stored field, and never rewrite stored documents to a new shape. Add new fields as optional.
2. Readers handle every older document shape. Today's differences: schema 1 sessions have no `schema`, `peak_unit` or `has_raw`; their peak height is in feet, and monitors' zero-filled club data counts as not measured.
3. New sessions carry `schema: 2`; rounds and drill runs carry their own `schema: 1` (raise a collection's number when its shape changes, and add the reader for it here).
4. Run `npm test` in `tests/` before publishing. It checks importing, sorting, attaching originals, backup and restore, and the analysis on sample data.

## Layout of this folder

```
app/
  index.html    page structure for both views
  style.css     styles, light and dark
  runtime.js    data store, drawing, Claude database, desktop install, views
  import.js     GSPro CSV reading, session split, sorting by club speed, saving
  app.js        analysis: weeks, checks, scenarios, dashboard, topics, settings
  model.js      ball-flight and roll model
  rounds.js     round notes, voice notes and scorecard photos
  shots.js      drill-down from golfer to week, session and shot, with the shot inspector
  goals.js      the goal tracker: 260 and long-and-straight, restated at sea level, the club speed 260 needs, and each goal's first two weeks against the last two
  bagx.js       Bag below the whole bag: landing angle against roll, a page per club, dated bag changes
  driver260.js  Driver: figures row, speed to 260, waterfall, carry check, driver sessions
  progress.js   Progress below the goal tracker: weekly driver total, small multiples, what changed, milestones
  calibx.js     Simulator check: the 7-iron drift watch and data health
  swingtag.js   Your data: swing-length tagging from club speed
  datasrc.js    Your data: sources and pipeline
  weekplan.js   Drill studio: this week's plan with coach notes
  eqtest.js     Bag: equipment tests, A against B
  calib.js      Simulator check: the spin check per club, and the flight model fitted to GSPro's carry (used by the what-ifs)
  patterns.js   What's working and what isn't: patterns across rounds
  compare.js    Compare two weeks (real-or-noise calls) and the strike view (smash by shot over time)
  clubs.js      Club by club: windows per club at the golfer's speed (TrackMan LPGA averages), week-by-week club trends, the Club filter
  trust.js      data trust: what the monitor's data can be trusted for, with banners where spin or club data matter
  command.js    This week: what's happening, how it's moving, what needs to happen, the week's fairway, alerts
  shell.js      the Pin High shell: breadcrumb, player card in the rail, the current tab kept in view on narrow screens
  hero.js       the This week hero: range scene of the last two weeks' stock drives, the figures row with sparklines, the Path-to-260 ruler
  heads.js      finding headlines for the seven older views (design package §3), e.g. "43 yards to 260, and speed is most of the gap"
  lab.js        shared by the four lab views: every club's shots with tags, flight paths through GSPro's numbers, the night-range scene, the driver face
  flight.js     Ball flight
  swing.js      Swing and strike
  partials.js   Partial shots
  drills.js     Drill studio
  runner.js     Drill Runner: block plans, shot and zone taps saved as you go, merging a run into the day's session as tags
  ask.js        Ask bar: reads the ten questions (and variants) and answers each from the views' own calculations
  askfree.js    Ask in your own words: the views' numbers and a club tool, sent to Claude; the answer checked and shown in the card
  watch.js      Auto-import: watches the GSPro export folder in the installed app and imports each new CSV
  coach.js      Coaching: lessons and transcripts (typed, dictated, or read from text, subtitle, Word and PDF files), search, the lesson list
  insights.js   This week: insights checked on every import, next week's plan, signals, recent sessions, weekly digest
  audit.js      Data audit: wrong golfer, wrong club, unlike sessions, dates; fixes and questions with Undo
  coaching.js   Coaching with Claude: each lesson's reading, the numbers around it, playbooks, homework, themes, the coaches compared, the Drill studio's card
tests/
  workbench.test.js   end-to-end test in jsdom with an in-memory database
  sample-data/        synthetic GSPro range exports
```

## Updating the live app

Changes here don't reach the installed apps by themselves. The live app is published from `app/` to the Driver Workbench artifact: ask Claude to republish from this folder. Installed copies pick up the new version when they reload.

Opening `app/index.html` directly in a browser shows the page without saving, since the database exists only inside Claude.

## Tests

From the root of the `ap` repository:

```
cd driver-workbench/tests
npm install
npm test
```

`npm run samples` rewrites the synthetic files in `tests/sample-data/`.

## Speed with a lot of history (b52, Dec 3)

Target: any filter, golfer or screen change redraws in under 300 ms with 50,000 shots. Measured in Chrome on 50,410 generated shots (250 sessions of about 200 for one golfer), up to the painted frame: every screen now takes 12 to 140 ms (before: up to 1.9 s on Swing and strike, 1.3 s on This week, 2.1 s on Every view). What changed, none of it touching stored data:

- **Answers kept by their inputs.** The ball-flight model (`model.js`) keeps each answer by its exact inputs, and the best-launch search behind the 260 tracker, the levers and the plan is no longer repeated on every redraw (`WB.modelMemo`, keyed with the model fit). Shot records (`labshots`), each week's numbers (`csvweeks`) and each session's numbers (`sessionrows`) are kept per stored session and rebuilt only when that session or its tags change. Club names are read once per label.
- **Charts of single shots draw at most 1,000 dots**, an even spread across the list in order, with a note under the chart ("The chart shows 1,000 of 15,090 shots, spread evenly; the numbers use all of them"). Medians, spreads and every other number use all shots. A chart's table shows its first 2,000 rows; Copy as CSV has every row.
- **Each figure is drawn once**, at its final width, when the browser reports its size, instead of once while the screen was being built and again after.
- **Every view draws a section when it comes within about a screen of view.** Sections further down keep their last drawing, dimmed, until then.
- Medians sort plain numbers as typed arrays; number and date formatters are made once.

The suite runs in about 90 seconds now (was about 7 minutes).
