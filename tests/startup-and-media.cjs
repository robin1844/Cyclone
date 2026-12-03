const assert = require('node:assert/strict');
const { chromium, webkit } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const { installBike } = require('./journeys.cjs');
const path = require('node:path');
const browserType = process.env.CYCLONE_BROWSER === 'webkit' ? webkit : chromium;
const base = process.env.CYCLONE_TEST_URL || 'http://127.0.0.1:8765/';

async function main() {
  const browser = await browserType.launch();
  try {
    for (const app of ['cyclone', 'mistral']) {
      const page = await browser.newPage();
      const errors = [];
      page.on('pageerror', error => errors.push(error.message));
      await installBike(page, true);
      await page.clock.install();
      await page.goto(base);
      await page.waitForFunction(() => typeof Bike !== 'undefined' && Bike.isConnected());
      await page.locator('#open-' + app).click();
      if (app === 'mistral') await page.locator('#mistral-section [data-distance="5"]').click();
      await page.locator('#' + app + '-audio-file').setInputFiles({ name: 'first.mp3', mimeType: 'audio/mpeg', buffer: Buffer.from('mock media') });
      await page.locator('#' + app + '-main-btn').click();
      await page.clock.runFor(1000);
      // Model a delayed second VoiceOver/browser activation of the same Start tap.
      await page.evaluate(app => document.getElementById(app + '-main-btn').dispatchEvent(new MouseEvent('click', { bubbles: true })), app);
      const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('cyclone-typhoon-distances-v1') || '[]'));
      if (saved.length) console.log(app + ' prematurely saved a ' + saved.at(-1).metrics?.durationSeconds + ' second workout');
      assert.equal(saved.length, 0, 'An activation during the opening sounds must not stop or record the ride');
      assert.equal(await page.locator('#' + app + '-main-btn').isDisabled(), true);
      await page.evaluate(app => sections[app].connection(Bike.device),app);
      assert.equal(await page.locator('#' + app + '-main-btn').isDisabled(), true);
      await page.clock.runFor(4500);
      assert.equal(await page.locator('#' + app + '-main-btn').textContent(), 'Stop');
      assert.equal(await page.locator('#' + app + '-main-btn').isDisabled(), false);
      await page.evaluate(() => { sendBikeData(0); sendBikeData(500); });
      const before = await page.evaluate(() => WorkoutData.entries().find(entry => entry.live));
      // Audio ending and selecting/replacing another file are media-only actions.
      await page.evaluate(app => {
        const audio = document.getElementById(app + '-workout-audio');
        audio.pause(); audio.dispatchEvent(new Event('ended'));
      }, app);
      assert.equal(await page.locator('#' + app + '-main-btn').textContent(), 'Stop');
      await page.locator('#' + app + '-audio-file').setInputFiles({ name: 'second.mp3', mimeType: 'audio/mpeg', buffer: Buffer.from('more mock media') });
      await page.clock.runFor(2000);
      await page.locator('#' + app + '-play-btn').click();
      await page.evaluate(() => sendBikeData(1000));
      const after = await page.evaluate(() => WorkoutData.entries().find(entry => entry.live));
      assert(after.metrics.durationSeconds > before.metrics.durationSeconds);
      assert.equal(after.km, 1);
      assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('cyclone-typhoon-distances-v1')).length), 0);
      assert.equal(await page.evaluate(() => bikeCalls.connect), 1);
      if (app === 'mistral') {
        await page.evaluate(() => sendBikeData(8047));
      } else await page.locator('#cyclone-main-btn').click();
      const final = await page.evaluate(() => JSON.parse(localStorage.getItem('cyclone-typhoon-distances-v1')));
      assert.equal(final.length, 1);
      assert.equal(final[0].km, app === 'mistral' ? 8.047 : 1);
      assert(final[0].metrics.durationSeconds > before.metrics.durationSeconds);
      assert.deepEqual(errors, []);
      await page.close();
      console.log('PASS: ' + app + ' startup ignores repeat activation; audio end/replacement/Play preserves one timer, distance and ride record.');
    }

    if (process.env.CYCLONE_BROWSER === 'webkit') return;
    // Real browser decoding and a genuine ended event, followed by another MP3.
    const page = await browser.newPage();
    await installBike(page, true, true);
    await page.goto(base);
    await page.waitForFunction(() => typeof Bike !== 'undefined' && Bike.isConnected());
    await page.locator('#open-mistral').click();
    await page.locator('#mistral-section [data-distance="5"]').click();
    await page.locator('#mistral-audio-file').setInputFiles(path.join(__dirname, '../typhoon/audio/track-28-97-bpm.mp3'));
    await page.locator('#mistral-main-btn').click();
    await page.waitForFunction(() => !document.getElementById('mistral-main-btn').disabled && !document.getElementById('mistral-workout-audio').paused, null, { timeout: 15000 });
    await page.evaluate(() => { sendBikeData(0); sendBikeData(1000); });
    const elapsed = await page.evaluate(() => WorkoutData.elapsed());
    await page.waitForFunction(() => Number.isFinite(document.getElementById('mistral-workout-audio').duration));
    await page.evaluate(() => {
      const audio = document.getElementById('mistral-workout-audio');
      audio.currentTime = audio.duration - 0.2;
    });
    await page.waitForFunction(() => document.getElementById('mistral-workout-audio').ended);
    assert.equal(await page.locator('#mistral-main-btn').textContent(), 'Stop');
    await page.locator('#mistral-audio-file').setInputFiles(path.join(__dirname, '../typhoon/audio/track-27-95-bpm.mp3'));
    await page.locator('#mistral-play-btn').click();
    await page.waitForFunction(() => !document.getElementById('mistral-workout-audio').paused && document.getElementById('mistral-workout-audio').currentTime > 0.1);
    await page.evaluate(() => sendBikeData(3000));
    assert(await page.evaluate(() => WorkoutData.elapsed()) > elapsed);
    assert.equal(await page.evaluate(() => WorkoutData.entries().find(entry => entry.live).km), 3);
    assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('cyclone-typhoon-distances-v1')).length), 0);
    await page.evaluate(() => sendBikeData(8047));
    assert.equal(await page.locator('#mistral-main-btn').textContent(), 'Start');
    assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('cyclone-typhoon-distances-v1')).length), 1);
    console.log('PASS: genuine MP3 end and replacement playback continue Mistral until the original target, with one saved ride.');
  } finally { await browser.close(); }
}
main().catch(error => { console.error(error); process.exitCode = 1; });
