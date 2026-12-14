export async function envFingerprint(): Promise<string> {
  const randomized = !('chrome' in window) || 'brave' in navigator
  const parts = [
    navigator.userAgent,
    navigator.platform,
    navigator.languages,
    Intl.DateTimeFormat().resolvedOptions().timeZone,
    [screen.width, screen.height].sort((a, b) => b - a),
    screen.colorDepth,
    devicePixelRatio,
    randomized ? null : navigator.hardwareConcurrency,
    'deviceMemory' in navigator ? navigator.deviceMemory : null,
    navigator.maxTouchPoints,
    randomized ? null : canvas(),
    webgl(),
  ]
  const hash = await crypto.subtle.digest(
    'SHA-256',
    new TextEncoder().encode(JSON.stringify(parts)),
  )
  return btoa(String.fromCharCode(...new Uint8Array(hash, 0, 16)))
    .replaceAll('+', '-')
    .replaceAll('/', '_')
    .replace(/=+$/, '')
}

function canvas() {
  const element = document.createElement('canvas')
  element.width = 240
  element.height = 60
  const context = element.getContext('2d')
  if (!context) return null
  context.textBaseline = 'alphabetic'
  context.fillStyle = '#f60'
  context.fillRect(125, 1, 62, 20)
  context.fillStyle = '#069'
  context.font = '11pt Arial'
  context.fillText('Cwm fjordbank glyphs vext quiz \u{1F338}', 2, 15)
  context.fillStyle = 'rgba(102, 204, 0, 0.7)'
  context.font = '18pt serif'
  context.fillText('Cwm fjordbank glyphs vext quiz \u{1F338}', 4, 45)
  context.globalCompositeOperation = 'multiply'
  for (const [color, x] of [
    ['#f2f', 50],
    ['#2ff', 100],
    ['#ff2', 75],
  ] as const) {
    context.fillStyle = color
    context.beginPath()
    context.arc(x, 50, 50, 0, Math.PI * 2, true)
    context.closePath()
    context.fill()
  }
  return element.toDataURL()
}

function webgl() {
  const context = document.createElement('canvas').getContext('webgl')
  if (!context) return null
  const masked: unknown = context.getParameter(context.RENDERER)
  const info = masked === 'WebKit WebGL' ? context.getExtension('WEBGL_debug_renderer_info') : null
  const result: unknown[] = info
    ? [
        context.getParameter(info.UNMASKED_VENDOR_WEBGL),
        context.getParameter(info.UNMASKED_RENDERER_WEBGL),
      ]
    : [context.getParameter(context.VENDOR), masked]
  context.getExtension('WEBGL_lose_context')?.loseContext()
  return result
}
