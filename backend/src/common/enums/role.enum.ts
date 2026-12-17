/**
 * Shared Role enum for FreelanceHub backend.
 * Use this enum everywhere instead of string literals.
 */
export enum Role {
  /** Neutral base role assigned to every registered user. */
  USER = 'USER',

  // ── Business Roles ─────────────────────────────────────────────
  CLIENT = 'CLIENT',
  FREELANCER = 'FREELANCER',

  // ── System / Admin Roles ────────────────────────────────────────
  ADMIN = 'ADMIN',
  SUPER_ADMIN = 'SUPER_ADMIN',
}

/**
 * All business roles that require explicit onboarding before being granted.
 */
export const BUSINESS_ROLES = [
  Role.CLIENT,
  Role.FREELANCER,
] as const;

export type BusinessRole = typeof BUSINESS_ROLES[number];
