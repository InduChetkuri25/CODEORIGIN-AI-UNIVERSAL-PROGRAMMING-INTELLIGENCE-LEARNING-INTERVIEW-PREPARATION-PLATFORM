import { copyFile, mkdir } from 'node:fs/promises'

await mkdir('public/ocr', { recursive: true })
for (const name of [
  'tesseract.js/dist/worker.min.js',
  'tesseract.js/dist/worker.min.js.LICENSE.txt',
  'tesseract.js-core/tesseract-core-lstm.wasm.js',
  '@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz',
]) {
  await copyFile('node_modules/' + name, 'public/ocr/' + name.split('/').at(-1))
}
