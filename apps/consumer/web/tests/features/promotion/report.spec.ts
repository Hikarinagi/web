import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { promoLink } from '../../../app/features/promotion/link'
import { fillAt, type PromoFill } from '../../../app/features/promotion/placement'
import { closePromo, isPromoClosed, reportPromo } from '../../../app/features/promotion/report'

const request = vi.fn(() => Promise.resolve())

function sent() {
  return request.mock.calls.map(
    call =>
      (call as unknown as [string, { body: { events: unknown[]; visitor?: string } }])[1].body,
  )
}

beforeEach(() => {
  vi.useFakeTimers()
  vi.stubGlobal('hikariRequest', request)
  request.mockClear()
})

afterEach(() => {
  vi.runOnlyPendingTimers()
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

describe('reportPromo', () => {
  it('sends what was seen within a second as one request, each event once', () => {
    reportPromo('a'.repeat(22), 'IMPRESSION')
    reportPromo('a'.repeat(22), 'IMPRESSION')
    reportPromo('a'.repeat(22), 'VIEWABLE')
    expect(request).not.toHaveBeenCalled()

    vi.advanceTimersByTime(1000)

    expect(request).toHaveBeenCalledTimes(1)
    expect(request).toHaveBeenCalledWith(
      '/api/v3/promotions/events',
      expect.objectContaining({ method: 'post', toast: false, keepalive: true }),
    )
    expect(sent()[0]?.events).toEqual([
      { token: 'a'.repeat(22), type: 'IMPRESSION' },
      { token: 'a'.repeat(22), type: 'VIEWABLE' },
    ])
    expect(sent()[0]?.visitor).toMatch(/^[0-9a-f-]{36}$/)
  })

  it('sends a click at once, together with what was waiting', () => {
    reportPromo('b'.repeat(22), 'IMPRESSION')
    reportPromo('b'.repeat(22), 'CLICK', true)

    expect(sent()).toHaveLength(1)
    expect(sent()[0]?.events).toEqual([
      { token: 'b'.repeat(22), type: 'IMPRESSION' },
      { token: 'b'.repeat(22), type: 'CLICK' },
    ])
    vi.advanceTimersByTime(1000)
    expect(request).toHaveBeenCalledTimes(1)
  })

  it('splits more than twenty events over several requests', () => {
    for (let index = 0; index < 25; index += 1)
      reportPromo(`c${String(index).padStart(21, '0')}`, 'IMPRESSION')
    vi.advanceTimersByTime(1000)

    expect(sent().map(body => body.events.length)).toEqual([20, 5])
  })

  it('sends what is waiting when the page is hidden', () => {
    reportPromo('d'.repeat(22), 'IMPRESSION')
    vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('hidden')
    document.dispatchEvent(new Event('visibilitychange'))

    expect(sent()[0]?.events).toEqual([{ token: 'd'.repeat(22), type: 'IMPRESSION' }])
  })
})

describe('closePromo', () => {
  it('hides the creative for the rest of the visit and reports the dismissal at once', () => {
    expect(isPromoClosed(7)).toBe(false)

    closePromo('e'.repeat(22), 7)

    expect(isPromoClosed(7)).toBe(true)
    expect(isPromoClosed(8)).toBe(false)
    expect(sent()[0]?.events).toEqual([{ token: 'e'.repeat(22), type: 'DISMISS' }])
  })
})

describe('promoLink', () => {
  it('sends an outside link through the click redirect, which counts the click itself', () => {
    const link = promoLink('f'.repeat(22), {
      id: 12,
      link: 'https://example.com/?aff=1',
      direct_link: false,
      open_in_new: true,
    })

    expect(link).toMatchObject({
      to: `/promotions/click?token=${'f'.repeat(22)}&creative=12`,
      external: true,
      target: '_blank',
      rel: 'sponsored noopener',
    })
  })

  it('sends the waiting impression before following the click redirect, so the redirect finds it', () => {
    reportPromo('g'.repeat(22), 'IMPRESSION')
    const link = promoLink('g'.repeat(22), {
      id: 13,
      link: 'https://example.com/',
      direct_link: false,
      open_in_new: false,
    })
    expect(request).not.toHaveBeenCalled()

    link.onClick?.()

    expect(sent()[0]?.events).toEqual([{ token: 'g'.repeat(22), type: 'IMPRESSION' }])
  })

  it('keeps an outside link as it is when the creative asks for the original address', () => {
    const link = promoLink('i'.repeat(22), {
      id: 12,
      link: 'https://example.com/?aff=1',
      direct_link: true,
      open_in_new: true,
    })

    expect(link).toMatchObject({
      to: 'https://example.com/?aff=1',
      target: '_blank',
      rel: 'sponsored noopener',
    })
    expect(link).not.toHaveProperty('external')
  })

  it('leaves a link within the site as it is and still marks it as paid for', () => {
    const link = promoLink('g'.repeat(22), {
      id: 12,
      link: '/events/summer',
      direct_link: false,
      open_in_new: false,
    })

    expect(link).toMatchObject({ to: '/events/summer', target: undefined, rel: 'sponsored' })
    expect(link).not.toHaveProperty('external')
  })

  it('reports a click on the left and the middle button, and not on the right one', () => {
    const link = promoLink('h'.repeat(22), {
      id: 12,
      link: 'https://example.com',
      direct_link: true,
      open_in_new: true,
    })
    reportPromo('h'.repeat(22), 'IMPRESSION', true)
    request.mockClear()

    link.onAuxclick?.(new MouseEvent('auxclick', { button: 2 }))
    expect(request).not.toHaveBeenCalled()

    link.onAuxclick?.(new MouseEvent('auxclick', { button: 1 }))
    link.onClick?.()
    expect(sent().flatMap(body => body.events)).toEqual([{ token: 'h'.repeat(22), type: 'CLICK' }])
  })
})

describe('fillAt', () => {
  const fills = [{ token: 'x' }, { token: 'y' }] as PromoFill[]

  it('places a fill after every given number of batches and starts over when they run out', () => {
    expect([0, 1, 2, 3, 4, 5, 6].map(index => fillAt(index, fills, 2)?.token ?? null)).toEqual([
      null,
      null,
      'x',
      null,
      'y',
      null,
      'x',
    ])
  })

  it('places nothing when the slot is empty', () => {
    expect(fillAt(2, [], 2)).toBeNull()
  })
})
