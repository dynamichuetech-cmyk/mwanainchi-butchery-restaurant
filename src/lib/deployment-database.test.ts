import { describe, expect, it } from 'vitest';
import {
  VERCEL_DATABASE,
  vercelDatabaseErrors,
  verifyVercelDatabase,
  type DeploymentEnvironment,
} from '../../scripts/verify-vercel-database';

function validEnvironment(): DeploymentEnvironment {
  return {
    VERCEL: '1',
    SUPABASE_URL: VERCEL_DATABASE.url,
    VITE_SUPABASE_URL: VERCEL_DATABASE.url,
    SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_test',
    VITE_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_test',
    VITE_SUPABASE_PROJECT_ID: VERCEL_DATABASE.projectId,
  };
}

describe('Vercel database configuration', () => {
  it('leaves managed non-Vercel builds unchanged', () => {
    expect(vercelDatabaseErrors({})).toEqual([]);
  });

  it('accepts the shop database with matching public and server settings', () => {
    expect(vercelDatabaseErrors(validEnvironment())).toEqual([]);
    expect(() => verifyVercelDatabase(validEnvironment())).not.toThrow();
  });

  it('requires all five Vercel settings', () => {
    expect(vercelDatabaseErrors({ VERCEL: '1' })).toHaveLength(5);
  });

  it('rejects a different database or a REST endpoint instead of the project origin', () => {
    expect(vercelDatabaseErrors({ ...validEnvironment(), VITE_SUPABASE_URL: 'https://another-project.supabase.co' }))
      .toContain(`VITE_SUPABASE_URL must be ${VERCEL_DATABASE.url} (the project origin, without /rest/v1/).`);
    expect(vercelDatabaseErrors({ ...validEnvironment(), SUPABASE_URL: `${VERCEL_DATABASE.url}/rest/v1/` }))
      .toContain(`SUPABASE_URL must be ${VERCEL_DATABASE.url} (the project origin, without /rest/v1/).`);
  });

  it('rejects a Postgres connection string in place of the project origin', () => {
    const errors = vercelDatabaseErrors({
      ...validEnvironment(),
      VITE_SUPABASE_URL: `postgresql://postgres:password@db.${VERCEL_DATABASE.projectId}.supabase.co:5432/postgres`,
    });
    expect(errors).toContain(`VITE_SUPABASE_URL must be ${VERCEL_DATABASE.url} (the project origin, without /rest/v1/).`);
  });

  it('rejects mismatched publishable keys without printing their values', () => {
    const environment = { ...validEnvironment(), VITE_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_do_not_print' };
    expect(vercelDatabaseErrors(environment)).toContain(
      'SUPABASE_PUBLISHABLE_KEY and VITE_SUPABASE_PUBLISHABLE_KEY must contain the same publishable key.',
    );
    expect(() => verifyVercelDatabase(environment)).toThrow('Vercel database configuration is not ready');
    expect(() => verifyVercelDatabase(environment)).toThrow(expect.objectContaining({
      message: expect.not.stringContaining('sb_publishable_do_not_print'),
    }));
  });

  it('rejects secret keys in either public or server settings', () => {
    const errors = vercelDatabaseErrors({
      ...validEnvironment(),
      SUPABASE_PUBLISHABLE_KEY: 'sb_secret_not_allowed',
      VITE_SUPABASE_PUBLISHABLE_KEY: 'sb_secret_not_allowed',
    });
    expect(errors).toContain('Use a publishable Supabase key, never a secret or service key.');
  });
});
