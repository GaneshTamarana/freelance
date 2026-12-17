/**
 * Shared Role enum for FreelanceHub backend.
 * Use this enum everywhere instead of string literals.
 */
export enum Role {
  /** Neutral base role assigned to every registered user. */
  USER        = 'USER',

  // ── Business Roles ─────────────────────────────────────────────
  CLIENT      = 'CLIENT',
  FREELANCER  = 'FREELANCER',
  STUDENT     = 'STUDENT',
  TEACHER     = 'TEACHER',
  RECRUITER   = 'RECRUITER',

  // ── System / Admin Roles ────────────────────────────────────────
  ADMIN       = 'ADMIN',
  SUPER_ADMIN = 'SUPER_ADMIN',

  // ── Legacy aliases (kept for backward-compat) ───────────────────
  MONITOR     = 'MONITOR',
  HOST        = 'HOST',
  INSTRUCTOR  = 'INSTRUCTOR',
}

/**
 * All business roles that require explicit onboarding before being granted.
 */
export const BUSINESS_ROLES = [
  Role.CLIENT,
  Role.FREELANCER,
] as const;

export type BusinessRole = typeof BUSINESS_ROLES[number];
