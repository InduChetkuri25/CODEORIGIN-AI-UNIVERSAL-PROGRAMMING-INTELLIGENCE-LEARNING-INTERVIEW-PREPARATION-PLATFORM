import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { chromium } from 'playwright'
import { createServer } from 'vite'

// Test the actual browser workers across the frame boundary. No application API required.
const server = await createServer({
  configFile: false, appType: 'custom', server: { host: '127.0.0.1', port: 4112, hmr: false },
})
server.middlewares.use((req, res) => {
  res.setHeader('Content-Type', 'text/html')
  res.end('<body><script type=module>import { runCode } from "/packages/runner/index.ts"; window.runCode = runCode</script>')
})
let browser
try {
  await server.listen()
  browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH || (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined),
  })
  const page = await browser.newPage()
  await page.goto(server.resolvedUrls.local[0])
  await page.waitForFunction(() => typeof window.runCode === 'function')
  const run = (language, code, inputs = [''], files = {}) => page.evaluate(
    args => window.runCode(args.language, args.code, args.inputs, undefined, args.files),
    { language, code, inputs, files },
  )
  const inputs = ['2\n4', '3\n5\n']
  const py = await run('python', 'from calc import add\nprint(add(int(input()), int(input())))', inputs,
    { 'calc.py': 'def add(a, b): return a + b' })
  const js = await run('javascript', 'const add = require("./calc"); print(add(+input(), +readline()))', inputs,
    { 'calc.js': 'module.exports = (a,b) => a + b' })
  for (const result of [py, js]) {
    assert.deepEqual(result.map(r => r.stdout), ['6\n', '8\n'])
    assert.ok(result.every(r => r.stderr === '' && r.ms >= 0))
  }
  assert.match((await run('javascript', 'let = !'))[0].stderr, /SyntaxError/)
  assert.match((await run('python', 'print(1/0)'))[0].stderr, /ZeroDivisionError/)
  assert.match((await run('javascript', 'print("a".repeat(65537))'))[0].stderr, /exceeds/)
  assert.match((await run('javascript', 'new Worker("test.js")'))[0].stderr, /disabled|constructor/)
  assert.match((await run('javascript', 'indexedDB.open("test")'))[0].stderr, /SecurityError/)
  assert.match((await run('javascript', 'return fetch("/private")'))[0].stderr, /disabled/)
  assert.match((await run('python', 'import js\njs.fetch("/private")'))[0].stderr, /AttributeError/)
  assert.match((await run('javascript', 'while(true){}'))[0].stderr, /TLE/)
  const cancelled = await page.evaluate(async () => {
    const controller = new AbortController()
    setTimeout(() => controller.abort(), 100)
    try {
      await window.runCode('javascript', 'while(true){}', [''], controller.signal)
    } catch (err) {
      return err.name
    }
  })
  assert.equal(cancelled, 'AbortError')
  assert.equal(await page.locator('iframe').count(), 0)
  console.log('Runner passed Python, JavaScript, multi-file batches, errors, limits, isolation and cancellation.')
} finally {
  await browser?.close()
  await server.close()
}
