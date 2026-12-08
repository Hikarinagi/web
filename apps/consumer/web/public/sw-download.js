const OWNER_CHECK_MS = 5000
const streams = new Map()

self.addEventListener('install', () => self.skipWaiting())
self.addEventListener('activate', event => event.waitUntil(self.clients.claim()))

self.addEventListener('message', event => {
  const data = event.data
  if (!data || data.type !== 'open' || !event.ports[0]) return
  const port = event.ports[0]
  const owner = event.source?.id ?? null
  let controller = null
  let watch = null
  const finish = () => {
    clearInterval(watch)
    streams.delete(data.id)
    port.close()
  }
  const stream = new ReadableStream({
    start(c) {
      controller = c
    },
    cancel() {
      port.postMessage({ type: 'cancelled' })
      finish()
    },
  })
  streams.set(data.id, { name: data.name, size: data.size, stream })
  if (owner) {
    watch = setInterval(async () => {
      if (await self.clients.get(owner)) return
      try {
        controller.error(new Error('the page that started the download is gone'))
      } catch {}
      finish()
    }, OWNER_CHECK_MS)
  }
  port.onmessage = message => {
    const payload = message.data
    if (!payload || !controller) return
    if (payload.type === 'chunk') {
      try {
        controller.enqueue(new Uint8Array(payload.data))
      } catch {}
      port.postMessage({ type: 'ack' })
    } else if (payload.type === 'close') {
      try {
        controller.close()
      } catch {}
      finish()
    } else if (payload.type === 'abort') {
      try {
        controller.error(new Error('aborted'))
      } catch {}
      finish()
    }
  }
  port.postMessage({ type: 'ready' })
})

self.addEventListener('fetch', event => {
  const url = new URL(event.request.url)
  const match = /^\/dl\/([^/]+)\//.exec(url.pathname)
  if (!match) return
  const entry = streams.get(match[1])
  if (!entry) {
    event.respondWith(new Response('', { status: 404 }))
    return
  }
  streams.delete(match[1])
  event.respondWith(
    new Response(entry.stream, {
      headers: {
        'Content-Type': 'application/octet-stream; charset=utf-8',
        'Content-Disposition': `attachment; filename*=UTF-8''${encodeURIComponent(entry.name)}`,
        'Content-Length': String(entry.size),
        'Content-Security-Policy': "default-src 'none'",
        'X-Content-Type-Options': 'nosniff',
        'Cache-Control': 'no-store',
      },
    }),
  )
})
