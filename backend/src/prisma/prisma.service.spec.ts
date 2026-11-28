import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { getPrismaConnectionString } from './prisma.service.js';

describe('getPrismaConnectionString', () => {
  const originalEnv = { ...process.env };

  beforeEach(() => {
    delete process.env.DATABASE_URL;
    delete process.env.DIRECT_URL;
  });

  afterEach(() => {
    process.env = { ...originalEnv };
  });

  it('prioritizes DATABASE_URL when both DATABASE_URL and DIRECT_URL are set', () => {
    process.env.DATABASE_URL = 'postgresql://pooler-host:5432/db';
    process.env.DIRECT_URL = 'postgresql://direct-host:5432/db';

    const selected = getPrismaConnectionString();
    expect(selected).toBe('postgresql://pooler-host:5432/db');
  });

  it('falls back to DIRECT_URL when DATABASE_URL is not provided', () => {
    process.env.DIRECT_URL = 'postgresql://direct-host:5432/db';

    const selected = getPrismaConnectionString();
    expect(selected).toBe('postgresql://direct-host:5432/db');
  });

  it('falls back to local postgres default when neither variable is set', () => {
    const selected = getPrismaConnectionString();
    expect(selected).toBe('postgresql://localhost:5432/raah_care');
  });
});
