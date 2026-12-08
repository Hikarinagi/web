export interface Outlet {
  write(data: ArrayBuffer): Promise<void>
  close(): Promise<void>
  abort(): Promise<void>
}

const SW_URL = '/sw-download.js'
const SW_SCOPE = '/dl/'
const KEEPALIVE_MS = 10_000
const ACK_TIMEOUT_MS = 30_000

export function streamSupported() {
  return (
    typeof navigator !== 'undefined' &&
    'serviceWorker' in navigator &&
    typeof ReadableStream !== 'undefined' &&
    window.isSecureContext
  )
}

export function directorySupported() {
  return typeof window !== 'undefined' && 'showDirectoryPicker' in window
}

async function activeWorker() {
  const registration = await navigator.serviceWorker.register(SW_URL, { scope: SW_SCOPE })
  await registration.update().catch(() => undefined)
  const pending = registration.installing ?? registration.waiting
  if (pending) {
    await new Promise<void>(resolve => {
      const check = () => {
        if (pending.state === 'activated' || pending.state === 'redundant') resolve()
      }
      pending.addEventListener('statechange', check)
      check()
    })
  }
  if (!registration.active) throw new Error('download service worker is unavailable')
  return registration.active
}

export async function openStreamOutlet(name: string, size: number): Promise<Outlet> {
  const worker = await activeWorker()
  const channel = new MessageChannel()
  const port = channel.port1
  const id = crypto.randomUUID()
  const replies: {
    resolve(): void
    reject(error: Error): void
    timer: ReturnType<typeof setTimeout>
  }[] = []
  let broken: Error | null = null
  let last: Promise<void> = Promise.resolve()
  let ready: () => void = () => {}
  const opened = new Promise<void>(resolve => {
    ready = resolve
  })
  const fail = (error: Error) => {
    broken ??= error
    for (const reply of replies.splice(0)) {
      clearTimeout(reply.timer)
      reply.reject(broken)
    }
  }
  port.onmessage = event => {
    const message = event.data as { type?: string }
    if (message?.type === 'ready') ready()
    else if (message?.type === 'cancelled') fail(new Error('the browser cancelled the download'))
    else if (message?.type === 'ack') {
      const reply = replies.shift()
      if (!reply) return
      clearTimeout(reply.timer)
      reply.resolve()
    }
  }
  worker.postMessage({ type: 'open', id, name, size }, [channel.port2])
  await opened
  const frame = document.createElement('iframe')
  frame.hidden = true
  frame.src = `${SW_SCOPE}${id}/${encodeURIComponent(name)}`
  document.body.appendChild(frame)
  const keepalive = setInterval(() => worker.postMessage({ type: 'ping' }), KEEPALIVE_MS)
  const cleanup = () => {
    clearInterval(keepalive)
    for (const reply of replies.splice(0)) clearTimeout(reply.timer)
    setTimeout(() => frame.remove(), 60_000)
    port.close()
  }
  return {
    write(data) {
      if (broken) return Promise.reject(broken)
      last = new Promise<void>((resolve, reject) => {
        const timer = setTimeout(
          () => fail(new Error('the download service worker stopped responding')),
          ACK_TIMEOUT_MS,
        )
        replies.push({ resolve, reject, timer })
        port.postMessage({ type: 'chunk', data }, [data])
      })
      return last
    },
    async close() {
      try {
        await last
        port.postMessage({ type: 'close' })
      } finally {
        cleanup()
      }
    },
    async abort() {
      port.postMessage({ type: 'abort' })
      cleanup()
    },
  }
}

export function memoryOutlet(name: string, mime: string): Outlet {
  const parts: ArrayBuffer[] = []
  return {
    async write(data) {
      parts.push(data)
    },
    async close() {
      const url = URL.createObjectURL(new Blob(parts, { type: mime }))
      const anchor = document.createElement('a')
      anchor.href = url
      anchor.download = name
      anchor.rel = 'noopener'
      document.body.appendChild(anchor)
      anchor.click()
      anchor.remove()
      parts.length = 0
      setTimeout(() => URL.revokeObjectURL(url), 60_000)
    },
    async abort() {
      parts.length = 0
    },
  }
}
