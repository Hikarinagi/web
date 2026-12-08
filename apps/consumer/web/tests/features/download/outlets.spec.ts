import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { openStreamOutlet } from '~/features/download/engine/outlets'

class FakePort {
  onmessage: ((event: { data: unknown }) => void) | null = null
  readonly sent: { type: string }[] = []
  postMessage(message: { type: string }) {
    this.sent.push(message)
  }
  close() {}
  reply(type: string) {
    this.onmessage?.({ data: { type } })
  }
}

let page: FakePort
const worker = {
  postMessage: vi.fn((message: { type: string }) => {
    if (message.type === 'open') queueMicrotask(() => page.reply('ready'))
  }),
}

async function open() {
  const outlet = await openStreamOutlet('漫画.cbz', 3)
  const chunk = () => new Uint8Array([1]).buffer
  return { outlet, chunk, sent: () => page.sent.map(message => message.type) }
}

describe('openStreamOutlet', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.stubGlobal(
      'MessageChannel',
      class {
        port1 = (page = new FakePort())
        port2 = new FakePort()
      },
    )
    Object.defineProperty(navigator, 'serviceWorker', {
      configurable: true,
      value: {
        register: async () => ({
          update: async () => undefined,
          installing: null,
          waiting: null,
          active: worker,
        }),
      },
    })
    vi.spyOn(document.body, 'appendChild').mockImplementation(node => node)
  })

  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
    worker.postMessage.mockClear()
  })

  it('keeps the service worker itself awake, which a message on the channel does not do', async () => {
    const { sent } = await open()
    await vi.advanceTimersByTimeAsync(10_000)
    expect(worker.postMessage).toHaveBeenLastCalledWith({ type: 'ping' })
    expect(sent()).not.toContain('ping')
  })

  it('fails a write the service worker never acknowledges', async () => {
    const { outlet, chunk } = await open()
    const written = outlet.write(chunk())
    const settled = expect(written).rejects.toThrow('stopped responding')
    await vi.advanceTimersByTimeAsync(30_000)
    await settled
    await expect(outlet.write(chunk())).rejects.toThrow('stopped responding')
  })

  it('stops writing once the browser cancels the download', async () => {
    const { outlet, chunk } = await open()
    const written = outlet.write(chunk())
    page.reply('cancelled')
    await expect(written).rejects.toThrow('cancelled')
    await expect(outlet.write(chunk())).rejects.toThrow('cancelled')
  })

  it('closes the file only after every chunk has been acknowledged', async () => {
    const { outlet, chunk, sent } = await open()
    void outlet.write(chunk())
    void outlet.write(chunk())
    const closed = outlet.close()
    await vi.advanceTimersByTimeAsync(0)
    expect(sent()).toEqual(['chunk', 'chunk'])
    page.reply('ack')
    page.reply('ack')
    await closed
    expect(sent()).toEqual(['chunk', 'chunk', 'close'])
  })

  it('reports a file that lost its last chunks instead of closing it as complete', async () => {
    const { outlet, chunk, sent } = await open()
    void outlet.write(chunk()).catch(() => undefined)
    const closed = expect(outlet.close()).rejects.toThrow('stopped responding')
    await vi.advanceTimersByTimeAsync(30_000)
    await closed
    expect(sent()).toEqual(['chunk'])
  })
})
