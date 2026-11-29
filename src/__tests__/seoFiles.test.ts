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
      expect(sitemap).toContain(`${expectedOrigin}/product/${slug}`);
    }
  });

  it('checked-in public/robots.txt and public/sitemap.xml are synchronized with default canonical URL', () => {
    const robots = fs.readFileSync(path.join(ROOT, 'public/robots.txt'), 'utf8');
    const sitemap = fs.readFileSync(path.join(ROOT, 'public/sitemap.xml'), 'utf8');

    expect(robots).toContain('Sitemap: https://ateevibes.com/sitemap.xml');
    expect(sitemap).toContain('<lastmod>');
    expect(sitemap).toContain('https://ateevibes.com/product/waffle-polo');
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
});
