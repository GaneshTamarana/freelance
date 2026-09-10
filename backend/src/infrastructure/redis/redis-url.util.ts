/**
 * Determines whether a given REDIS_URL string is a valid, usable Redis URL.
 * Returns false for missing values, PLACEHOLDER literals, or unparseable strings.
 */
export function isValidRedisUrl(url: string | undefined): boolean {
  if (!url || url === 'PLACEHOLDER' || url.trim() === '') return false;
  try {
    new URL(url);
    return true;
  } catch {
    return false;
  }
}
