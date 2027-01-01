/* 与 check-language.cjs 共用 Playwright、Edge 和 8087 端口的本地预览。 */
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const tips = require('../tips.json');

(async () => {
  const browser = await chromium.launch({ channel: 'msedge', headless: true });
  try {
    const origin = 'http://127.0.0.1:8087/';
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.route('**/*', r => r.request().url().startsWith(origin) ? r.continue() : r.abort());
    await page.addInitScript(() => { Math.random = () => 0; });
    const hint = page.locator('#dock-hint');
    const input = page.locator('#dock-input');
    const progress = () => page.evaluate(() => JSON.parse(localStorage.getItem('x1-tips')));
    const seed = data => page.evaluate(value => localStorage.setItem('x1-tips', JSON.stringify(value)), data);
    const expect = async id => {
      assert.equal((await progress()).recent.at(-1), id);
      assert.equal(await hint.textContent(), tips.find(t => t.id === id).text);
      assert.ok(await hint.isVisible());
    };
    const run = async cmd => {
      if (await page.locator('#command-toggle').getAttribute('aria-pressed') === 'false') {
        await page.locator('#command-toggle').click();
      }
      await input.fill(cmd);
      await input.press('Enter');
    };
    await page.goto(origin);
    await expect('first-meeting');
    await page.reload();
    await expect('meet-again');
    await page.reload();
    await page.reload();
    await expect('looking-for');
    // 模拟时钟会覆盖 performance 的导航记录，先以真实刷新验收。
    await page.clock.install({ time: new Date('2026-12-30T12:00:00') });
    await seed({ ...await progress(), visits: 99 });
    await page.reload();
    await expect('webmaster');
    await run('man');
    assert.match(await page.locator('.command-output').textContent(), /man x1shang/);
    await run('man x1shang');
    await page.waitForURL('**/#about');
    const days = await page.locator('.stat strong').first().textContent();
    await run('date');
    assert.ok((await page.locator('.command-output').textContent()).includes('第 ' + days + ' 天'));
    await run('sudo');
    assert.equal(await page.locator('.command-output').textContent(), '你确定你是站长吗？');
    await run(':q');
    assert.equal(await page.locator('#command-toggle').getAttribute('aria-pressed'), 'false');
    await run(':q!');
    assert.equal(await page.locator('#command-toggle').getAttribute('aria-pressed'), 'false');
    await expect('quit-vim');
    for (let i = 1; i <= 7; i++) {
      await page.locator('#theme-toggle').click();
      if (i === 3) await expect('theme-button');
      if (i === 5) await expect('blinded');
      if (i === 7) await expect('silence');
    }
    for (let i = 0; i < 16; i++) {
      const last = (await progress()).recent;
      await page.clock.fastForward(30000);
      const { recent } = await progress();
      assert.ok(!last.includes(recent.at(-1)));
      assert.equal(recent.length, 8);
    }
    await page.clock.fastForward(840000);
    await expect('outer-wilds-22');

    const photos = await page.evaluate(() => AUTO.photos.map(p => p.id));
    await seed({ ...await progress(), photos: photos.slice(1) });
    await page.goto(origin + 'articles/allowing-ai-without-outsourcing-thinking/');
    await page.evaluate(() => { location.hash = 'photography'; });
    await page.locator('[data-photo="' + photos[0] + '"]').scrollIntoViewIfNeeded();
    await page.waitForFunction(() => JSON.parse(localStorage.getItem('x1-tips')).recent.at(-1) === 'gallery-complete');
    await expect('gallery-complete');
    await page.reload();
    assert.equal((await progress()).photos.length, photos.length);
    assert.notEqual((await progress()).recent.at(-1), 'gallery-complete');

    const seen = tips.filter(t => !['never', 'pool', 'all'].includes(t.trigger)).map(t => t.id);
    await seed({ visits: 101, seen });
    await page.goto(origin);
    await expect('more-to-see');
    await page.clock.fastForward(6000);
    await expect('know-more');
    await page.reload();
    assert.ok(!['more-to-see', 'know-more'].includes((await progress()).recent.at(-1)));

    // 只保留候选项和一个兜底，验证日期边界、首条限制及样式。
    let candidates, random = 0;
    await page.route('**/tips.js*', async r => {
      const response = await r.fetch();
      const body = 'Math.random = () => ' + random + ';\n'
        + 'window.AUTO.tips = ' + JSON.stringify([...candidates, tips[1]]) + ';\n' + await response.text();
      await r.fulfill({ response, body });
    });
    async function select(id, date = '2026-10-11T12:00:00') {
      candidates = [tips.find(t => t.id === id)];
      await page.clock.setFixedTime(new Date(date));
      await seed({ visits: 5 });
      await page.goto(origin);
    }
    // 普通项权重 1，兜底的技术项权重 2。分界点应为 1/3。
    random = 0.33;
    await select('from-2026');
    await expect('from-2026');
    random = 0.34;
    await select('from-2026');
    await expect('command-mode');
    random = 0;
    await select('centenary', '2027-01-01T12:00:00');
    assert.equal(await hint.textContent(), '本站距离成为百年老站，还有99年');
    await select('next-millennium', '2027-01-01T12:00:00');
    assert.equal(await hint.textContent(), '诶，今年是2027年，所以明年是3027年，对吧？');
    await select('shared-song');
    await expect('command-mode');
    await page.evaluate(() => Object.defineProperties(document.querySelector('#audio'), {
      paused: { value: false }, readyState: { value: 4 }
    }));
    await page.clock.fastForward(30000);
    await expect('shared-song');
    await select('night-city', '2076-06-01T08:00:00');
    await expect('command-mode');
    await select('night-city', '2077-06-01T05:59:59');
    await expect('command-mode');
    await page.clock.setFixedTime(new Date('2077-06-01T06:00:00'));
    await page.clock.fastForward(1000);
    await expect('night-city');
    await select('night-city', '2077-12-31T09:59:59');
    await expect('night-city');
    await select('night-city', '2077-12-31T10:00:00');
    await expect('command-mode');
    await select('time-traveler', '2078-01-01T00:00:00');
    await expect('command-mode');
    await page.clock.setFixedTime(new Date('2027-01-01T00:00:00'));
    await page.clock.fastForward(1000);
    await expect('time-traveler');
    await select('time-traveler', '2026-01-01T00:00:00');
    await expect('time-traveler');
    for (const [id, date] of [['night-owl', '2026-01-01T02:00:00'], ['birthday', '2026-04-15T12:00:00'], ['new-year-eve', '2026-12-31T12:00:00']]) {
      await select(id, date);
      await expect(id);
      await select(id, '2026-01-01T04:00:00');
      await expect('command-mode');
    }
    for (const t of tips.filter(t => t.first === false)) {
      await select(t.id);
      await expect('command-mode');
      await page.clock.fastForward(30000);
      await expect(t.id);
    }
    await select('bold');
    assert.equal(await hint.locator('strong').count(), 2);
    assert.equal(await hint.evaluate(el => el.getAnimations({ subtree: true }).length), 0);
    await select('italic');
    assert.equal(await hint.locator('em').count(), 2);
    await select('latex');
    await hint.locator('.math-fallback').first().waitFor();
    assert.equal(await hint.locator('.math-inline').count(), 2);
    await select('rainbow');
    const hues = await hint.locator('.tip-letter').evaluateAll(els => els.map(el => Number(el.style.getPropertyValue('--hue'))));
    assert.equal(new Set(hues).size, Array.from(candidates[0].text).length);
    assert.ok(hues[4] - hues[3] < hues[2] - hues[1]);
    await select('blank');
    assert.equal(await hint.textContent(), '');
    // 两条都超过底栏宽度，确保能读到末尾，切换后从头显示。
    candidates = ['long-a', 'long-b'].map(id => ({ id, text: id + '很长的提示'.repeat(24) + '末尾' }));
    for (const width of [320, 390, 1440]) {
      await page.setViewportSize({ width, height: 844 });
      await seed({ visits: 5 });
      await page.goto(origin);
      assert.equal(await hint.textContent(), candidates[0].text);
      const { travel, offsets } = await hint.evaluate(el => {
        const text = el.querySelector('.tip-text');
        const [animation] = text.getAnimations();
        animation.pause();
        const travel = text.offsetWidth - el.clientWidth;
        const ms = travel / 32 * 1000;
        const offsets = [0, 1500, 2500, 3500, 1500 + ms, 3000 + ms, 4000 + ms].map(time => {
          animation.currentTime = time;
          return Math.round(el.getBoundingClientRect().left - text.getBoundingClientRect().left);
        });
        return { travel, offsets };
      });
      assert.deepEqual(offsets, [0, 0, 32, 64, travel, travel, travel - 32]);
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      const wait = Math.max(30000, Math.ceil(travel / 32 * 1000 + 3000));
      await page.clock.fastForward(wait);
      assert.equal(await hint.textContent(), candidates[1].text);
      assert.ok(await hint.evaluate(el => Math.abs(el.firstElementChild.getBoundingClientRect().left - el.getBoundingClientRect().left) < 1));
    }
    assert.deepEqual(errors, []);
    console.log('PASS: Tips, commands, visit history, recent IDs, time and date gates, gallery, completion and formatting.');
  } finally {
    await browser.close();
  }
})().catch(e => { console.error(e); process.exitCode = 1; });
