import { describe, expect, it } from 'vitest'
import { formatUpcoming } from '~/utils/time-format'

describe('formatUpcoming', () => {
  const now = new Date(2026, 11, 22, 17, 20).getTime()

  it('names only the time for a moment later today', () => {
    expect(formatUpcoming(new Date(2026, 11, 22, 21, 6), now)).toBe('21:06')
  })

  it('adds the date for a moment on another day', () => {
    expect(formatUpcoming(new Date(2026, 11, 23, 9, 0).getTime(), now)).toBe('12 月 23 日 09:00')
  })

  it('stays empty without a valid moment', () => {
    expect(formatUpcoming(null, now)).toBe('')
  })
})
