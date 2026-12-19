import { copyFile, mkdir } from 'node:fs/promises'
import { basename } from 'node:path'

const PACKAGES = new URL('../node_modules/@mlightcad/', import.meta.url)
const OUTPUT = new URL('../public/workers/', import.meta.url)
const FILES = [
  'libredwg-converter/dist/libredwg-parser-worker.js',
  'libredwg-converter/dist/libredwg-web.wasm',
  'cad-simple-viewer/dist/mtext-renderer-worker.js',
]

await mkdir(OUTPUT, { recursive: true })
await Promise.all(FILES.map((file) => copyFile(new URL(file, PACKAGES), new URL(basename(file), OUTPUT))))
