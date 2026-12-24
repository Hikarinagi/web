import * as v from 'valibot'

export const saveSchema = v.object({
  note: v.pipe(
    v.nullish(v.string(issueMessage('validation.wiki.noteType')), ''),
    v.trim(),
    v.maxLength(500, issueMessage('validation.wiki.noteMax')),
  ),
  url: v.pipe(
    v.nullish(v.string(issueMessage('validation.wiki.urlType')), ''),
    v.trim(),
    v.maxLength(2000, issueMessage('validation.wiki.urlMax')),
    v.check(
      value => !value || /^https?:\/\//i.test(value),
      issueMessage('validation.wiki.urlProtocol'),
    ),
  ),
})

export type SaveValues = v.InferOutput<typeof saveSchema>
