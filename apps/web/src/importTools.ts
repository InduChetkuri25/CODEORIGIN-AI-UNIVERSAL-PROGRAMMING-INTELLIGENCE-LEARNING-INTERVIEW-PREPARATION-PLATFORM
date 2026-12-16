import type { Worker as OCRWorker } from 'tesseract.js'
import type { Language } from '../../../packages/runner'

const maxFileSize = 12 * 1024 * 1024
const maxTextSize = 100000

type ReadImage = (canvas: HTMLCanvasElement) => Promise<string>
type Message = (message: string) => void

async function readPDF(file: File, recognize: ReadImage, status: Message) {
  const pdf = await import('pdfjs-dist')
  pdf.GlobalWorkerOptions.workerSrc = (await import('pdfjs-dist/build/pdf.worker.min.mjs?url')).default
  const task = pdf.getDocument({ data: new Uint8Array(await file.arrayBuffer()) })
  try {
    const doc = await task.promise
    if (doc.numPages > 12) throw new Error('Choose a PDF with up to 12 pages.')
    const pages: string[] = []
    for (let i = 1; i <= doc.numPages; i++) {
      status('Reading PDF page ' + i + ' of ' + doc.numPages)
      const page = await doc.getPage(i)
      const { items } = await page.getTextContent()
      const text = items.map(item => 'str' in item ? item.str + (item.hasEOL ? '\n' : ' ') : '').join('').trim()
      if (text) pages.push(text)
      else {
        const view = page.getViewport({ scale: 1 })
        const scale = Math.min(2, 2000 / Math.max(view.width, view.height))
        const viewport = page.getViewport({ scale })
        const canvas = document.createElement('canvas')
        canvas.width = viewport.width
        canvas.height = viewport.height
        await page.render({ canvas, viewport }).promise
        pages.push(await recognize(canvas))
      }
      page.cleanup()
    }
    return pages.join('\n\n')
  } finally {
    await task.destroy()
  }
}

async function readImage(file: File, recognize: ReadImage) {
  const image = await createImageBitmap(file)
  try {
    const canvas = document.createElement('canvas')
    const scale = Math.min(1.5, 2000 / Math.max(image.width, image.height))
    canvas.width = image.width * scale
    canvas.height = image.height * scale
    const context = canvas.getContext('2d')!
    context.fillStyle = 'white'
    context.fillRect(0, 0, canvas.width, canvas.height)
    context.drawImage(image, 0, 0, canvas.width, canvas.height)
    return await recognize(canvas)
  } finally {
    image.close()
  }
}

export async function readMaterials(files: File[], status: Message) {
  if (files.length > 10) throw new Error('Choose up to 10 files at a time.')
  let worker: OCRWorker | undefined
  const warnings: string[] = []
  const texts: string[] = []
  let remaining = maxTextSize
  async function recognize(canvas: HTMLCanvasElement) {
    status('Reading printed English on this device…')
    if (!worker) {
      const { createWorker, OEM } = await import('tesseract.js')
      worker = await createWorker('eng', OEM.LSTM_ONLY, {
        workerPath: import.meta.env.BASE_URL+'ocr/worker.min.js', corePath: import.meta.env.BASE_URL+'ocr/tesseract-core-lstm.wasm.js',
        langPath: import.meta.env.BASE_URL+'ocr', cacheMethod: 'none', workerBlobURL: false,
      })
    }
    const { data } = await worker.recognize(canvas)
    if (data.confidence < 75) warnings.push('Low OCR confidence. Check spelling, digits and symbols against the image.')
    return data.text.trim() || '[unreadable]'
  }
  try {
    for (const file of files) {
      status('Reading ' + file.name)
      try {
        if (file.size > maxFileSize) throw new Error('Choose a file up to 12 MiB.')
        let content: string
        if (file.type === 'application/pdf' || /\.pdf$/i.test(file.name)) {
          content = await readPDF(file, recognize, status)
        } else if (file.type.startsWith('image/')) {
          content = await readImage(file, recognize)
        } else if (file.type.startsWith('text/') || /\.(txt|md|py|js|jsx|tsx?|c|cpp|java|go|rs|rb|sql|log|json)$/i.test(file.name)) {
          content = await file.text()
        } else {
          throw new Error('Use a source file, text, image or PDF.')
        }
        if (content.length > remaining) throw new Error('The combined import is limited to 100,000 characters.')
        if (!content.trim()) throw new Error('The file appears empty.')
        remaining -= content.length
        texts.push(content)
      } catch (error) {
        warnings.push(file.name + ' • ' + String(error))
      }
    }
    return { text: texts.join('\n\n'), warnings: [...new Set(warnings)] }
  } finally {
    await worker?.terminate()
  }
}

export type Sample = { input: string; output: string }

const section = /^(?:#+\s*)?(?:\*\*)?(title|requirements?|description|problem statement|task|input(?: format)?|output(?: format)?|constraints?|time limit|memory limit|language|returns?(?: type)?|parameters?|signature|starter code|boilerplate|(?:sample|example)\s*(?:\d+\s*)?(?:input|output)?(?:\s*\d+)?|explanation|notes?)(?:\*\*)?\s*(?:[:：]\s*(.*)|$)/i

export function parseProblem(text: string) {
  const fields: Record<string, string> = {}
  const samples: Sample[] = []
  let active = 'intro'
  let sample = false
  for (const line of text.split(/\r?\n/)) {
    const match = line.trim().match(section)
    if (match) {
      active = match[1].toLowerCase().replace(/\s+/g, ' ').trim()
      if (/^(sample|example)/.test(active)) {
        sample = true
        active = active.includes('input') ? 'input' : active.includes('output') ? 'output' : 'example'
      } else if (!/^(input|output)$/.test(active)) sample = false
      if (sample && (active === 'input' || active === 'output')) {
        if (active === 'input' || !samples.length) samples.push({ input: '', output: '' })
        active = 'sample ' + active
      }
      fields[active] = match[2] || ''
    } else {
      fields[active] = fields[active] ? fields[active] + '\n' + line : line
    }
    if (active.startsWith('sample ')) {
      samples[samples.length - 1][active === 'sample input' ? 'input' : 'output'] = fields[active]
    }
  }
  for (const pair of samples) {
    pair.input = pair.input.trimEnd()
    pair.output = pair.output.trimEnd()
  }
  for (const key in fields) fields[key] = fields[key].trimEnd()
  const codeBlock = text.match(/\x60{3}(?:\w+)?\s*\n([\s\S]*?)\x60{3}/)?.[1]
  const signature = fields.signature || text.match(/^[ \t]*(?:(?:async\s+)?(?:def|function)\s+\w+\s*\([^)\n]*\)(?:\s*->\s*[^:\n]+)?[:{ ]*)/m)?.[0].trim()
  const language = fields.language?.trim() || (/^[ \t]*(def |from \w+ import |print\(|import sys)/m.test(text) ? 'Python'
    : /^[ \t]*(function |console\.|(?:let|const|var) )/m.test(text) ? 'JavaScript' : '')
  const plainCode = !fields.title && !fields.description && !fields.input && !fields.constraints &&
    /^\s*(?:#|\/\/|def |function |print\(|from |import |console\.|(?:const|let|var|class) |\w+\s*=)/.test(text)
  const [first, ...rest] = (fields.intro || '').trim().split('\n')
  const title = fields.title || (!plainCode && first.length < 100 ? first : '')
  const constraints = fields.constraints || fields.constraint
  const bound = constraints?.match(/\bn\s*(?:<=|≤|<|=)\s*(\d[\d,]*)(?:\s*\^\s*(\d+))?/i)
  const candidate = bound ? Number(bound[1].replaceAll(',', '')) ** Number(bound[2] ?? 1) : undefined
  const size = Number.isSafeInteger(candidate) ? candidate : undefined
  const code = codeBlock || fields['starter code'] || fields.boilerplate || (plainCode ? text : '')
  const details = {
    Title: title,
    Requirements: fields.requirements || fields.requirement || fields.description || fields.task || fields['problem statement'] ||
      (!plainCode && (title === first ? rest.join('\n') : fields.intro)),
    Input: fields['input format'] || fields.input, Output: fields['output format'] || fields.output,
    Constraints: constraints, Signature: signature,
    Parameters: fields.parameters || fields.parameter || signature?.match(/\((.*?)\)/)?.[1],
    Returns: fields['return type'] || fields.returns || fields.return || signature?.match(/->\s*([^:]+)/)?.[1],
    'Time limit': fields['time limit'], 'Memory limit': fields['memory limit'],
    Language: language, 'Starter code': code, Examples: samples.length ? samples.length + ' sample pair(s)' : fields.example,
  }
  return { details, code, samples, language, size, unreadable: /\[unreadable\]|�|\?{3}/i.test(text) }
}

export function chooseStrategy(text: string) {
  if (/shortest path|fewest (hops|edges|moves)|minimum steps?/i.test(text)) {
    return ['Graph search', 'If each edge costs one, process a queue in distance order. For nonnegative varying weights, consider a priority queue instead.', 'Mark each discovered node. Explain why its first BFS distance is minimal for unit-cost edges.']
  }
  if (/sorted|monotonic|lower bound/i.test(text)) {
    return ['Binary search', 'Check that the decision changes from false to true only once. Then halve the interval after each comparison.', 'Maintain a range containing the first valid candidate. Check both extremes and the no-match case.']
  }
  if (/duplicate|frequenc|distinct|most common|anagram|pair sum/i.test(text)) {
    return ['Counting with a map', 'Compare repeated scans to a single pass recording counts. A map typically needs space proportional to distinct keys.', 'After each step, confirm each count equals the occurrences in the prefix already processed.']
  }
  if (/contiguous|substring|subarray|window/i.test(text)) {
    return ['Intervals', 'For fixed widths, update a sliding window by removing and adding the endpoints. For arbitrary signed sums, explore prefix sums.', 'Check whether a window can safely shrink without losing a future answer. Test negative values if allowed.']
  }
  return ['Start with a direct solution', 'Write the smallest example you can solve by hand. Identify what changes from one step to the next, then look for repeated work.', 'State what is true after each step. Show why the first step works and why each transition preserves it.']
}

export function starter(language: Language, signature: string | undefined, full: boolean) {
  if (language === 'python') {
    if (signature?.startsWith('def ')) return signature + '\n    pass\n'
    const code = 'def solve(data):\n    # Implement the transformation here.\n    pass\n'
    return full ? code + '\nimport sys\nprint(solve(sys.stdin.read()))\n' : code
  }
  if (signature?.startsWith('function ')) return signature.replace(/\s*\{?\s*$/, '') + ' {\n}\n'
  const code = 'function solve(data) {\n  // Implement the transformation here.\n}\n'
  return full ? code + '\nprint(solve(stdin));\n' : code
}
