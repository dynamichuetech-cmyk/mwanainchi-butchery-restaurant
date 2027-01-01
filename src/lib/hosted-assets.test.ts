import { describe, expect, it } from 'vitest';
import { verifyHostedAssets } from '../../scripts/prepare-hosted-assets';

describe('self-hosted asset packaging', () => {
  it('has every referenced asset committed in public with its recorded size', async () => {
    await expect(verifyHostedAssets(process.cwd())).resolves.toBeGreaterThan(0);
  });
});
