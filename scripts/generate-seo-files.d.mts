export declare const DEFAULT_SITE_URL: string;
export declare const ROBOTS_DISALLOW_PATHS: string[];
export declare const EMPTY_CATEGORY_SLUGS: Set<string>;
export declare const NON_INDEXABLE_PRODUCT_SLUGS: Set<string>;
export declare const NON_INDEXABLE_SUBCATEGORY_SLUGS: Set<string>;
export declare const REDIRECT_ONLY_PATHS: Set<string>;
export declare const EXCLUDED_SITEMAP_PREFIXES: string[];

export declare function normalizeSiteUrl(rawUrl?: string): string;
export declare function extractCategoriesAndSubcategories(
  rootDir?: string,
): Array<{ slug: string; subSlugs: string[] }>;
export declare function extractQuickCollectionSlugs(rootDir?: string): string[];
export declare function extractProductSlugs(rootDir?: string): string[];
export declare function getSitemapEntries(
  rootDir?: string,
): Array<{ path: string; priority: string; changefreq: string }>;
export declare function buildRobotsTxt(siteUrl?: string): string;
export declare function buildSitemapXml(
  siteUrl?: string,
  lastmod?: string,
  rootDir?: string,
): string;
export declare function writeSeoFiles(options?: {
  siteUrl?: string;
  lastmod?: string;
  outDir?: string;
}): { robotsTxt: string; sitemapXml: string };
