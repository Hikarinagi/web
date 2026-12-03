import { shownEntries } from '~/features/wiki/changes'
import { translate } from '~/utils/i18n'

export function changeTitle(change: {
  entry_count: number
  entries: {
    id: number
    type: string
    label: string
    work?: { id: number; label: string } | null
  }[]
}): string {
  const shown = shownEntries(change.entries)
  const named = new Set(change.entries.map(entry => entry.id))
  const labels = shown.map(entry => {
    const name = entry.label || translate('wiki.change.untitled')
    const work = entry.work
    if (!work || named.has(work.id) || name.includes(work.label)) return name
    named.add(work.id)
    return translate('wiki.change.inWork', { work: work.label, name })
  })
  const separator = translate('wiki.change.separator')
  const total = Math.max(change.entry_count, labels.length)
  return total > 3
    ? translate('wiki.change.more', { names: labels.slice(0, 3).join(separator), count: total })
    : labels.join(separator)
}
