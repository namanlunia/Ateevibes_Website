import { describe, it, expect } from 'vitest';
import { createApiConfig, resolveApiBaseUrl } from '../services/apiClient';
import { sanitizeReturnUrl } from '../pages/LoginPage';

describe('Production API URL guard & open-redirect sanitization', () => {
  it('requires https:// VITE_API_BASE_URL in production and falls back cleanly in dev', () => {
    expect(() => resolveApiBaseUrl(undefined, true)).toThrow(/VITE_API_BASE_URL/);
    expect(() => resolveApiBaseUrl('http://localhost:3000/api/v1', true)).toThrow(/https:\/\//);
    expect(resolveApiBaseUrl('https://api.ateevibes.com/api/v1/', true)).toBe('https://api.ateevibes.com/api/v1');
    expect(resolveApiBaseUrl(undefined, false)).toBe('http://localhost:3000/api/v1');
  });

  it('defers a missing production API URL to request time so the UI still mounts', () => {
    const missing = createApiConfig(undefined, true);
    expect(missing.baseUrl).toBe('');
    expect(missing.configError?.message).toMatch(/VITE_API_BASE_URL/);

    const invalid = createApiConfig('http://localhost:3000/api/v1', true);
    expect(invalid.baseUrl).toBe('');
    expect(invalid.configError?.message).toMatch(/https:\/\//);

    const configured = createApiConfig('https://api.ateevibes.com/api/v1/', true);
    expect(configured.baseUrl).toBe('https://api.ateevibes.com/api/v1');
    expect(configured.configError).toBeNull();
  });

  it('rejects external or protocol-relative returnUrl values and preserves local paths', () => {
    expect(sanitizeReturnUrl(null)).toBe('/account');
    expect(sanitizeReturnUrl('https://evil.example/phish')).toBe('/account');
    expect(sanitizeReturnUrl('//evil.example/phish')).toBe('/account');
    expect(sanitizeReturnUrl('/\\evil.example')).toBe('/account');
    expect(sanitizeReturnUrl('javascript:alert(1)')).toBe('/account');
    expect(sanitizeReturnUrl('/checkout')).toBe('/checkout');
    expect(sanitizeReturnUrl('/shop?category=polo-collar')).toBe('/shop?category=polo-collar');
  });
});
