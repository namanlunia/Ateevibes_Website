import fs from 'node:fs';
import path from 'node:path';
import { describe, it, expect } from 'vitest';
import {
  buildRobotsTxt,
  buildSitemapXml,
  extractProductSlugs,
} from '../../scripts/generate-seo-files.mjs';

const ROOT = path.resolve(__dirname, '../..');

describe('Group 1 — Canonical env-aware static SEO files', () => {
  it('generates robots.txt and sitemap.xml from the configured URL without leaking a second domain', () => {
    const customOrigin = 'https://staging.ateevibes.in/';
    const expectedOrigin = 'https://staging.ateevibes.in';
    const lastmod = '2026-11-29';

    const robots = buildRobotsTxt(customOrigin);
    const sitemap = buildSitemapXml(customOrigin, lastmod);

    expect(robots).toContain(`Sitemap: ${expectedOrigin}/sitemap.xml`);
    expect(robots).toContain('Disallow: /cart');
    expect(robots).toContain('Disallow: /checkout');
    expect(robots).toContain('Disallow: /account');
    expect(robots).toContain('Disallow: /wishlist');
    expect(robots).toContain('Disallow: /track-order');
    expect(robots).toContain('Disallow: /order-confirmation');
    expect(robots).not.toContain('https://ateevibes.com');

    expect(sitemap).toContain(`<loc>${expectedOrigin}/</loc>`);
    expect(sitemap).toContain(`<lastmod>${lastmod}</lastmod>`);
    expect(sitemap).not.toContain('https://ateevibes.com');

    const productSlugs = extractProductSlugs(ROOT);
    expect(productSlugs).toHaveLength(16);
    for (const slug of productSlugs) {
      if (slug === 'waffle-polo') {
        expect(sitemap).not.toContain(`${expectedOrigin}/product/${slug}`);
      } else {
        expect(sitemap).toContain(`${expectedOrigin}/product/${slug}`);
      }
    }
  });

  it('checked-in public/robots.txt and public/sitemap.xml are synchronized with default canonical URL', () => {
    const robots = fs.readFileSync(path.join(ROOT, 'public/robots.txt'), 'utf8');
    const sitemap = fs.readFileSync(path.join(ROOT, 'public/sitemap.xml'), 'utf8');

    expect(robots).toContain('Sitemap: https://ateevibes.com/sitemap.xml');
    expect(sitemap).toContain('<lastmod>');
    expect(sitemap).not.toContain('https://ateevibes.com/product/waffle-polo');
    expect(sitemap).not.toContain('https://ateevibes.com/shop/polo-collar/waffle-polo');
    expect(extractProductSlugs(ROOT)).toHaveLength(16);
  });

  it('index.html contains canonical link, absolute OG image metadata, concise description, and no raw env token', () => {
    const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');

    expect(html).toContain('<link rel="canonical" href="https://ateevibes.com/"');
    expect(html).toContain('property="og:url" content="https://ateevibes.com/"');
    expect(html).toContain('property="og:image" content="https://ateevibes.com/brand/og-image.png"');
    expect(html).toContain('property="og:image:width" content="1200"');
    expect(html).toContain('property="og:image:height" content="630"');
    expect(html).toContain('property="og:locale" content="en_IN"');
    expect(html).toContain('name="twitter:image" content="https://ateevibes.com/brand/og-image.png"');
    expect(html).not.toContain('%VITE_SITE_URL%');

    const descMatch = html.match(/<meta name="description" content="([^"]+)"/);
    expect(descMatch).not.toBeNull();
    expect(descMatch![1].length).toBeLessThanOrEqual(160);
  });

  it('rewrites only known SPA routes and serves a noindex 404 page for unknown routes', () => {
    const vercelConfig = JSON.parse(fs.readFileSync(path.join(ROOT, 'vercel.json'), 'utf8'));
    const rewriteSources = vercelConfig.rewrites.map((rewrite: { source: string }) => rewrite.source);

    expect(rewriteSources).not.toContain('/(.*)');
    for (const source of [
      '/shop',
      '/shop/:path*',
      '/collections/:path*',
      '/product/:path*',
      '/search',
      '/cart',
      '/checkout',
      '/order-confirmation/:path*',
      '/wishlist',
      '/track-order',
      '/login',
      '/signup',
      '/account',
      '/account/:path*',
      '/about',
      '/contact',
      '/faq',
      '/shipping-returns',
      '/size-guide',
      '/privacy',
      '/terms',
    ]) {
      expect(rewriteSources).toContain(source);
    }

    expect(vercelConfig.redirects).toContainEqual({
      source: '/collections/full-sleeve',
      destination: '/shop',
      permanent: true,
    });

    const notFoundHtml = fs.readFileSync(path.join(ROOT, 'public/404.html'), 'utf8');
    expect(notFoundHtml).toContain('name="robots" content="noindex,nofollow"');
    expect(notFoundHtml).toContain('<title>Page not found | Ateevibes</title>');
    expect(notFoundHtml).toContain('href="/shop"');
  });

  it('noindexes Vercel preview hosts but not the documented production host', () => {
    const vercelConfig = JSON.parse(fs.readFileSync(path.join(ROOT, 'vercel.json'), 'utf8'));
    const noindexHeader = vercelConfig.headers.find(
      (header: { headers: { key: string }[] }) =>
        header.headers.some((h) => h.key === 'X-Robots-Tag'),
    );

    expect(noindexHeader).toBeDefined();
    const hostPattern = new RegExp(noindexHeader.has[0].value);
    expect(noindexHeader.headers[0].value).toBe('noindex, nofollow');
    expect(hostPattern.test('clothing-rose-three-git-feature.vercel.app')).toBe(true);
    expect(hostPattern.test('clothing-rose-three-abc123.vercel.app')).toBe(true);
    expect(hostPattern.test('clothing-rose-three.vercel.app')).toBe(false);
  });
});
