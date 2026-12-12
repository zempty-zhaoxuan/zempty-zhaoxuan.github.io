'use strict';

// Exercise a local build with no listener and no traffic to the live blog.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright-core');
const root = path.resolve(process.argv[2] || '_site');
const origin = 'https://blog.test';
const errors = [];

async function openPage(browser, options = {}) {
  const page = await browser.newPage({
    locale: 'zh-CN', colorScheme: 'light', viewport: { width: 375, height: 812 }, ...options
  });
  page.setDefaultTimeout(5000);
  page.on('pageerror', error => errors.push(error.message));
  await page.route('**/*', route => {
    const url = new URL(route.request().url());
    if (url.origin !== origin) return route.abort();
    let file = path.resolve(root, '.' + decodeURIComponent(url.pathname));
    if (file !== root && !file.startsWith(root + path.sep)) return route.abort();
    if (fs.statSync(file, { throwIfNoEntry: false })?.isDirectory()) file = path.join(file, 'index.html');
    return fs.existsSync(file) ? route.fulfill({ path: file }) : route.fulfill({ status: 404 });
  });
  return page;
}

async function bookmarks(page) {
  await page.goto(origin);
  await page.keyboard.press('Tab');
  assert.equal(await page.evaluate(() => document.activeElement.className), 'skip-link');
  const first = page.locator('.featured-card .bookmark');
  const next = page.locator('.post-card .bookmark').first();
  const newest = await next.getAttribute('data-save-post');
  await first.click();
  await next.click();
  await page.locator('.nav-menu summary').click();
  await page.locator('.nav-menu [data-saved-link]').click();
  const rows = page.locator('#saved-items .post-card');
  await rows.first().waitFor();
  await page.reload();
  assert.equal(await rows.count(), 2);
  assert.equal(await rows.first().locator('h3 a').getAttribute('href'), newest);
  await rows.first().locator('.bookmark').click();
  assert.equal(await rows.count(), 1);
  await page.locator('[data-clear-saved]').click();
  await page.keyboard.press('Escape');
  assert.equal(await rows.count(), 1);
  await page.locator('[data-clear-saved]').click();
  await page.locator('dialog button[value=clear]').click();
  await page.locator('.saved-empty').waitFor();
  await page.goto(origin);
  assert.equal(await first.getAttribute('aria-pressed'), 'false');
  await page.locator('.read-cta').click();
  await page.locator('.post-header .bookmark').click();
  await page.goto(origin);
  assert.equal(await first.getAttribute('aria-pressed'), 'true');
}

async function lessonBookmarks(browser) {
  const page = await openPage(browser, { viewport: { width: 320, height: 760 } });
  await page.goto(origin);
  const post = page.locator('.featured-card .bookmark');
  const postUrl = await post.getAttribute('data-save-post');
  await post.click();
  const lessonUrl = '/finance/l001/';
  await page.goto(origin + '/finance/');
  const row = page.locator(`.fc-lesson-row:has(a[href="${lessonUrl}"])`);
  await row.locator('.bookmark').click();
  assert.equal(await row.locator('.bookmark').getAttribute('aria-pressed'), 'true');
  assert.equal(page.url(), origin + '/finance/');
  await row.locator('.fc-line').click();
  const bookmark = page.locator('.fc-lesson-head .bookmark');
  await bookmark.waitFor();
  assert.equal(await bookmark.getAttribute('aria-pressed'), 'true');
  await bookmark.click();
  await page.reload();
  assert.equal(await bookmark.getAttribute('aria-pressed'), 'false');

  await page.locator('.fc-lesson-head a[href="#sheet"]').click();
  await page.locator('#basic').fill('7631.25');
  const result = await page.locator('#annual-base').textContent();
  await bookmark.click();
  assert.equal(await page.locator('#basic').inputValue(), '7631.25');
  assert.equal(await page.locator('#annual-base').textContent(), result);
  assert.deepEqual(await page.evaluate(() => JSON.parse(localStorage.getItem('zempty-saved-posts-v1'))), [postUrl, lessonUrl]);
  assert.ok(await page.evaluate(() => !JSON.stringify([localStorage, sessionStorage]).includes('7631.25')));

  await page.locator('.nav-menu summary').click();
  await page.locator('.nav-menu [data-saved-link]').click();
  const cards = page.locator('#saved-items .post-card');
  await cards.first().waitFor();
  await page.reload();
  assert.equal(await cards.count(), 2);
  assert.match(await page.locator('#saved-info').textContent(), /1 篇文章 · 1 节课/);
  assert.match(await cards.first().locator('.post-card__meta').innerText(), /财商课\s*第 001 课/);
  await cards.first().locator('.post-card__link').click();
  await page.waitForURL(origin + lessonUrl);
  await bookmark.waitFor();
  assert.equal(await bookmark.getAttribute('aria-pressed'), 'true');
  await page.setViewportSize({ width: 1280, height: 850 });
  await page.locator('.saved-link').click();
  await cards.first().locator('.bookmark').click();
  assert.equal(await cards.count(), 1);
  assert.equal(await cards.first().locator('.post-card__link').getAttribute('href'), postUrl);
  await page.goto(origin + '/finance/');
  assert.equal(await row.locator('.bookmark').getAttribute('aria-pressed'), 'false');
  await row.locator('.bookmark').click();
  await page.locator('.saved-link').click();
  await page.locator('[data-clear-saved]').click();
  await page.locator('dialog button[value=clear]').click();
  await page.locator('.saved-empty').waitFor();
  assert.equal(await page.evaluate(() => localStorage.getItem('zempty-saved-posts-v1')), null);
}

async function reading(page) {
  // These articles have nested sections, Chinese anchors, tables and code.
  await page.goto(origin + '/iphone/');
  await page.locator('.post-toc summary').click();
  const link = page.locator('.toc-list a').filter({ hasText: '拍夕阳' });
  if (!await link.isVisible()) {
    await link.locator('xpath=../preceding-sibling::li[button][1]/button').click();
  }
  await link.click();
  await page.waitForFunction(() => document.querySelector('.post-toc a[aria-current]')?.hash === location.hash);
  assert.ok(await page.evaluate(() => {
    const target = document.querySelector(':target');
    return !document.querySelector('.post-toc').open && document.activeElement === target &&
      target.getBoundingClientRect().top >= document.querySelector('.reader-tools').getBoundingClientRect().bottom;
  }));
  await page.locator('.size-picker summary').click();
  await page.locator('[data-size=large]').click();
  await page.keyboard.press('Escape');
  await page.reload();
  assert.equal(await page.locator('.entry').evaluate(el => getComputedStyle(el).fontSize), '20px');
  await page.locator('[data-theme-toggle]').click();
  await page.goto(origin + '/leetcode-34-search-range-analysis/');
  assert.ok(await page.evaluate(() => document.documentElement.classList.contains('dark-theme')));
  await page.locator('.post-toc summary').click();
  await page.locator('.toc-list a').filter({ hasText: '解法二' }).click();
  await page.waitForFunction(() => document.querySelector(':target')?.textContent.startsWith('解法二'));
  // Do not touch the system clipboard.
  await page.evaluate(() => Object.defineProperty(navigator, 'clipboard', {
    value: { writeText: async text => { window.copied = text; } }
  }));
  const block = page.locator('.entry h2:target ~ * .code-block-wrapper').first();
  const code = await block.locator('pre').textContent();
  await block.locator('.copy-code-button').click();
  await page.waitForFunction(() => window.copied !== undefined);
  assert.equal(await page.evaluate(() => window.copied), code);
  await page.evaluate(() => { delete window.copied; });
  await block.locator('.wrap-code-button').click();
  assert.equal(await block.locator('.wrap-code-button').getAttribute('aria-pressed'), 'true');
  await block.locator('.copy-code-button').click();
  await page.waitForFunction(() => window.copied !== undefined);
  assert.equal(await page.evaluate(() => window.copied), code);
  await page.evaluate(() => {
    navigator.clipboard.writeText = async () => { throw Error('blocked'); };
    document.execCommand = () => false;
  });
  await block.locator('.copy-code-button').click();
  // A visual selection string omits the trailing newline in a pre. Inspect the actual selected nodes.
  assert.equal(await page.evaluate(() => window.getSelection().getRangeAt(0).toString()), code);
  await page.setViewportSize({ width: 1280, height: 850 });
  await page.locator('.post-toc[open]').waitFor();
  await page.locator('.size-picker summary').click();
  await page.locator('[data-size=small]').click();
  await page.keyboard.press('Control+k');
  await page.locator('#search-palette-input').fill('提高单手拍摄效率');
  await page.locator('.search-result').first().waitFor();
  await page.keyboard.press('Enter');
  await page.waitForURL('**/iphone/#*');
  await page.waitForFunction(() => document.querySelector('.post-toc a[aria-current]')?.hash === location.hash);
  assert.equal(await page.locator('.entry').evaluate(el => getComputedStyle(el).fontSize), '16px');
}

async function fallbacks(browser) {
  const plain = await openPage(browser, { javaScriptEnabled: false });
  await plain.goto(origin);
  assert.equal(await plain.locator('[data-save-post]:visible,[data-saved-link]:visible,[data-search-open]:visible,[data-theme-toggle]:visible').count(), 0);
  await plain.locator('.nav-menu summary').click();
  await plain.locator('.nav-menu a[href="/series/"]').click();
  await plain.locator('.series-card a').first().click();
  await plain.locator('.catalog-list a').first().click();
  await plain.locator('.post-toc summary').click();
  await plain.locator('.toc-list a').first().click();
  assert.ok(new URL(plain.url()).hash);
  await plain.goto(origin + '/finance/');
  assert.equal(await plain.locator('.bookmark:visible').count(), 0);
  await plain.locator('.fc-line').first().click();
  assert.equal(await plain.locator('.bookmark:visible').count(), 0);
  assert.ok(await plain.locator('.fc-lesson-head h1').isVisible());

  const limited = await openPage(browser);
  const disable = key => Object.defineProperty(window, key, { get() { throw Error('blocked'); } });
  await limited.addInitScript(disable, 'localStorage');
  await limited.goto(origin);
  await limited.locator('.featured-card .bookmark').click();
  assert.match(await limited.locator('.notice').textContent(), /标签页/);
  await limited.goto(origin + '/saved/');
  assert.equal(await limited.locator('.post-card').count(), 1);
  await limited.goto(origin + '/finance/l001/');
  await limited.locator('.fc-lesson-head .bookmark').click();
  assert.match(await limited.locator('.notice').textContent(), /标签页/);
  await limited.goto(origin + '/saved/');
  assert.equal(await limited.locator('#saved-items [data-lesson]').count(), 1);
  await limited.addInitScript(disable, 'sessionStorage');
  await limited.goto(origin);
  await limited.locator('.featured-card .bookmark').click();
  assert.match(await limited.locator('.notice').textContent(), /无法保存/);
  await limited.locator('.read-cta').click();
  await limited.locator('.size-picker summary').click();
  await limited.locator('[data-size=large]').click();
  assert.match(await limited.locator('.size-picker [role=status]').textContent(), /仅在本页/);
}

async function run() {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
  try {
    const page = await openPage(browser);
    await bookmarks(page);
    await lessonBookmarks(browser);
    await reading(page);
    await fallbacks(browser);
    assert.deepEqual(errors, []);
    console.log('阅读测试通过 · 文章与课程书签、试算隐私、目录、字号、主题、复制、搜索、无脚本与存储受限');
  } finally {
    await browser.close();
  }
}

run().catch(error => { console.error(error); process.exitCode = 1; });
