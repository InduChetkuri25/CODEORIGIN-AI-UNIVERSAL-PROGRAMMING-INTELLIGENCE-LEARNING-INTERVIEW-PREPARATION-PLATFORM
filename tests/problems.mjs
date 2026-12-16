// Run with Node 24 and Python 3. Only execute bundled, reviewed solution sources.
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { problems, generatedTests } from '../packages/content/problems.ts'

assert.equal(new Set(problems.map(p => p.id)).size, problems.length)
const expectedCount = 100
const pythonRunner = `
import io, sys, json, contextlib
tests = json.load(sys.stdin)
program = compile(tests["solution"], "<reference>", "exec")
answers = []
for case in tests["inputs"]:
    sys.stdin = io.StringIO(case + "\\n")
    with contextlib.redirect_stdout(io.StringIO()) as out:
        exec(program, {})
    answers.append(out.getvalue().rstrip())
print(json.dumps(answers))
`
let runs = 0
let shipped = 0
const failed = []
for (const problem of problems) {
  assert.ok(problem.hints.length >= 3, problem.id)
  const cases = [...problem.tests, ...generatedTests(problem.id), ...generatedTests(problem.id, 17, true)]
  const inputs = cases.map(test => test.input)
  const result = spawnSync('python3', ['-I', '-c', pythonRunner], {
    input: JSON.stringify({ solution: problem.solution.python, inputs }),
    encoding: 'utf8',
    timeout: 10000,
  })
  assert.equal(result.status, 0, problem.id + ': ' + (result.stderr || result.error))
  const answers = JSON.parse(result.stdout)
  assert.equal(answers.length, cases.length)
  const execute = new Function('input', 'print', '"use strict";\n' + problem.solution.javascript)
  for (const [index, test] of cases.entries()) {
    const lines = test.input.split('\n')
    const output = []
    execute(() => lines.shift(), (...values) => output.push(values.join(' ')))
    const actual = output.join('\n').trimEnd()
    if (actual !== test.expected || answers[index] !== test.expected) {
      failed.push({ id: problem.id, test, javascript: actual, python: answers[index] })
      break
    }
  }
  runs += cases.length
  shipped += problem.tests.length
}
assert.deepEqual(failed, [])
console.log('All ' + problems.length + ' problems passed ' + runs + ' cases per language (' + shipped + ' in-app) in Python and JavaScript.')
assert.equal(problems.length, expectedCount)
