import { describe, expect, it } from 'vitest'

import { formatActivityDateGroup, formatDisplayDate, getLocalDateKey } from './date'

describe('date formatting helpers', () => {
  it('formats dates consistently as "7 Nov 2026"', () => {
    expect(formatDisplayDate(new Date(2026, 10, 7, 15, 30, 0))).toBe('7 Nov 2026')
    expect(formatDisplayDate(new Date(2026, 0, 1, 0, 0, 0))).toBe('1 Jan 2026')
    expect(formatDisplayDate('invalid-date')).toBe('')
  })

  it('builds YYYY-MM-DD local calendar keys', () => {
    expect(getLocalDateKey(new Date(2026, 10, 7, 23, 59, 0))).toBe('2026-11-07')
    expect(getLocalDateKey('not-a-date')).toBe('unknown')
  })

  it('formats activity date group labels as Today, Yesterday, or "7 Nov 2026"', () => {
    const now = new Date(2026, 10, 9, 14, 0, 0)

    expect(formatActivityDateGroup(new Date(2026, 10, 9, 9, 15, 0), now)).toBe('Today')
    expect(formatActivityDateGroup(new Date(2026, 10, 8, 18, 45, 0), now)).toBe('Yesterday')
    expect(formatActivityDateGroup(new Date(2026, 10, 7, 12, 0, 0), now)).toBe('7 Nov 2026')
  })
})
