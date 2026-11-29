import { describe, expect, test } from 'vitest'
import { hashToken, newVisitorToken, verifyToken } from './ingest'

describe('visitor tokens', () => {
  test('issues 48-hex-char tokens with a matching sha256 hash', () => {
    const { token, hash } = newVisitorToken()
    expect(token).toMatch(/^[a-f0-9]{48}$/)
    expect(hash).toBe(hashToken(token))
  })

  test('verifies only the original token', () => {
    const { token, hash } = newVisitorToken()
    expect(verifyToken(token, hash)).toBe(true)
    expect(verifyToken(newVisitorToken().token, hash)).toBe(false)
  })

  test('rejects when no hash is stored', () => {
    expect(verifyToken('a'.repeat(48), null)).toBe(false)
  })
})
