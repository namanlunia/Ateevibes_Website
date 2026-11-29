import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');

export const DEFAULT_SITE_URL = 'https://ateevibes.com';

export const ROBOTS_DISALLOW_PATHS = [
  '/cart',
  '/checkout',
  '/account',
  '/wishlist',
  '/track-order',
  '/order-confirmation',
];

// Explicitly exclude categories that currently have zero buyable products (e.g. "kids" in src/data/categories.ts).
export const EMPTY_CATEGORY_SLUGS = new Set(['kids']);

// Coming-soon products with no buyable stock must not be advertised in the sitemap.
export const NON_INDEXABLE_PRODUCT_SLUGS = new Set(['waffle-polo']);
export const NON_INDEXABLE_SUBCATEGORY_SLUGS = new Set(['waffle-polo']);

// Client/server redirect routes and non-indexable private routes must stay excluded from the sitemap.
export const REDIRECT_ONLY_PATHS = new Set(['/collections/full-sleeve']);
export const EXCLUDED_SITEMAP_PREFIXES = [
  ...ROBOTS_DISALLOW_PATHS,
  '/login',
  '/signup',
  '/search',
];

export function normalizeSiteUrl(rawUrl) {
  const candidate = (rawUrl || DEFAULT_SITE_URL).trim();
  return (candidate || DEFAULT_SITE_URL).replace(/\/+$/, '');
}

export function extractCategoriesAndSubcategories(rootDir = ROOT_DIR) {
  const src = fs.readFileSync(path.join(rootDir, 'src/data/categories.ts'), 'utf8');
  const categoriesSection = src.split('export const QUICK_COLLECTIONS')[0] || src;

  const catBlockRegex = /id:\s*['"]cat-[^'"]+['"],\s*\n\s*slug:\s*['"]([^'"]+)['"][\s\S]*?subCategories:\s*\[([\s\S]*?)\]/g;
  const subRegex = /slug:\s*['"]([^'"]+)['"]/g;

  const categories = [];
  let match;
  while ((match = catBlockRegex.exec(categoriesSection)) !== null) {
    const slug = match[1];
    const subBlock = match[2];
    const subSlugs = [];
    let subMatch;
    while ((subMatch = subRegex.exec(subBlock)) !== null) {
      subSlugs.push(subMatch[1]);
    }
    categories.push({ slug, subSlugs });
  }
  return categories;
}

export function extractQuickCollectionSlugs(rootDir = ROOT_DIR) {
  const src = fs.readFileSync(path.join(rootDir, 'src/data/categories.ts'), 'utf8');
  const collectionsSection = src.split('export const QUICK_COLLECTIONS')[1] || '';
  const regex = /slug:\s*['"]([^'"]+)['"]/g;
  const slugs = [];
  let match;
  while ((match = regex.exec(collectionsSection)) !== null) {
    slugs.push(match[1]);
  }
  return slugs;
}

export function extractProductSlugs(rootDir = ROOT_DIR) {
  const src = fs.readFileSync(path.join(rootDir, 'src/data/products.ts'), 'utf8');
  const regex = /id:\s*['"]prod-[^'"]+['"],\s*\n\s*slug:\s*['"]([^'"]+)['"]/g;
  const slugs = [];
  let match;
  while ((match = regex.exec(src)) !== null) {
    slugs.push(match[1]);
  }
  return slugs;
}

export function getSitemapEntries(rootDir = ROOT_DIR) {
  const categories = extractCategoriesAndSubcategories(rootDir);
  const collectionSlugs = extractQuickCollectionSlugs(rootDir);
  const productSlugs = extractProductSlugs(rootDir);

  const staticInfoPaths = [
    '/about',
    '/contact',
    '/faq',
    '/shipping-returns',
    '/size-guide',
    '/privacy',
    '/terms',
  ];

  const entries = [
    { path: '/', priority: '1.0', changefreq: 'weekly' },
    { path: '/shop', priority: '0.7', changefreq: 'weekly' },
  ];

  for (const cat of categories) {
    if (EMPTY_CATEGORY_SLUGS.has(cat.slug)) {
      continue;
    }
    entries.push({ path: `/shop/${cat.slug}`, priority: '0.7', changefreq: 'weekly' });
    for (const sub of cat.subSlugs) {
      if (NON_INDEXABLE_SUBCATEGORY_SLUGS.has(sub)) {
        continue;
      }
      entries.push({ path: `/shop/${cat.slug}/${sub}`, priority: '0.7', changefreq: 'weekly' });
    }
  }

  for (const colSlug of collectionSlugs) {
    const colPath = `/collections/${colSlug}`;
    if (!REDIRECT_ONLY_PATHS.has(colPath)) {
      entries.push({ path: colPath, priority: '0.7', changefreq: 'weekly' });
    }
  }

  for (const infoPath of staticInfoPaths) {
    entries.push({ path: infoPath, priority: '0.7', changefreq: 'weekly' });
  }

  for (const productSlug of productSlugs) {
    if (NON_INDEXABLE_PRODUCT_SLUGS.has(productSlug)) {
      continue;
    }
    entries.push({ path: `/product/${productSlug}`, priority: '0.8', changefreq: 'weekly' });
  }

  return entries.filter(
    (entry) => !EXCLUDED_SITEMAP_PREFIXES.some((prefix) => entry.path.startsWith(prefix)),
  );
}

export function buildRobotsTxt(siteUrl = DEFAULT_SITE_URL) {
  const baseUrl = normalizeSiteUrl(siteUrl);
  const lines = [
    'User-agent: *',
    'Allow: /',
    ...ROBOTS_DISALLOW_PATHS.map((p) => `Disallow: ${p}`),
    '',
    `Sitemap: ${baseUrl}/sitemap.xml`,
  ];
  return `${lines.join('\n')}\n`;
}

export function buildSitemapXml(
  siteUrl = DEFAULT_SITE_URL,
  lastmod = new Date().toISOString().slice(0, 10),
  rootDir = ROOT_DIR,
) {
  const baseUrl = normalizeSiteUrl(siteUrl);
  const entries = getSitemapEntries(rootDir);

  const urlNodes = entries
    .map(
      (entry) => `  <url>
    <loc>${baseUrl}${entry.path}</loc>
    <lastmod>${lastmod}</lastmod>
    <changefreq>${entry.changefreq}</changefreq>
    <priority>${entry.priority}</priority>
  </url>`,
    )
    .join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urlNodes}
</urlset>
`;
}

export function writeSeoFiles({
  siteUrl = process.env.VITE_SITE_URL || DEFAULT_SITE_URL,
  lastmod = process.env.SITE_LASTMOD || new Date().toISOString().slice(0, 10),
  outDir = path.join(ROOT_DIR, 'public'),
} = {}) {
  fs.mkdirSync(outDir, { recursive: true });
  const robotsTxt = buildRobotsTxt(siteUrl);
  const sitemapXml = buildSitemapXml(siteUrl, lastmod);
  fs.writeFileSync(path.join(outDir, 'robots.txt'), robotsTxt, 'utf8');
  fs.writeFileSync(path.join(outDir, 'sitemap.xml'), sitemapXml, 'utf8');
  return { robotsTxt, sitemapXml };
}

const isDirectRun =
  process.argv[1] && path.resolve(process.argv[1]) === path.resolve(__filename);

if (isDirectRun) {
  writeSeoFiles();
}
