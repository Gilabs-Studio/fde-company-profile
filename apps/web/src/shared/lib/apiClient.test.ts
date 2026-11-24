import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { z } from 'zod';
import { apiClient, ApiClientError, setUnauthorizedHandler } from './apiClient';

describe('apiClient fetch wrapper', () => {
  const originalFetch = global.fetch;

  beforeEach(() => {
    vi.restoreAllMocks();
  });

  afterEach(() => {
    global.fetch = originalFetch;
  });

  it('unwraps successful envelope data', async () => {
    const mockData = { id: '123', name: 'Test' };
    global.fetch = vi.fn().mockResolvedValue({
      status: 200,
      json: async () => ({
        success: true,
        data: mockData,
        meta: { total: 1 },
      }),
    } as unknown as Response);

    const result = await apiClient<{ id: string; name: string }>('/api/v1/test');
    expect(result.data).toEqual(mockData);
    expect(result.meta?.total).toBe(1);
    expect(global.fetch).toHaveBeenCalledWith(
      '/api/v1/test',
      expect.objectContaining({
        headers: expect.objectContaining({
          'X-Requested-With': 'app',
        }),
      })
    );
  });

  it('parses data with Zod schema when provided', async () => {
    const mockData = { id: 'item_1', count: 42 };
    global.fetch = vi.fn().mockResolvedValue({
      status: 200,
      json: async () => ({
        success: true,
        data: mockData,
      }),
    } as unknown as Response);

    const schema = z.object({
      id: z.string(),
      count: z.number(),
    });

    const result = await apiClient('/api/v1/test', {}, schema);
    expect(result.data.count).toBe(42);
  });

  it('normalizes error envelope into ApiClientError', async () => {
    global.fetch = vi.fn().mockResolvedValue({
      status: 400,
      json: async () => ({
        success: false,
        error: {
          code: 'VALIDATION_FAILED',
          message_id: 'Nama tidak boleh kosong',
          message_en: 'Name cannot be empty',
          fields: { name: 'wajib diisi' },
        },
      }),
    } as unknown as Response);

    await expect(apiClient('/api/v1/bad')).rejects.toThrow(ApiClientError);
    try {
      await apiClient('/api/v1/bad');
    } catch (err) {
      const apiErr = err as ApiClientError;
      expect(apiErr.code).toBe('VALIDATION_FAILED');
      expect(apiErr.message).toBe('Nama tidak boleh kosong');
      expect(apiErr.fields?.name).toBe('wajib diisi');
      expect(apiErr.status).toBe(400);
    }
  });

  it('handles 401 unauthorized with callback', async () => {
    const handle401 = vi.fn();
    setUnauthorizedHandler(handle401);

    global.fetch = vi.fn().mockResolvedValue({
      status: 401,
    } as unknown as Response);

    await expect(apiClient('/api/v1/protected')).rejects.toThrow(ApiClientError);
    expect(handle401).toHaveBeenCalled();
  });
});
