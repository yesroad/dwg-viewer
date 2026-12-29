import { readFile } from 'node:fs/promises'

export async function readAppId(): Promise<string> {
  return JSON.parse(await readFile('android/twa-manifest.json', 'utf8')).packageId
}
