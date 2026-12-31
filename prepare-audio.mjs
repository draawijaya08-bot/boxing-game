// Restore the exact soundtrack used by the hosted game, without re-encoding.
import { readFileSync, writeFileSync, existsSync } from 'node:fs'
import { createHash } from 'node:crypto'

const file = path => new URL(path, import.meta.url)
const output = file('dist/mix.m4a')
const expected = '78d9d1c390d8471a6335d6496ba6c255ab1866f3a781faba3df6842da86e5b0c'
const digest = data => createHash('sha256').update(data).digest('hex')
if (!existsSync(output) || digest(readFileSync(output)) !== expected) {
  const parts = [0,1].map(i => readFileSync(file('assets/mix.m4a.part' + i)))
  const track = Buffer.concat(parts)
  if (digest(track) !== expected) throw new Error('Soundtrack data is incomplete or corrupted')
  writeFileSync(output, track)
  console.log('Restored dist/mix.m4a')
}
