import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

// Public project coordinates only. Publishable keys stay in Vercel settings.
export const VERCEL_DATABASE = {
  url: 'https://scswdqcpflflhqghrzjb.supabase.co',
  projectId: 'scswdqcpflflhqghrzjb',
} as const;

export type DeploymentEnvironment = Record<string, string | undefined>;

const REQUIRED = [
  'SUPABASE_URL',
  'VITE_SUPABASE_URL',
  'SUPABASE_PUBLISHABLE_KEY',
  'VITE_SUPABASE_PUBLISHABLE_KEY',
  'VITE_SUPABASE_PROJECT_ID',
] as const;

function isExpectedOrigin(value: string): boolean {
  try {
    const url = new URL(value.trim());
    return url.protocol === 'https:'
      && !url.username
      && !url.password
      && url.pathname === '/'
      && !url.search
      && !url.hash
      && url.origin === VERCEL_DATABASE.url;
  } catch {
    return false;
  }
}

export function vercelDatabaseErrors(env: DeploymentEnvironment): string[] {
  if (env['VERCEL'] !== '1') return [];

  const errors = REQUIRED
    .filter((name) => !env[name]?.trim())
    .map((name) => `${name} is missing.`);

  for (const name of ['SUPABASE_URL', 'VITE_SUPABASE_URL'] as const) {
    const value = env[name];
    if (value && !isExpectedOrigin(value)) {
      errors.push(`${name} must be ${VERCEL_DATABASE.url} (the project origin, without /rest/v1/).`);
    }
  }

  const projectId = env['VITE_SUPABASE_PROJECT_ID'];
  if (projectId && projectId !== VERCEL_DATABASE.projectId) {
    errors.push('VITE_SUPABASE_PROJECT_ID must match the shop\'s own Supabase project.');
  }

  const serverKey = env['SUPABASE_PUBLISHABLE_KEY'];
  const browserKey = env['VITE_SUPABASE_PUBLISHABLE_KEY'];
  if (serverKey && browserKey && serverKey !== browserKey) {
    errors.push('SUPABASE_PUBLISHABLE_KEY and VITE_SUPABASE_PUBLISHABLE_KEY must contain the same publishable key.');
  }
  if (serverKey?.startsWith('sb_secret_') || browserKey?.startsWith('sb_secret_')) {
    errors.push('Use a publishable Supabase key, never a secret or service key.');
  }

  return errors;
}

export function verifyVercelDatabase(env: DeploymentEnvironment = process.env): void {
  const errors = vercelDatabaseErrors(env);
  if (!errors.length) return;
  throw new Error(
    `Vercel database configuration is not ready:\n- ${errors.join('\n- ')}\n`
    + 'Set the five Supabase variables for both Preview and Production in Vercel, then redeploy.',
  );
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  verifyVercelDatabase();
  if (process.env['VERCEL'] === '1') console.log('Vercel database configuration verified.');
}
