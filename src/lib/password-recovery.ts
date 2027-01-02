import { loginDestination, riderDestination, type Role, type RiderStatus } from './auth-rules';

export const RECOVERY_KEY = 'mw-password-recovery';
const RECOVERY_LIFETIME = 60 * 60 * 1000;

export function isRecoveryHash(hash: string) {
  return new URLSearchParams(hash.replace(/^#/, '')).get('type') === 'recovery';
}

// This marker keeps the form available on refresh, not permission to change a password.
// The authentication service still verifies the recovery session for every update.
export function recoveryMarker(userId: string, now = Date.now()) {
  return JSON.stringify({ userId, expiresAt: now + RECOVERY_LIFETIME });
}

export function hasRecoveryMarker(value: string | null, userId: string | undefined, now = Date.now()) {
  if (!value || !userId) return false;
  try {
    const marker = JSON.parse(value);
    return marker.userId === userId && typeof marker.expiresAt === 'number' && marker.expiresAt > now;
  } catch {
    return false;
  }
}

export function passwordRecoveryDestination(role: Role | null, status: RiderStatus | null) {
  return role === 'rider' ? riderDestination(status) : loginDestination(role);
}