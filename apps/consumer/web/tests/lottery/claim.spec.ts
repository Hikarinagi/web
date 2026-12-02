import { describe, expect, it } from 'vitest'
import { claimAction } from '~/features/lottery/claim'

const now = Date.parse('2026-11-25T00:00:00.000Z')
const open = '2026-11-30T00:00:00.000Z'
const closed = '2026-11-20T00:00:00.000Z'

describe('claimAction', () => {
  it('reveals a pending code before the deadline and shows a claimed code at any time', () => {
    expect(claimAction('CODE', 'PENDING', open, now)).toBe('code')
    expect(claimAction('CODE', 'PENDING', closed, now)).toBeNull()
    expect(claimAction('CODE', 'DONE', closed, now)).toBe('code')
  })

  it('lets an account be filled and then changed only until the deadline', () => {
    expect(claimAction('ACCOUNT', 'PENDING', open, now)).toBe('fill')
    expect(claimAction('ACCOUNT', 'SUBMITTED', open, now)).toBe('edit')
    expect(claimAction('ACCOUNT', 'PENDING', closed, now)).toBeNull()
    expect(claimAction('ACCOUNT', 'SUBMITTED', closed, now)).toBeNull()
  })

  it('offers nothing for delivered, forfeited or automatic prizes', () => {
    expect(claimAction('ACCOUNT', 'DONE', open, now)).toBeNull()
    expect(claimAction('CODE', 'FORFEITED', open, now)).toBeNull()
    expect(claimAction('POINTS', 'DONE', null, now)).toBeNull()
    expect(claimAction('ACCOUNT', 'PENDING', null, now)).toBeNull()
  })
})
