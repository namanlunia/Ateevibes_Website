import { describe, it, expect, vi, beforeEach } from 'vitest';
import { productService } from '../services/productService';
import { api } from '../services/apiClient';
import { PRODUCTS } from '../data/products';

describe('Product catalog cache & invalidation', () => {
  beforeEach(() => {
    productService.invalidateCatalog();
    productService.invalidateCategories();
    vi.restoreAllMocks();
  });

  it('caches live catalog fetches and clears cache upon invalidateCatalog()', async () => {
    const getSpy = vi.spyOn(api, 'get').mockResolvedValue({
      items: [PRODUCTS[0]],
    } as any);

    const first = await productService.getAll();
    const second = await productService.getAll();
    expect(first.length).toBe(1);
    expect(second.length).toBe(1);
    expect(getSpy).toHaveBeenCalledTimes(1);

    productService.invalidateCatalog();
    await productService.getAll();
    expect(getSpy).toHaveBeenCalledTimes(2);
  });
});
