/**
 * Escapes characters that have special meaning in regular expressions.
 * Prevents ReDoS and unexpected search behavior.
 */
export function escapeRegExp(string: string): string {
  return string.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); // $& means the whole matched string
}
