/**
 * Centralized CORS origin list for all NestJS gateways and HTTP controllers.
 *
 * To add/remove origins for a new environment, update CORS_ORIGIN in the
 * backend .env (comma-separated list). No code changes required.
 *
 * Example:
 *   CORS_ORIGIN=https://app.freelancehub.com,https://freelancehub.com
 */
export function getAllowedOrigins(): string[] {
  const fromEnv = process.env.CORS_ORIGIN
    ? process.env.CORS_ORIGIN.split(',').map((o) => o.trim()).filter(Boolean)
    : [];

  return Array.from(
    new Set([
      'http://localhost:3000',
      'http://localhost:3001',
      'http://127.0.0.1:3000',
      'http://127.0.0.1:3001',
      process.env.FRONTEND_URL,
      process.env.FREELANCE_URL,
      ...fromEnv,
    ].filter(Boolean) as string[]),
  );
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
    const allowed = getAllowedOrigins();
    if (!origin || allowed.includes(origin)) {
      callback(null, true);
    } else {
      callback(new Error(`CORS blocked for origin: ${origin}`), false);
    }
  };
}
