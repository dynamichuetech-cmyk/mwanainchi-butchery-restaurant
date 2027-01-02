export const ROLE_PRIORITY = ['super_admin', 'admin', 'inventory_manager', 'delivery_manager', 'kitchen_staff', 'cashier', 'staff', 'rider', 'customer'] as const;
export type Role = typeof ROLE_PRIORITY[number];
export function resolveRole(roles: string[]): Role | null {
  return ROLE_PRIORITY.find((role) => roles.includes(role)) ?? null;
}
export const adminRole = (role: Role | null) => role === 'admin' || role === 'super_admin';
export function safeDestination(value?: string): string | undefined {
  if (!value || !value.startsWith('/') || value.startsWith('//') || /[\\\u0000-\u001f]/.test(value)) return undefined;
  const url = new URL(value, 'https://internal.invalid');
  if (url.origin !== 'https://internal.invalid' || ['/auth', '/reset-password'].includes(url.pathname)) return undefined;
  return url.pathname + url.search + url.hash;
}
export function loginDestination(role: Role | null, intended?: string) {
  const target = safeDestination(intended);
  if (adminRole(role)) return target?.startsWith('/admin/') ? target : '/admin/dashboard';
  if (target?.startsWith('/admin')) return '/account';
  if (role === 'rider') return '/rider';
  if (role === 'customer') return target?.startsWith('/rider') ? '/account' : target ?? '/account';
  return '/account';
}
export function validateRegistration(input: { name: string; email: string; phone: string; password: string; confirmation: string }) {
  if (!input.name.trim()) return 'Enter your full name.';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.email.trim())) return 'Enter a valid email address.';
  if (!/^(?:\+?254|0)[71]\d{8}$/.test(input.phone.replace(/\s/g, ''))) return 'Enter a valid Kenyan phone number.';
  if (input.password.length < 8) return 'Use a password with at least 8 characters.';
  if (input.password !== input.confirmation) return 'Passwords do not match.';
  return null;
}
const PRODUCTION_ORIGIN = 'https://mwanainchi-butchery-restaurant.vercel.app';
const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1']);

/** Auth emails should land on a hosted origin users can actually reach, not a temporary preview. */
export function authOrigin(location = typeof window === 'undefined' ? '' : window.location.origin) {
  if (!location) return PRODUCTION_ORIGIN;
  try {
    const url = new URL(location);
    const local = LOCAL_HOSTS.has(url.hostname);
    if (url.protocol !== 'https:' && !local) return PRODUCTION_ORIGIN;
    return url.hostname.endsWith('.vercel.app') || local ? url.origin : PRODUCTION_ORIGIN;
  } catch {
    return PRODUCTION_ORIGIN;
  }
}
export const authRedirect = (path: string, location = typeof window === 'undefined' ? '' : window.location.origin) => `${authOrigin(location)}${path}`;

const FRIENDLY_AUTH_MESSAGES = new Set([
  'Incorrect email or password.',
  'Verify your email before signing in.',
  'This email is already registered. Sign in or reset your password.',
  'Choose a stronger password with at least 8 characters.',
  'Please wait a minute before requesting another email.',
  'Connection failed. Check your internet and try again.',
  'Your session has expired. Please sign in again.',
  'Your profile could not be loaded. Please try again.',
  'Your account does not have permission for this action.',
  'This account is not enabled for access. Contact support.',
]);
export function authError(error: unknown) {
  const message = error instanceof Error ? error.message : String(error);
  // Identity loading already maps server errors before they reach login/register callers.
  if (FRIENDLY_AUTH_MESSAGES.has(message)) return message;
  if (/invalid login|invalid credentials/i.test(message)) return 'Incorrect email or password.';
  if (/email not confirmed|verification required|verify your email/i.test(message)) return 'Verify your email before signing in.';
  if (/already registered|already exists/i.test(message)) return 'This email is already registered. Sign in or reset your password.';
  if (/weak|password.*(short|least)/i.test(message)) return 'Choose a stronger password with at least 8 characters.';
  if (/rate.limit|after \d+ seconds|429/i.test(message)) return 'Please wait a minute before requesting another email.';
  if (/network|fetch|connection/i.test(message)) return 'Connection failed. Check your internet and try again.';
  if (/unauthorized|invalid token|session expired/i.test(message)) return 'Your session has expired. Please sign in again.';
  if (/profile not found/i.test(message)) return 'Your profile could not be loaded. Please try again.';
  if (/access denied|not authorised|not authorized/i.test(message)) return 'This account is not enabled for access. Contact support.';
  if (/permission|row.level/i.test(message)) return 'Your account does not have permission for this action.';
  return 'We could not complete this request. Please try again.';
}
export type RiderStatus = 'pending_approval' | 'approved' | 'rejected' | 'suspended';
export const canDeliver = (role: Role | null, status: RiderStatus | null) => role === 'rider' && status === 'approved';
export function riderDestination(status: RiderStatus | null) { return status === 'approved' ? '/rider' : '/rider/status'; }
