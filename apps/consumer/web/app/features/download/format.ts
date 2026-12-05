const UNITS = ['B', 'KB', 'MB', 'GB', 'TB']

export function formatBytes(bytes: number) {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B'
  const exponent = Math.min(UNITS.length - 1, Math.floor(Math.log(bytes) / Math.log(1024)))
  const value = bytes / 1024 ** exponent
  const digits = exponent === 0 ? 0 : value >= 100 ? 0 : value >= 10 ? 1 : 2
  return `${value.toFixed(digits)} ${UNITS[exponent]}`
}

export function formatSpeed(bytesPerSecond: number) {
  return `${formatBytes(bytesPerSecond)}/s`
}

export function formatEta(remainingBytes: number, bytesPerSecond: number) {
  if (bytesPerSecond <= 0 || remainingBytes <= 0) return null
  const seconds = Math.ceil(remainingBytes / bytesPerSecond)
  if (seconds < 60) return translate('download.eta.seconds', { seconds })
  if (seconds < 3600) return translate('download.eta.minutes', { minutes: Math.ceil(seconds / 60) })
  return translate('download.eta.hours', { hours: (seconds / 3600).toFixed(1) })
}
