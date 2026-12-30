import { describe, it, expect } from 'vitest'
import { sanitizeForFilename, sanitizeOilName } from './sanitize'

describe('sanitizeForFilename', () => {
  it('removes angle brackets from filenames', () => {
    // < and > are removed, leaving 'script' text
    expect(sanitizeForFilename('test<script>.json')).toBe('testscript.json')
  })

  it('removes path traversal characters', () => {
    // . and / are removed
    expect(sanitizeForFilename('../../../etc/passwd')).toBe('etcpasswd')
  })

  it('removes quotes', () => {
    expect(sanitizeForFilename('file"name.json')).toBe('filename.json')
  })

  it('replaces spaces with underscores', () => {
    expect(sanitizeForFilename('my recipe file.json')).toBe('my_recipe_file.json')
  })

  it('preserves safe characters', () => {
    expect(sanitizeForFilename('My-Recipe_v1.json')).toBe('My-Recipe_v1.json')
  })

  it('limits length to 100 chars', () => {
    const longName = 'a'.repeat(150)
    expect(sanitizeForFilename(longName).length).toBe(100)
  })
})

describe('sanitizeOilName', () => {
  it('allows letters and spaces', () => {
    expect(sanitizeOilName('Lavender Essential Oil')).toBe('Lavender Essential Oil')
  })

  it('allows hyphens and apostrophes', () => {
    expect(sanitizeOilName("Lavender's Best - Formula")).toBe("Lavender's Best - Formula")
  })

  it('removes dangerous characters', () => {
    // < and > are removed, script stays as text
    const result = sanitizeOilName('Lavender<script>alert(1)</script>')
    expect(result).not.toContain('<')
    expect(result).not.toContain('>')
  })

  it('removes angle brackets', () => {
    // < and > are removed, 3 stays
    expect(sanitizeOilName('Oil <3')).toBe('Oil 3')
  })

  it('limits length to 100 chars', () => {
    const longName = 'a'.repeat(150)
    expect(sanitizeOilName(longName).length).toBe(100)
  })

  it('trims whitespace', () => {
    expect(sanitizeOilName('  Lavender  ')).toBe('Lavender')
  })
})