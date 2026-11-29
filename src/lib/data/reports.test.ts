import { describe, expect, test } from 'vitest'
import { parseRange, percentChange } from './reports'

describe('parseRange', () => {
  test('accepts supported ranges', () => {
    expect(parseRange('7')).toBe(7)
    expect(parseRange(90)).toBe(90)
  })
  test('falls back to 30 days for anything else', () => {
    expect(parseRange('365')).toBe(30)
    expect(parseRange(undefined)).toBe(30)
    expect(parseRange('abc')).toBe(30)
  })
})

describe('percentChange', () => {
  test('computes signed change', () => {
    expect(percentChange(150, 100)).toBe(50)
    expect(percentChange(50, 100)).toBe(-50)
  })
  test('returns null when there is no baseline', () => {
    expect(percentChange(10, 0)).toBeNull()
    expect(percentChange(null, 5)).toBeNull()
  })
})
