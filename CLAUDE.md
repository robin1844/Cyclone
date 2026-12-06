# Cyclone combined-site briefing

Keep this project dependency-free and suitable for GitHub Pages and the WebBLE iPhone browser.

- The root page is only a three-button launcher for Cyclone, Typhoon and Mistral.
- Do not add a Main landmark or other visible content to the launcher.
- Keep the small header Back button visible throughout all three apps; it always returns directly to the root launcher.
- Preserve the independent workout engines in `src/cyclone.html`, `src/typhoon.html` and `src/mistral.html`. Edit sources, then run `python build.py`; commit the generated root HTML/CSS/JS and legacy redirects.
- Cyclone Connect establishes the bike connection and leaves the app ready; Start begins data capture and restarts the selected audio from the beginning, while Stop records the session, stops audio, and retains the live connection for another Start.
- If Cyclone loses GATT during an active workout, keep the session and audio running, leave Stop available, and retry the same device automatically. Reconnection resumes bike data in the existing session and must never restart the selected audio.
- The persistent shell owns the only native bike connection and FTMS subscription. Section switches and Back must not navigate the document or disconnect the bike. On app entry, silently reconnect a previously authorised bike when supported; Connect remains the fallback. All sections become ready only after FTMS notifications are active.
- Share the Bluetooth connection through `src/shell.js` and share distance through the origin-wide `cyclone-typhoon-distances-v1` ledger.
- Keep Typhoon completed performance/PB history in `typhoon-sessions-v1`. New early stops retain shared distance and detailed measurements without entering its PB history.
- Typhoon's seventeen-track library follows descending BPM order from 97 to 90.
- Keep Typhoon tracks near -13 LUFS and free of leading or trailing silent runs of 80 milliseconds or more; preserve internal pauses and a small click-safe edge margin.
- Preserve one-time migration from legacy `cyclone-sessions` and completed `typhoon-sessions-v1` records.
- All reset flows clear the combined distance ledger; Typhoon's reset additionally clears Typhoon workout history.
- In Typhoon, only `#music` may play or be unmuted. Keep `#music-preload` permanently paused and muted as a cache-only preloader; never swap the two elements.
- Typhoon's large action button becomes Stop during a workout and is the sole early-exit control.
- Register Typhoon's Media Session `nexttrack` action to invoke the same guarded music-advance function as the on-screen button, enabling AirPods and system media controls without introducing another audio player.
- Typhoon's automatic plan excludes tracks heard in the preceding workout. Explicit Next song or Media Session skips use the remaining planned tracks without repetition, then every other unplayed library track before wrapping, so a user-requested skip may eventually override that exclusion.

- Mistral preserves Cyclone workout, audio and reconnect behaviour, with a distance picker and automatic stopping at the selected target. Store Mistral distances in the shared ledger in kilometres with source `mistral`; convert display values to the selected unit. Keep cadence polite and distance milestones assertive.

- Back must end active capture, cancel pending countdown/media start, pause all outgoing audio and refresh shared totals on entering another section. Clear outgoing Media Session controls and register Typhoon Next only while Typhoon is open. Keep legacy section URLs as redirects into root hash routes.

- More data combines all three sections for Today and All time. Preserve old distance-only records and linked Typhoon detail; never fabricate missing historical metrics. Store new summaries on shared ledger entries, snapshot weight per ride and mark calorie estimates. Keep opening/closing the data screen independent of workout capture, playback and Bluetooth.
- Do not revive stale countdowns after a long absence. Retire abandoned capture at its last data, wait for interrupted audio to resume before scheduling tones, and reject implausible raw distance jumps or gap/reset deltas.

- More data is a plain screen, without ARIA landmark/group/dialog/definition-list clutter. Keep automatic workout announcements in the global visually hidden host; do not hide or suppress them when showing data. Each displayed stat is one text node containing its label, colon and value.
- Remember units per section and expose a bottom units button on every Connect/Start/Stop screen and More data. Unit changes must preserve the physical Mistral target. Hide More data on pickers and countdown; keep it available on post-workout results in every section. Do not collect/display heart-rate data; skip its packet byte and remove only previously stored heart-rate fields.

- Cyclone/Mistral show disabled Starting during opening audio, then enable Stop. Ignore repeat Start activations during that phase, including after connection callbacks. Back must still cancel immediately. Audio sequencing must never call workout expiry/finish; ended, paused and replaced media must not reset or end capture, timing, distance or Mistral target.
