const REFERENCE = /[（(]\s*\[?entry\/(\d+)\]?\s*[）)]|\bsession\/(\d+)\b/g
const CJK = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}]/u
const WORD = /[\p{L}\p{N}#]/u

const head = (text: string) => [...text.slice(0, 2)][0]
const tail = (text: string) => [...text.slice(-2)].at(-1)
const isCjk = (char: string | undefined) => char !== undefined && CJK.test(char)
const isLatin = (char: string | undefined) =>
  char !== undefined && WORD.test(char) && !CJK.test(char)
const apart = (left: string | undefined, right: string | undefined) =>
  (isLatin(left) && isCjk(right)) || (isCjk(left) && isLatin(right))

export function referenceText(text: string, label?: (id: number) => string | undefined): string {
  let out = ''
  let last = 0
  for (const hit of text.matchAll(REFERENCE)) {
    const at = hit.index ?? 0
    out += text.slice(last, at)
    last = at + hit[0].length
    if (hit[2] !== undefined) {
      if (apart(tail(out), '#')) out += ' '
      out += `#${hit[2]}`
    } else {
      const name = label?.(Number(hit[1]))
      if (name && out.endsWith(name)) {
        const start = out.length - name.length
        if (apart(tail(out.slice(0, start)), head(name)))
          out = `${out.slice(0, start)} ${out.slice(start)}`
      }
    }
    if (apart(tail(out), head(text.slice(last)))) out += ' '
  }
  return out + text.slice(last)
}

export function referenceIds(text: string): number[] {
  return [
    ...new Set([...text.matchAll(REFERENCE)].flatMap(hit => (hit[1] ? [Number(hit[1])] : []))),
  ]
}
