import fs from 'node:fs';
import path from 'node:path';
import { describe, it, expect } from 'vitest';
import '@testing-library/jest-dom/vitest';
import { render, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { HelmetProvider } from 'react-helmet-async';
import { NotFoundPage } from '../pages/NotFoundPage';
import { CATEGORIES } from '../data/categories';
import { PRODUCTS } from '../data/products';
import {
  buildSitemapXml,
  EMPTY_CATEGORY_SLUGS,
  REDIRECT_ONLY_PATHS,
  EXCLUDED_SITEMAP_PREFIXES,
} from '../../scripts/generate-seo-files.mjs';

const ROOT = path.resolve(__dirname, '../..');

describe('Group 4 — Soft-404 and sitemap inclusion decisions', () => {
  it('excludes private routes, /search, /collections/full-sleeve, and /shop/kids from generated sitemap', () => {
    const sitemap = buildSitemapXml('https://ateevibes.com', '2026-11-29', ROOT);
    const checkedInSitemap = fs.readFileSync(path.join(ROOT, 'public/sitemap.xml'), 'utf8');

    for (const xml of [sitemap, checkedInSitemap]) {
      for (const excluded of [
        ...EXCLUDED_SITEMAP_PREFIXES,
        ...Array.from(REDIRECT_ONLY_PATHS),
        ...Array.from(EMPTY_CATEGORY_SLUGS).map((slug) => `/shop/${slug}`),
        '/shop/kids/kids-tees',
        '/shop/kids/kids-print',
      ]) {
        expect(xml).not.toContain(`https://ateevibes.com${excluded}<`);
        expect(xml).not.toContain(`https://ateevibes.com${excluded}/`);
      }
    }

    const kidsHasProducts = PRODUCTS.some((p) => p.category === 'kids');
    expect(kidsHasProducts).toBe(false);
    expect(CATEGORIES.some((c) => c.slug === 'kids')).toBe(true);
    expect(EMPTY_CATEGORY_SLUGS.has('kids')).toBe(true);
  });

  it('vercel.json includes preview X-Robots-Tag noindex and permanent /collections/full-sleeve redirect', () => {
    const vercelConfig = JSON.parse(fs.readFileSync(path.join(ROOT, 'vercel.json'), 'utf8'));
    expect(vercelConfig.redirects).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          source: '/collections/full-sleeve',
          destination: '/shop',
          permanent: true,
        }),
      ]),
    );
    expect(vercelConfig.headers).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          has: [{ type: 'host', value: '^clothing-rose-three-.+\\.vercel\\.app$' }],
          headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }],
        }),
      ]),
    );
  });

  it('NotFoundPage renders noindex,nofollow robots meta tag', async () => {
    const { unmount } = render(
      <HelmetProvider>
        <MemoryRouter>
          <NotFoundPage />
        </MemoryRouter>
      </HelmetProvider>,
    );

    await waitFor(() => {
      expect(document.querySelector('meta[name="robots"]')?.getAttribute('content')).toBe(
        'noindex,nofollow',
      );
    });
    unmount();
  });
});
