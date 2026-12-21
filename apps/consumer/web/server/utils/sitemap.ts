export const TEMPLATE_DATES: Record<string, string> = {
  galgames: '2026-12-21T00:00:00.000Z',
  'galgame-downloads': '2026-12-21T00:00:00.000Z',
  'light-novels': '2026-12-21T00:00:00.000Z',
  'light-novel-volumes': '2026-12-21T00:00:00.000Z',
}

export function lastmodOf(type: string, lastmod: string | null | undefined): string | undefined {
  const template = TEMPLATE_DATES[type]
  if (!template) return lastmod || undefined
  if (!lastmod) return template
  const time = Date.parse(lastmod)
  if (Number.isNaN(time) || time < Date.parse(template)) return template
  return lastmod
}
