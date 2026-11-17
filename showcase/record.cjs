// Records one scenario of the Ivy candidate app as screencast frames with timestamps.
const { chromium } = require('/Users/aswinkumarnair/Desktop/Exp/openable/node_modules/playwright-core')
const fs = require('fs')
const path = require('path')
const name = process.argv[2]
const out = path.join(__dirname, name)
fs.rmSync(out, { recursive: true, force: true })
fs.mkdirSync(out, { recursive: true })
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
;(async () => {
  const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--mute-audio', '--hide-scrollbars'] })
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 })
  const page = await ctx.newPage()
  const cdp = await ctx.newCDPSession(page)
  const frames = []
  const marks = []
  let n = 0
  let t0 = 0
  cdp.on('Page.screencastFrame', async (f) => {
    const file = `f${String(n++).padStart(5, '0')}.jpg`
    fs.writeFileSync(path.join(out, file), Buffer.from(f.data, 'base64'))
    if (!t0) t0 = f.metadata.timestamp
    frames.push({ file, t: f.metadata.timestamp - t0 })
    cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }).catch(() => {})
  })
  const mark = (m) => (marks.push({ m, t: frames.length ? frames[frames.length - 1].t : 0 }), console.log(name, m, marks[marks.length - 1].t.toFixed(1)))
  const key = (k) => page.keyboard.press(k)
  const nextIs = (text, timeout = 240000) => page.waitForFunction((t) => document.querySelector('[aria-label="Next step"]')?.title.startsWith(t), text, { timeout })
  const url = { a: 'http://localhost:4212/', b: 'http://localhost:4212/?at=8', c: 'http://localhost:4212/?at=11', d: 'http://localhost:4212/?at=13' }[name]
  await page.goto(url)
  await page.addStyleTag({ content: '.glass{opacity:0!important}' })
  await sleep(800)
  if (name !== 'd') {
    await key('v')
    await page.click('[aria-label="Mute Ivy"]', { force: true })
    await page.mouse.move(720, 300)
  }
  await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 90, everyNthFrame: 1 })
  await sleep(700)
  if (name === 'a') {
    mark('gate')
    await page.click('button:has-text("Join")')
    mark('join')
    const box = await page.waitForSelector('textarea[aria-label="Your answer"]', { timeout: 120000 })
    mark('ask')
    await sleep(900)
    await box.type("I'm Ashwin, a front-end developer with four years in React.", { delay: 38 })
    await sleep(500)
    await key('Enter')
    mark('answered')
    await page.waitForSelector('[data-act="run"]', { timeout: 120000 })
    mark('workspace')
    await nextIs('Next: Install')
    mark('tour-end')
    await sleep(1200)
    await key('n')
    mark('install')
    await nextIs('Next: Start the app')
    await sleep(1500)
    await key('n')
    mark('dev')
    await nextIs('Next: Run the tests')
    await sleep(2500)
    mark('end')
  } else if (name === 'b') {
    await page.click('button:has-text("Join")')
    mark('join')
    await nextIs('Next: Fix ticket 1')
    await sleep(1500)
    await key('n')
    mark('play')
    // What is on screen over time, to cut by.
    let lastTab = ''
    const poll = setInterval(async () => {
      const tab = await page.evaluate(() => document.querySelector('[data-act^="tab:"]')?.closest('.flex.min-w-0')?.querySelector('.font-medium [data-act]')?.dataset.act ?? '').catch(() => '')
      if (tab && tab !== lastTab) (lastTab = tab), mark(tab)
    }, 200)
    await nextIs('Next: Fix ticket 2')
    clearInterval(poll)
    mark('done')
    await sleep(2000)
    mark('end')
  } else if (name === 'c') {
    await page.click('button:has-text("Join")')
    mark('join')
    await nextIs('Next: Submit')
    await sleep(3000)
    await key('n')
    mark('submit')
    await nextIs('Next: Confirm submit')
    await sleep(1800)
    await key('n')
    mark('confirmed')
    await sleep(5000)
    mark('end')
  } else {
    mark('done-screen')
    await sleep(3500)
    mark('end')
  }
  await cdp.send('Page.stopScreencast')
  fs.writeFileSync(path.join(out, 'frames.json'), JSON.stringify({ frames, marks }))
  await browser.close()
  console.log(name, 'frames', frames.length, 'secs', frames[frames.length - 1].t.toFixed(1))
})().catch((e) => (console.error(name, 'FAILED', e.message), process.exit(1)))
