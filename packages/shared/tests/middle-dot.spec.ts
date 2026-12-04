import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

const LOCALES = join(__dirname, '../src/locales')

describe('language packs', () => {
  it('never join items with a middle dot', () => {
    const offenders = readdirSync(LOCALES, { recursive: true, encoding: 'utf8' })
      .filter(file => file.endsWith('.ts'))
      .flatMap(file =>
        readFileSync(join(LOCALES, file), 'utf8')
          .split('\n')
          .flatMap((line, index) => (line.includes('·') ? [`${file}:${index + 1}`] : [])),
      )
    expect(offenders).toEqual([])
  })
})
