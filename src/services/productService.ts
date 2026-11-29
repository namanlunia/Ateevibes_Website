import { PRODUCTS, OLD_SLUG_MAP } from "../data/products";
import { CATEGORIES, Category } from "../data/categories";
import { Product } from "../types";
import { api } from "./apiClient";
import { API_ROUTES } from "../config/contract";
import { normalizeServerProduct } from "./productMapper";
import { useUIStore } from "../store/uiStore";

// Cache the catalog list so every page shares one fetch per 30s window.
const CATALOG_CACHE_TTL_MS = 30_000;
let catalogCache: { fetchedAt: number; products: Product[] } | null = null;
let catalogFetch: Promise<Product[]> | null = null;

async function fetchCatalogLive(): Promise<Product[]> {
  const res = await api.get<{ items?: unknown[] } | unknown[]>(`${API_ROUTES.products.base}?limit=100`);
  const rawList = Array.isArray(res) ? res : res?.items;
  if (!Array.isArray(rawList) || rawList.length === 0) {
    throw new Error('Empty catalog response.');
  }
  const normalized = rawList.map(normalizeServerProduct).filter((p): p is Product => p !== null);
  if (normalized.length === 0) {
    throw new Error('Unparseable catalog response.');
  }
  useUIStore.getState().setOfflineCatalog(false);
  return normalized;
}

// Cache the categories list so MegaMenu/ShopPage share one fetch per 30s window.
let categoriesCache: { fetchedAt: number; categories: Category[] } | null = null;
let categoriesFetch: Promise<Category[]> | null = null;

async function fetchCategoriesLive(): Promise<Category[]> {
  const serverCategories = await api.get<any[]>('/categories');
  if (!Array.isArray(serverCategories) || serverCategories.length === 0) {
    throw new Error('Empty categories response.');
  }
  return serverCategories.map((sc: any) => {
    const fallback = CATEGORIES.find((c) => c.slug === sc.slug || c.id === sc.id);
    return {
      id: sc.id || fallback?.id || `cat-${sc.slug}`,
      slug: sc.slug,
      name: sc.name,
      tagline: sc.tagline || fallback?.tagline || '',
      description: sc.description || fallback?.description || '',
      image: sc.image || fallback?.image || '/brand/tshirt-silhouette.svg',
      subCategories: Array.isArray(sc.subCategories)
        ? sc.subCategories.map((sub: any) => ({
            id: sub.id,
            slug: sub.slug,
            name: sub.name,
            description: sub.description || '',
          }))
        : fallback?.subCategories || [],
    };
  });
}

export const productService = {
  invalidateCatalog(): void {
    catalogCache = null;
    catalogFetch = null;
  },

  invalidateCategories(): void {
    categoriesCache = null;
    categoriesFetch = null;
  },

  async getAll(): Promise<Product[]> {
    const now = Date.now();
    if (catalogCache && now - catalogCache.fetchedAt < CATALOG_CACHE_TTL_MS) {
      return catalogCache.products;
    }
    if (!catalogFetch) {
      catalogFetch = fetchCatalogLive()
        .then((products) => {
          catalogCache = { fetchedAt: Date.now(), products };
          return products;
        })
        .catch(() => {
          // Server unreachable or unusable — serve the static catalog without caching it,
          // so the next call retries the live API immediately.
          useUIStore.getState().setOfflineCatalog(true);
          return [...PRODUCTS];
        })
        .finally(() => {
          catalogFetch = null;
        });
    }
    return catalogFetch;
  },

  async getBySlug(slug: string): Promise<Product | null> {
    const targetSlug = OLD_SLUG_MAP[slug] || slug;
    try {
      const liveProduct = await api.get<unknown>(API_ROUTES.products.bySlug(targetSlug));
      const normalized = normalizeServerProduct(liveProduct);
      if (normalized) {
        useUIStore.getState().setOfflineCatalog(false);
        return normalized;
      }
    } catch {
      useUIStore.getState().setOfflineCatalog(true);
    }
    await new Promise((r) => setTimeout(r, 30));
    const found = PRODUCTS.find((p) => p.slug === targetSlug || p.slug === slug);
    return found ? { ...found } : null;
  },

  async getByPno(pno: string): Promise<Product | null> {
    try {
      const liveProduct = await api.get<unknown>(API_ROUTES.products.byPno(pno));
      const normalized = normalizeServerProduct(liveProduct);
      if (normalized) return normalized;
    } catch {
      // Fallback to static catalog
    }
    await new Promise((r) => setTimeout(r, 30));
    const found = PRODUCTS.find((p) => p.pno === pno);
    return found ? { ...found } : null;
  },

  async getCategories(): Promise<Category[]> {
    const now = Date.now();
    if (categoriesCache && now - categoriesCache.fetchedAt < CATALOG_CACHE_TTL_MS) {
      return categoriesCache.categories;
    }
    if (!categoriesFetch) {
      categoriesFetch = fetchCategoriesLive()
        .then((categories) => {
          categoriesCache = { fetchedAt: Date.now(), categories };
          return categories;
        })
        .catch(() => {
          // Server unreachable or unusable — serve the static categories without caching them,
          // so the next call retries the live API immediately.
          return [...CATEGORIES];
        })
        .finally(() => {
          categoriesFetch = null;
        });
    }
    return categoriesFetch;
  },

  async getByCategory(categorySlug: string, subCategorySlug?: string): Promise<Product[]> {
    const all = await this.getAll();
    return all.filter((p) => {
      const matchCat = p.category === categorySlug;
      if (subCategorySlug) {
        return matchCat && p.subCategory === subCategorySlug;
      }
      return matchCat;
    });
  },

  async getByTag(tag: string): Promise<Product[]> {
    const all = await this.getAll();
    return all.filter((p) => p.tags.includes(tag));
  },

  async getBestSellers(limit = 8): Promise<Product[]> {
    try {
      const res = await api.get<unknown[]>(API_ROUTES.products.bestsellers);
      if (Array.isArray(res) && res.length > 0) {
        const normalized = res
          .map(normalizeServerProduct)
          .filter((p): p is Product => p !== null);
        if (normalized.length > 0) return normalized.slice(0, limit);
      }
    } catch {
      // Fallback
    }
    const all = await this.getAll();
    return all
      .filter((p) => p.status === "active" && (p.badges.includes("Best Seller") || p.popularity >= 85))
      .slice(0, limit);
  },

  async getNewArrivals(limit = 8): Promise<Product[]> {
    try {
      const res = await api.get<unknown[]>(API_ROUTES.products.newArrivals);
      if (Array.isArray(res) && res.length > 0) {
        const normalized = res
          .map(normalizeServerProduct)
          .filter((p): p is Product => p !== null);
        if (normalized.length > 0) return normalized.slice(0, limit);
      }
    } catch {
      // Fallback
    }
    const all = await this.getAll();
    return all
      .filter((p) => p.badges.includes("New") || p.createdAt.startsWith("2025-10"))
      .slice(0, limit);
  },

  async getRelated(productId: string, limit = 4): Promise<Product[]> {
    try {
      const liveRelated = await api.get<unknown[]>(API_ROUTES.products.related(productId));
      if (Array.isArray(liveRelated) && liveRelated.length > 0) {
        const normalized = liveRelated
          .map(normalizeServerProduct)
          .filter((p): p is Product => p !== null);
        if (normalized.length > 0) return normalized.slice(0, limit);
      }
    } catch {
      // Fallback to static catalog
    }
    await new Promise((r) => setTimeout(r, 40));
    const all = await this.getAll();
    const target = all.find((p) => p.id === productId);
    if (!target) return all.slice(0, limit);

    return all
      .filter((p) => p.id !== productId && (p.subCategory === target.subCategory || p.category === target.category))
      .slice(0, limit);
  },

  async getComplementarySet(productId: string, colourName: string, limit = 4): Promise<Product[]> {
    const all = await this.getAll();
    const target = all.find((p) => p.id === productId);
    if (!target) return [];

    return all
      .filter((p) => {
        if (p.id === productId || p.category === target.category) return false;
        return p.variants.some((v) => v.colourName.toLowerCase() === colourName.toLowerCase());
      })
      .slice(0, limit);
  },

  isUsingOfflineData(): boolean {
    return useUIStore.getState().isOfflineCatalog;
  },

  decrementStock(items: { productId: string; variantId: string; size: string; qty: number }[]): void {
    items.forEach((item) => {
      const product = PRODUCTS.find((p) => p.id === item.productId);
      if (!product) return;
      const variant = product.variants.find((v) => v.id === item.variantId);
      if (!variant || !variant.stockBySize) return;
      const currentStock = variant.stockBySize[item.size] ?? 10;
      variant.stockBySize[item.size] = Math.max(0, currentStock - item.qty);
    });
  },
};
