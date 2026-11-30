import { describe, it, expect, beforeEach, vi } from 'vitest';
import { apiClient, ApiError } from './client';
import { supabase } from './supabase';

describe('apiClient', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('automatically attaches Bearer token when a Supabase session exists and requiresAuth is true', async () => {
    vi.spyOn(supabase.auth, 'getSession').mockResolvedValue({
      data: {
        session: {
          access_token: 'mock-supabase-access-token',
        } as any,
      },
      error: null,
    });

    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ status: 'ok' }),
    });
    vi.stubGlobal('fetch', mockFetch);

    const result = await apiClient<{ status: string }>('/health');

    expect(result).toEqual({ status: 'ok' });
    expect(mockFetch).toHaveBeenCalledWith(
      'http://localhost:3000/api/v1/health',
      expect.objectContaining({
        headers: expect.any(Headers),
      }),
    );

    const callHeaders: Headers = mockFetch.mock.calls[0][1].headers;
    expect(callHeaders.get('Authorization')).toBe('Bearer mock-supabase-access-token');
  });

  it('omits Bearer token when requiresAuth is false', async () => {
    vi.spyOn(supabase.auth, 'getSession').mockResolvedValue({
      data: {
        session: {
          access_token: 'mock-supabase-access-token',
        } as any,
      },
      error: null,
    });

    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ status: 'ok' }),
    });
    vi.stubGlobal('fetch', mockFetch);

    await apiClient<{ status: string }>('/health', { requiresAuth: false });

    const callHeaders: Headers = mockFetch.mock.calls[0][1].headers;
    expect(callHeaders.get('Authorization')).toBeNull();
  });

  it('normalizes base URL by ensuring /api/v1 is appended when omitted in environment', async () => {
    const originalEnv = import.meta.env.VITE_API_BASE_URL;
    try {
      import.meta.env.VITE_API_BASE_URL = 'https://raah-care-api.onrender.com';

      const mockFetch = vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => ({ id: 'user-1' }),
      });
      vi.stubGlobal('fetch', mockFetch);

      await apiClient('/auth/me');

      expect(mockFetch).toHaveBeenCalledWith(
        'https://raah-care-api.onrender.com/api/v1/auth/me',
        expect.anything(),
      );
    } finally {
      import.meta.env.VITE_API_BASE_URL = originalEnv;
    }
  });

  it('preserves base URL when /api/v1 is already present', async () => {
    const originalEnv = import.meta.env.VITE_API_BASE_URL;
    try {
      import.meta.env.VITE_API_BASE_URL = 'https://raah-care-api.onrender.com/api/v1';

      const mockFetch = vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => ({ id: 'user-1' }),
      });
      vi.stubGlobal('fetch', mockFetch);

      await apiClient('/auth/me');

      expect(mockFetch).toHaveBeenCalledWith(
        'https://raah-care-api.onrender.com/api/v1/auth/me',
        expect.anything(),
      );
    } finally {
      import.meta.env.VITE_API_BASE_URL = originalEnv;
    }
  });

  it('throws ApiError with status and message when backend returns an error', async () => {
    vi.spyOn(supabase.auth, 'getSession').mockResolvedValue({
      data: { session: null },
      error: null,
    });

    const mockFetch = vi.fn().mockResolvedValue({
      ok: false,
      status: 403,
      json: async () => ({
        statusCode: 403,
        message: 'Insufficient permissions',
        error: 'Forbidden',
      }),
    });
    vi.stubGlobal('fetch', mockFetch);

    await expect(apiClient('/protected')).rejects.toThrow(ApiError);
    await expect(apiClient('/protected')).rejects.toMatchObject({
      statusCode: 403,
      message: 'Insufficient permissions',
      error: 'Forbidden',
    });
  });

  describe('hospitalsApi.create', () => {
    it('executes POST /hospitals with authenticated headers and payload', async () => {
      const { hospitalsApi } = await import('./domains');

      vi.spyOn(supabase.auth, 'getSession').mockResolvedValue({
        data: {
          session: {
            access_token: 'admin-valid-jwt',
          } as any,
        },
        error: null,
      });

      const mockCreated = {
        id: 'hosp-123',
        name: 'RAAH Demonstration Hospital',
        code: 'MH-MUM-TEST-001',
        address: 'Mumbai Demonstration Facility',
        latitude: 19.076,
        longitude: 72.8777,
        emergencyCapability: 'Demonstration ER',
        status: 'OPERATIONAL',
        createdAt: '2026-11-30T00:00:00Z',
        updatedAt: '2026-11-30T00:00:00Z',
      };

      const mockFetch = vi.fn().mockResolvedValue({
        ok: true,
        status: 201,
        json: async () => mockCreated,
      });
      vi.stubGlobal('fetch', mockFetch);

      const payload = {
        name: 'RAAH Demonstration Hospital',
        code: 'MH-MUM-TEST-001',
        address: 'Mumbai Demonstration Facility',
        latitude: 19.076,
        longitude: 72.8777,
        emergencyCapability: 'Demonstration ER',
        status: 'OPERATIONAL' as const,
      };

      const result = await hospitalsApi.create(payload);

      expect(result).toEqual(mockCreated);
      expect(mockFetch).toHaveBeenCalledWith(
        'http://localhost:3000/api/v1/hospitals',
        expect.objectContaining({
          method: 'POST',
          body: JSON.stringify(payload),
        }),
      );

      const callHeaders: Headers = mockFetch.mock.calls[0][1].headers;
      expect(callHeaders.get('Authorization')).toBe('Bearer admin-valid-jwt');
      expect(callHeaders.get('Content-Type')).toBe('application/json');
    });

    it('executes GET /hospitals/:id/resources with authentication', async () => {
      const { hospitalsApi } = await import('./domains');

      vi.spyOn(supabase.auth, 'getSession').mockResolvedValue({
        data: {
          session: {
            access_token: 'admin-valid-jwt',
          } as any,
        },
        error: null,
      });

      const mockResources = [
        {
          id: 'res-1',
          hospitalId: 'hosp-123',
          type: 'EMERGENCY_BEDS',
          quantity: 10,
          availableQuantity: 10,
          status: 'AVAILABLE',
        },
      ];

      const mockFetch = vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => mockResources,
      });
      vi.stubGlobal('fetch', mockFetch);

      const result = await hospitalsApi.getResources('hosp-123');

      expect(result).toEqual(mockResources);
      expect(mockFetch).toHaveBeenCalledWith(
        'http://localhost:3000/api/v1/hospitals/hosp-123/resources',
        expect.objectContaining({
          headers: expect.any(Headers),
        }),
      );
    });

    it('executes POST /hospitals/:id/resources with body and authentication', async () => {
      const { hospitalsApi } = await import('./domains');

      vi.spyOn(supabase.auth, 'getSession').mockResolvedValue({
        data: {
          session: {
            access_token: 'admin-valid-jwt',
          } as any,
        },
        error: null,
      });

      const payload = {
        type: 'ICU' as const,
        quantity: 4,
        availableQuantity: 4,
        status: 'AVAILABLE' as const,
      };

      const mockCreated = {
        id: 'res-2',
        hospitalId: 'hosp-123',
        ...payload,
      };

      const mockFetch = vi.fn().mockResolvedValue({
        ok: true,
        status: 201,
        json: async () => mockCreated,
      });
      vi.stubGlobal('fetch', mockFetch);

      const result = await hospitalsApi.createResource('hosp-123', payload);

      expect(result).toEqual(mockCreated);
      expect(mockFetch).toHaveBeenCalledWith(
        'http://localhost:3000/api/v1/hospitals/hosp-123/resources',
        expect.objectContaining({
          method: 'POST',
          body: JSON.stringify(payload),
        }),
      );
    });
  });
});
