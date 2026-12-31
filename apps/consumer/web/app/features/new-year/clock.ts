let offset: number | null = null

function previewOffset(): number {
  if (!import.meta.dev || !import.meta.client) return 0
  const at = Date.parse(new URLSearchParams(window.location.search).get('now') ?? '')
  return Number.isNaN(at) ? 0 : at - Date.now()
}

export function siteNow(): Date {
  offset ??= previewOffset()
  return new Date(Date.now() + offset)
}
