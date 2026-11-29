import { siteConfig, activeSocials } from '../config/site';
import { getResponsiveVariants } from './images';
import { Product } from '../types';

export function resolveCanonicalUrl(routePath: string): string {
  const pathOnly = (routePath || '/').split(/[?#]/)[0] || '/';
  const normalizedPath = pathOnly.startsWith('/') ? pathOnly : `/${pathOnly}`;
  if (normalizedPath === '/') {
    return `${siteConfig.url}/`;
  }
  return `${siteConfig.url}${normalizedPath.replace(/\/+$/, '')}`;
}

export function resolveSocialImage(imagePath?: string | null): string {
  const fallback = `${siteConfig.url}${siteConfig.ogImage}`;
  if (!imagePath || typeof imagePath !== 'string') {
    return fallback;
  }

  const trimmed = imagePath.trim();
  if (!trimmed || /\.svg(?:$|\?)/i.test(trimmed)) {
    return fallback;
  }

  if (/^https?:\/\//i.test(trimmed)) {
    return trimmed;
  }

  const normalized = trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
  const preferredPath = getResponsiveVariants(normalized)?.w1200 || normalized;
  if (/\.svg(?:$|\?)/i.test(preferredPath)) {
    return fallback;
  }

  return `${siteConfig.url}${preferredPath}`;
}

export function resolveSocialImageDimensions(imagePath?: string | null): {
  width: number;
  height: number;
} {
  const socialImage = resolveSocialImage(imagePath);
  if (/-1200\.webp(?:$|\?)/i.test(socialImage)) {
    return { width: 1200, height: 1500 };
  }
  if (/\/catalog\/[^?]+\.jpe?g(?:$|\?)/i.test(socialImage)) {
    return { width: 800, height: 1200 };
  }
  return { width: 1200, height: 630 };
}

export function generateProductJsonLd(product: Product) {
  const uniqueImages = Array.from(
    new Set(
      product.variants
        .flatMap((variant) => variant.images || [])
        .filter((img) => Boolean(img) && !/\.svg(?:$|\?)/i.test(img))
        .map((img) => resolveSocialImage(img)),
    ),
  );

  const imageField =
    uniqueImages.length > 1
      ? uniqueImages
      : uniqueImages.length === 1
      ? uniqueImages[0]
      : resolveSocialImage(null);

  const shouldExposePrice = product.priceConfirmed !== false && product.status !== 'coming-soon';

  return {
    '@context': 'https://schema.org/',
    '@type': 'Product',
    name: product.name,
    image: imageField,
    description: product.description,
    sku: `ATV-${product.pno}`,
    brand: {
      '@type': 'Brand',
      name: siteConfig.name,
    },
    offers: {
      '@type': 'Offer',
      url: `${siteConfig.url}/product/${product.slug}`,
      priceCurrency: 'INR',
      ...(shouldExposePrice ? { price: product.mrp } : {}),
      availability:
        product.status === 'active'
          ? 'https://schema.org/InStock'
          : 'https://schema.org/PreOrder',
      itemCondition: 'https://schema.org/NewCondition',
    },
  };
}

export function generateBreadcrumbJsonLd(items: { name: string; url: string }[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
      item: item.url.startsWith('http') ? item.url : `${siteConfig.url}${item.url}`,
    })),
  };
}

export function generateOrganizationJsonLd() {
  return {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: siteConfig.name,
    url: siteConfig.url,
    logo: `${siteConfig.url}/brand/logo.png`,
    sameAs: activeSocials.map((s) => s.url),
    contactPoint: {
      '@type': 'ContactPoint',
      ...(siteConfig.contact.phoneIsPlaceholder ? {} : { telephone: siteConfig.contact.phone }),
      ...(siteConfig.contact.emailIsPlaceholder ? {} : { email: siteConfig.contact.email }),
      contactType: 'customer service',
      areaServed: 'IN',
      availableLanguage: ['en', 'hi'],
    },
  };
}
