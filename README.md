# Cyclone, Typhoon and Mistral

One dependency-free FTMS indoor-bike app, served by GitHub Pages, with a three-button launcher and three workout sections:

- Cyclone: open-ended workouts with optional chosen MP3 audio.
- Typhoon: timed workouts, bundled music, results and performance history.
- Mistral: 5, 10, 15, 20, 25 or 30 miles or kilometres, with automatic stopping at the target and assertive half-unit distance announcements. Cadence is polite and pauses around distance messages. Near the finish, Mistral announces 200, 100 and 50 yards remaining in miles mode, or metres in kilometre mode. At completion or early Stop, it shows and reads Time and Average speed (mph or km/h), without comparisons or personal-best commentary. Time runs from Start to Stop/completion, including the opening tones and reconnection intervals; average speed is actual distance divided by that elapsed time.

The page stays loaded when changing sections. `src/shell.js` owns the only native Bluetooth device, GATT connection and FTMS notification subscription. Each engine receives data only while its section is open. Connect once, then use Back and open another section: the connected bike is ready for Start. Stop and Back do not disconnect the bike. A genuine disconnect triggers automatic retries; Cyclone/Mistral keep the active workout and audio running, while Typhoon preserves its previous incomplete-workout behaviour.

The root launcher has no landmark regions. Hidden sections are removed from layout and the accessibility tree. Back remains visible throughout each section, including Typhoon countdown and results. Returning to the launcher ends any current workout according to that section's normal early-stop rules, pauses its audio, cancels pending start tones/playback, releases its screen wake lock and retains the Bluetooth connection. Browser Back/Forward changes sections without loading another document. Existing `/cyclone/`, `/typhoon/` and `/mistral/` URLs redirect into the appropriate section.

All sections share the existing origin-wide `cyclone-typhoon-distances-v1` ledger, stored in kilometres. Cyclone and Mistral use the phone's local calendar day for Today; Mistral converts displayed values to its selected unit. Totals refresh on section entry. Existing `cyclone-sessions` and completed `typhoon-sessions-v1` records still migrate exactly once. Typhoon's performance/PB history remains separate in `typhoon-sessions-v1`, and only completed Typhoon workouts enter that performance/PB history. New early stops now retain distance and detailed measurements in the shared ledger as well. Reset in any section clears shared distances; Typhoon reset additionally clears its performance history.

Cyclone and Mistral use Typhoon's countdown and Go tones, followed by its one-second gap before workout media becomes audible. Media begins within the Start tap through a silent Web Audio gain stage; after the tones it rewinds and becomes audible without a second playback request. Stop pauses media before the finish sound, including Mistral's automatic distance finish. Playback errors are shown and announced with a manual Play fallback. Typhoon's established music playback and cache-only preloader remain separate and unchanged in purpose.

## Source and build

Edit `src/shell.js`, `src/units.js`, `src/workout-data.js`, `src/more-data.html`, `src/more-data.js`, `src/launcher.html` and the three section sources, then run:

```text
python build.py
```

The standard-library-only builder scopes each section's CSS and IDs, wraps its engine in a private scope, resolves Typhoon music paths, and writes `index.html`, `app.css`, `app.js` and the legacy URL redirects. Generated CSS and JS URLs include a content hash so deployed updates load together. Commit sources and generated files. There is no build step or dependency installation on the live site.

## Verification

`tests/journeys.cjs` uses Playwright installed outside this repository. Start `python -m http.server 8765`, set `PLAYWRIGHT_MODULE` to the external Playwright module directory if needed, then run `node tests/journeys.cjs`. Set `CYCLONE_BROWSER=webkit` for the WebKit journey checks. Windows Playwright WebKit lacks Web Audio, so actual Web Audio/MP3 playback integration runs in Chromium.

The suite covers one connection and one notification subscription across all sections, shared Today and distance resets, independent Typhoon completed history, Mistral target/milestone behaviour, interrupted starts, browser navigation, legacy links, remembered-device connection, reconnecting during an active ride without another chooser, and real MP3 decoding/playback in Cyclone and Mistral. Bluetooth is simulated: physical bike and iPhone/WebBLE/VoiceOver behaviour require device testing.

Run `node tests/mistral-results.cjs` against the same test server for Mistral finish cues and results: true yard conversions, threshold/cadence priority, repeat-workout resets, both speed units, early stopping, long and zero durations, and cancellation on leaving. It also supports `CYCLONE_BROWSER=webkit`.

## More data and resumed sessions

Every section has a More data button. Its plain data screen defaults to Today (the local calendar day); All time includes all saved rides. Both combine all three sections and include the active ride so far. Mistral uses its selected distance/speed units; Cyclone and Typhoon use kilometres. Back restores focus without stopping the workout. Browser Back/Forward also works between the workout and More data.

New ledger entries retain elapsed time, time-weighted power/cadence/speed/resistance/MET samples where supplied, peaks, work in kJ, body weight and reported calorie deltas. Calories use bike totals when supplied, otherwise the existing power-based 24% efficiency estimate, visibly labelled. Watts/kg uses the weight captured at the start of each ride; the shared weight setting is editable for future rides. Detailed samples are aggregated into summaries, not stored as unlimited raw packet histories. Existing completed Typhoon summaries are used where linked to a distance entry; other older rides remain distance-only. Missing data is shown as Not recorded, never fabricated.

The shared FTMS parser reads optional energy/MET/time fields at their correct offsets, tolerates both deployed resistance layouts and rejects malformed packets. Engine distance accumulators rebase after a counter reset, long packet gap or implausible jump; they handle 24-bit rollover without turning stale bike counters into a completed Mistral ride. Active sessions with no bike data for over ten minutes are retired at the last received data when the app resumes or new data arrives; both wall time and monotonic time are checked. Pending Typhoon countdowns are also cancelled after a prolonged suspension. A resumed audio context must be running before opening tones are scheduled; failures give a manual audio fallback without silently ending the workout.

Run `node tests/data-and-resume.cjs` for FTMS optional fields, counter protections, weighted summaries, reported calories, history coverage, Today/All time, weight snapshots, unit conversions, data-screen accessibility, a simulated day-long gap and delayed/interrupted audio startup. The test supports Chromium and WebKit. These simulated conditions do not establish the exact cause of a particular iPhone/WebBLE incident; physical testing remains necessary.

## VoiceOver reading and units

More data uses a plain screen with Back, native headings and buttons, and one text node per `Label: value` row. It adds no dialog, region, group, definition-list, status or ARIA selected-state announcements. The selected period is identified in the button text. Combined-results and coverage help appear below the data and units button. Automatic cadence, distance and workout-result speech remains unchanged in purpose; the live announcement nodes live outside the hidden workout screens so they still work while reading More data.

Each workout screen has a bottom units button, including Mistral in addition to its distance-picker control. More data has its own units button which updates the originating section. Preferences persist per section. Mistral keeps the physical target in metres when converting an active ride and updates milestone units and result speed appropriately. All stored distances remain kilometres. More data is available only on the Connect/Start/Stop workout view, including Typhoon before Start and during capture; it is hidden on pickers and countdown, but remains available on the post-workout screens in all three sections.

Heart-rate readings and averages/peaks are no longer collected or displayed. The parser still skips that optional byte to preserve the alignment of subsequent fields. Previously retained heart-rate measurements are removed from shared ledger summaries without altering the rides or other data.

`node tests/reading-and-units.cjs` verifies the reading structure, one-node stats, unsupported-field removal, tool visibility, saved units, browser/focus navigation, ongoing announcements while reading data and an active Mistral target surviving a unit conversion. It runs in Chromium and WebKit; actual iPhone VoiceOver swipe behaviour still needs device confirmation.

## Startup and media handovers

Cyclone and Mistral protect the main action during audio startup, including when a bike-connection callback arrives during the opening sounds. The opening sequence cannot call the session-expiry/finish logic. Back can still cancel startup immediately. After the tones (or an audio fallback), the main action becomes Stop.

Audio playback remains independent of capture. A chosen file ending, being paused or being replaced does not reset the ride clock, accumulated distance, cadence milestones, detailed measurements or target. Choose the next workout file and tap Play to continue its audio within the same ride. Mistral finishes at the original physical distance target; Cyclone finishes on Stop/Back, subject to the separate existing abandoned-session cleanup.

`node tests/startup-and-media.cjs` reproduces the previous one-second ride from a second Start activation during the beeps, verifies repeat-activation protection and connection callbacks, then checks audio ending/replacement/Play retain one ride in both sections. In Chromium it also uses real MP3 playback and a genuine ended event followed by another MP3 before completing Mistral's original target. The rest of the journey, resume, data and unit suites remain applicable.
