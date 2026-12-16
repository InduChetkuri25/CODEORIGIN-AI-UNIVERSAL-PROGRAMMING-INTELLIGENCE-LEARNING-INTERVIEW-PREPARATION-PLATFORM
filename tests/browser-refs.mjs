// Cross-check the exact student-facing test sets with the same browser runtimes as the app.
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { chromium } from 'playwright'
import { createServer } from 'vite'
import { problems, generatedTests } from '../packages/content/problems.ts'

const server = await createServer({
  configFile: false, appType: 'custom',
  server: { host: '127.0.0.1', port: 4115, hmr: false },
})
server.middlewares.use((request, response) => {
  response.setHeader('Content-Type', 'text/html')
  response.end('<body><script type="module">import { runCode } from "/packages/runner/index.ts"; window.runCode = runCode</script>')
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
  assert.equal(problems.length, 100)
  for (const language of ['javascript', 'python']) {
    let executed = 0
    for (const problem of problems) {
      const suite = new Map()
      for (const test of [...problem.tests, ...generatedTests(problem.id)]) suite.set(test.input, test)
      const inputs = Array.from(suite.keys())
      const results = await page.evaluate(
        ({ language, source, inputs }) => window.runCode(language, source, inputs),
        { language, source: problem.solution[language], inputs },
      )
      assert.equal(results.length, inputs.length)
      results.forEach(({ stdout, stderr }, i) => {
        const label = [language, problem.id, 'case', i + 1].join(' ')
        assert.equal(stderr, '', label + ': ' + stderr)
        assert.equal(stdout.trimEnd(), suite.get(inputs[i]).expected, label)
        executed++
      })
    }
    console.log(language + ': ' + problems.length + ' browser references passed ' + executed + ' cases.')
  }
} finally {
  await browser?.close()
  await server.close()
}
