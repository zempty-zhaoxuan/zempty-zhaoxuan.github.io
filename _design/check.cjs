// Local regression checks for the 0171af5 design snapshot. No HTTP server required.
const { chromium } = require('playwright-core')
const assert = require('node:assert/strict')
const { pathToFileURL } = require('node:url')
const { join } = require('node:path')
const { gzipSync } = require('node:zlib')
const href = pathToFileURL(join(__dirname, 'prototype.html')).href

async function check(browser) {
  const options = { locale: 'zh-CN', colorScheme: 'light', viewport: { width: 375, height: 842 } }
  const p = await browser.newPage(options)
  const errors = []
  p.setDefaultTimeout(4500)
  p.on('pageerror', err => errors.push(err.message))
  await p.route(/^https?:/, r => r.abort())
  const one = s => p.locator(s).first()
  const click = s => one(s).click()
  const count = s => p.locator(s).count()
  async function go(hash) {
    await p.evaluate(h => { location.hash = h }, hash)
    await p.waitForFunction(h => route === h, hash)
  }
  const press = key => p.keyboard.press(key)
  async function search(text) {
    await press('Control+k')
    await one('dialog input').fill(text)
    return one('.result').getAttribute('href')
  }
  await p.goto(href)
  assert.equal(await p.evaluate(() => document.activeElement.tagName), 'BODY')
  await press('Tab')
  assert.equal(await p.evaluate(() => document.activeElement.className), 'skip')
  const svg = await p.evaluate(() => document.querySelector('.scene svg').outerHTML)
  assert.ok(Buffer.byteLength(svg) <= 40 * 1024 && gzipSync(svg).length <= 12 * 1024 && await count('.scene path') <= 150)
  console.log('SVG bytes / gzip / paths', Buffer.byteLength(svg), gzipSync(svg).length, await count('.scene path'))
  assert.equal(await count('.item'), 12)
  const urls = await p.evaluate(() => {
    const urls = []
    for (let i = 1; i <= 5; i++) {
      home(i)
      urls.push(...$$('.lead h1 a,.item h3 a').map(a => a.hash))
    }
    home()
    return urls
  })
  assert.deepEqual(urls, Array.from({ length: 58 }, (_, i) => '#post-' + i))
  await click('.pager a')
  await p.waitForFunction(() => route === 'page-2')
  assert.equal(await count('.item'), 13)
  await click('.tabs a[href="#topic-1"]')
  await p.waitForFunction(() => route === 'topic-1')
  assert.equal(await count('.item'), 33)
  await go('home')
  await click('[data-save="1"]')
  await click('button.menu')
  await click('dialog a[href="#saved"]')
  await p.waitForFunction(() => route === 'saved')
  await p.reload()
  assert.equal(await count('.item'), 1)
  await click('[data-do=clear]')
  await press('Escape')
  assert.equal(await count('.item'), 1)
  await click('[data-do=clear]')
  await click('[data-do=clear-confirm]')
  assert.equal(await count('.item'), 0)
  await go('home')
  await click('.cover-link a')
  await p.waitForSelector('.entry')
  assert.equal(await count('.entry h2'), 10)
  assert.equal(await count('.entry h3'), 40)
  await click('.outline-btn')
  assert.equal(await p.evaluate(() => getComputedStyle(document.documentElement).overflowY), 'hidden')
  await p.locator('dialog summary').filter({hasText:'五种常见场景'}).click()
  await p.locator('dialog a').filter({hasText:'拍夕阳'}).click()
  await p.waitForFunction(() => location.hash.includes('~') && currentHead > 20)
  assert.ok(await p.evaluate(() => document.activeElement.getBoundingClientRect().top >= $('.read-controls').getBoundingClientRect().bottom))
  await click('[data-do=font]')
  await click('[data-size="2"]')
  await press('Escape')
  assert.equal(await one('.entry').evaluate(el => getComputedStyle(el).fontSize), '20px')
  await go('home')
  await click('.search-btn')
  await one('dialog input').fill('xyznomatch9863')
  assert.equal(await one('dialog input').getAttribute('aria-expanded'), 'false')
  assert.equal(await count('[aria-activedescendant]'), 0)
  await press('Escape')
  assert.ok(await p.evaluate(() => document.activeElement.matches('.search-btn')))
  for (const [q, re] of [
    ['拍夕阳', /^#post-0~/], ['提高单手拍摄效率', /^#post-0~/], ['第３４题', /^#post-8$/],
    ['34', /^#post-8$/], ['二分查找', /^#series-1$/], ['Binary Search', /^#series-1$/], ['L001', /^https:\/\/blog\.zempty\.sg\/finance\/l001\/$/]
  ]) {
    const hit = await search(q)
    console.log(q, hit)
    assert.match(hit, re)
    await press('Escape')
  }
  await search('提高单手拍摄效率')
  await press('Enter')
  await p.waitForFunction(() => current === 0 && currentHead > 0)
  assert.ok(await p.evaluate(() => {
    const h = headings[currentHead], next = headings[currentHead+1]
    const body = document.createRange()
    body.setStartAfter(h)
    if (next) body.setEndBefore(next)
    else body.setEndAfter($('.entry'))
    return body.toString().includes('提高单手拍摄效率')
  }))
  await go('finance')
  assert.equal(await one('.course .link').getAttribute('href'), 'https://blog.zempty.sg/finance/l001/#sheet')
  await search('yazi')
  await press('Enter')
  await p.waitForFunction(() => current === 1)
  for (const name of ['wrap', 'copy']) {
    const box = await one('[data-do=' + name + ']').boundingBox()
    assert.ok(box.width >= 44 && box.height >= 44)
  }
  const code = await one('pre').textContent()
  await click('[data-do=wrap]')
  assert.equal(await one('pre').textContent(), code)
  assert.equal(await count('.soft'), 1)
  await p.evaluate(() => Object.defineProperty(navigator, 'clipboard', {value: {writeText: async text => {window.testCopy = text}}}))
  await click('[data-do=copy]')
  assert.equal(await p.evaluate(() => window.testCopy), code)
  await click('[data-do=theme]')
  assert.ok(await p.evaluate(() => document.documentElement.classList.contains('dark-theme')))
  await click('[data-do=share]')
  assert.equal(await p.evaluate(() => window.testCopy), await one('.trail a.link').getAttribute('href'))
  await go('series-1')
  assert.equal(await count('.compact'), 8)
  await click('.compact')
  await p.waitForFunction(() => current === paths[1].ids[0])
  await click('.after a')
  await p.waitForFunction(() => current === paths[1].ids[1])
  await click('.after a')
  await p.waitForFunction(() => current === 8)
  assert.ok(await count('.read-tags a'))
  await go(await p.evaluate(() => 'post-' + paths[1].ids.at(-1)))
  assert.equal(await one('.after a').getAttribute('href'), '#series-1')
  for (const [name, n] of [['Java',31], ['二分查找',9]]) {
    await go('tags')
    await click('[data-tag="'+name+'"]')
    await p.waitForFunction(() => route.startsWith('tags-'))
    assert.equal(await count('.item'), n)
  }
  await go('archive')
  assert.equal(await count('.compact'), 58)
  console.log('Navigation, reading, search, lessons, storage and keyboard checks passed.')
  await go('home')
  for (const width of [320,375,390,414,704,705,768,992,1024,1279,1280,1440]) {
    await p.setViewportSize({width, height:820})
    const bad = await p.evaluate(() => {
      const bad = []
      for (const ratio of [1,1.5,2]) {
        root.style.fontSize = (ratio * 16) + 'px'
        for (const el of $$('.mast .tool,.tabs a')) {
          const r = el.getBoundingClientRect()
          if (r.width && (r.right > innerWidth || r.left < 0 || r.width < 44 || r.height < 44)) bad.push([ratio, el.outerHTML.slice(0,60)])
        }
      }
      root.style.fontSize = ''
      return bad
    })
    assert.deepEqual(bad, [], 'Header at ' + width + ': ' + JSON.stringify(bad))
  }
  for (const width of [320,375,390,414,768]) {
    await p.setViewportSize({width, height:820})
    const bad = await p.evaluate(() => {
      const issues = []
      for (size of [1,2]) for (const post of articles) {
        history.replaceState(null, '', '#post-' + post.id)
        render()
        const entry = $('.entry')
        if (entry.scrollWidth > entry.clientWidth + 1 || document.body.scrollWidth > innerWidth ||
            main.scrollWidth > main.clientWidth + 1 || $$('h1').length !== 1) issues.push([post.id,size])
      }
      return issues
    })
    assert.deepEqual(bad, [], 'Overflow or title count at ' + width + ': ' + JSON.stringify(bad))
  }
  const noJS = await browser.newPage({...options, javaScriptEnabled:false})
  await noJS.goto(href)
  await noJS.locator('summary').first().click()
  assert.equal(await noJS.locator('details[open] a:visible').count(), 8)
  assert.equal(await noJS.locator('details a[href^="https://blog.zempty.sg/"]').count(), 70)
  const privatePage = await browser.newPage(options)
  await privatePage.route(/^https?:/, r => r.abort())
  await privatePage.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', { get() { throw new Error('Storage disabled') } })
  })
  await privatePage.goto(href)
  await privatePage.locator('[data-save="1"]').click()
  assert.match(await privatePage.locator('#status').textContent(), /仅本次/)
  await privatePage.locator('button.menu').click()
  await privatePage.locator('dialog a[href="#saved"]').click()
  await privatePage.waitForSelector('.sub .item')
  await privatePage.reload()
  assert.equal(await privatePage.locator('.item').count(), 0)
  assert.deepEqual(errors, [])
  console.log('12 header widths, 3 text scales, 580 article layouts and no-JS directory passed.')
}

;(async () => {
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH || undefined})
  try { await check(browser) } finally { await browser.close() }
})().catch(error => {console.error(error); process.exitCode = 1})
