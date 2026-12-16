import { copyFile, mkdir } from 'node:fs/promises'
import { existsSync } from 'node:fs'
await mkdir('public/pyodide',{recursive:true})
for (const file of ['pyodide.asm.js','pyodide.asm.wasm','pyodide.js','pyodide-lock.json','python_stdlib.zip']) {
  await copyFile('node_modules/pyodide/' + file, 'public/pyodide/' + file)
}
if (existsSync('scripts/ocr.mjs')) await import('./ocr.mjs')
