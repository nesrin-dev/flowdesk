import { argon2id } from 'argon2';

export const REFRESH_COOKIE_NAME = 'fd_refresh';

export const VERIFICATION_TTL_MS = 24 * 60 * 60 * 1000;
export const RESET_TTL_MS = 30 * 60 * 1000;
export const REFRESH_REMEMBER_TTL_MS = 30 * 24 * 60 * 60 * 1000;
export const REFRESH_SESSION_TTL_MS = 24 * 60 * 60 * 1000;

/** A refresh token reused within this window is rejected without revoking the whole session family
 *  (covers two tabs refreshing at the same moment). */
export const REFRESH_REUSE_GRACE_MS = 10_000;

/** Per-account limits for emails that carry a token. */
export const TOKEN_COOLDOWN_MS = 60_000;
export const TOKEN_HOURLY_LIMIT = 3;

/** OWASP-recommended Argon2id minimum: 19 MiB, 2 iterations, 1 lane. */
export const ARGON2_OPTIONS = {
  type: argon2id,
  memoryCost: 19456,
  timeCost: 2,
  parallelism: 1,
} as const;