/**
 * Centralized CORS origin list for all NestJS gateways and HTTP controllers.
 *
 * To add/remove origins for a new environment, update CORS_ORIGIN in the
 * backend .env (comma-separated list). No code changes required.
 *
 * Example:
 *   CORS_ORIGIN=https://app.freelancehub.com,https://freelancehub.com
 */
const normalizeOrigin = (origin: string) => origin.trim().replace(/\/+$/, '');

export function getAllowedOrigins(): string[] {
  const fromEnv = process.env.CORS_ORIGIN
    ? process.env.CORS_ORIGIN.split(',').map(normalizeOrigin).filter(Boolean)
    : [];

  return Array.from(
    new Set(
      [
        'http://localhost:3000',
        'http://localhost:3001',
        'http://127.0.0.1:3000',
        'http://127.0.0.1:3001',
        process.env.FRONTEND_URL,
        process.env.FREELANCE_URL,
        ...fromEnv,
      ]
        .filter(Boolean)
        .map((o) => normalizeOrigin(o as string)),
    ),
  );
}

/**
 * Checks exact matches and wildcard patterns (e.g. https://*.vercel.app) from CORS_ORIGIN.
 */
export function isOriginAllowed(origin: string | undefined): boolean {
  if (!origin) return true;
  const cleanOrigin = normalizeOrigin(origin);
  const allowed = getAllowedOrigins();

  return allowed.some((pattern) => {
    if (pattern === cleanOrigin) return true;
    if (pattern.includes('*')) {
      const regex = new RegExp(
        '^' + pattern.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*') + '$',
      );
      return regex.test(cleanOrigin);
    }
    return false;
  });
}

/**
 * Returns a Socket.IO / CORS function-based origin validator that reads from
 * the centralized allowed-origins list. Use this for gateways that need
 * dynamic validation (e.g. messaging, workroom, freelance).
 */
export function makeOriginValidator() {
  return (
    origin: string | undefined,
    callback: (err: Error | null, allow?: boolean) => void,
  ) => {
    if (isOriginAllowed(origin)) {
      callback(null, true);
    } else {
      callback(new Error(`CORS blocked for origin: ${origin}`), false);
    }
  };
}
