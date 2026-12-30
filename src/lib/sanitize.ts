/**
 * Sanitize input for safe use in filenames.
 * Removes or replaces characters that are unsafe for file systems.
 */
export function sanitizeForFilename(input: string): string {
  return input
    // eslint-disable-next-line no-control-regex -- control characters are invalid in filenames
    .replace(/[<>:"/\\|?*\x00-\x1f]/g, '')
    .replace(/\.{2,}/g, '')
    .replace(/\s+/g, '_')
    .trim()
    .slice(0, 100)
}

/**
 * Sanitize oil/recipe names - allows letters, numbers, spaces, and common punctuation.
 */
export function sanitizeOilName(input: string): string {
  return input
    .replace(/[<>]/g, '')
    .replace(/[^\w\s\-'.]/g, '')
    .trim()
    .slice(0, 100)
}