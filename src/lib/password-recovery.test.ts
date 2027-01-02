import { describe, expect, it } from 'vitest';
import { hasRecoveryMarker, isRecoveryHash, passwordRecoveryDestination, recoveryMarker } from './password-recovery';

describe('Password recovery', () => {
  it('recognises recovery links on any landing page', () => expect(isRecoveryHash('#access_token=test&type=recovery')).toBe(true));
  it.each(['', '#', '#type=signup', '#type=magiclink'])('does not treat %s as password recovery', hash => expect(isRecoveryHash(hash)).toBe(false));
  it('keeps recovery available on refresh for the same user', () => expect(hasRecoveryMarker(recoveryMarker('user-a', 100), 'user-a', 200)).toBe(true));
  it('does not carry recovery across accounts', () => expect(hasRecoveryMarker(recoveryMarker('user-a', 100), 'user-b', 200)).toBe(false));
  it('expires recovery markers', () => expect(hasRecoveryMarker(recoveryMarker('user-a', 100), 'user-a', 3600100)).toBe(false));
  it.each([null, 'true', 'invalid', '{}'])('rejects invalid markers %s', marker => expect(hasRecoveryMarker(marker, 'user-a')).toBe(false));
  it.each(['admin', 'super_admin'] as const)('sends %s to the private dashboard after reset', role => expect(passwordRecoveryDestination(role, null)).toBe('/admin/dashboard'));
  it('sends customers to their account after reset', () => expect(passwordRecoveryDestination('customer', null)).toBe('/account'));
  it('sends approved riders to deliveries after reset', () => expect(passwordRecoveryDestination('rider', 'approved')).toBe('/rider'));
  it.each(['pending_approval', 'rejected', 'suspended', null] as const)('keeps %s riders out of deliveries after reset', status => expect(passwordRecoveryDestination('rider', status)).toBe('/rider/status'));
});