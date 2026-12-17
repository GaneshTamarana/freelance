/**
 * Shared Role enum for FreelanceHub frontend.
 * Replaces string literals throughout the application.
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
