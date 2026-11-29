import { describe, it, expect } from 'vitest';
import '@testing-library/jest-dom/vitest';
import { render, fireEvent, screen, waitFor } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { HelmetProvider } from 'react-helmet-async';
import { Layout } from '../components/layout/Layout';
import { HomePage } from '../pages/HomePage';
import { ShopPage } from '../pages/ShopPage';
import { FAQPage, FAQ_LIST } from '../pages/FAQPage';
import { PRODUCTS } from '../data/products';
import { generateProductJsonLd } from '../lib/seo';

function getJsonLdScripts() {
  return Array.from(document.querySelectorAll('script[type="application/ld+json"]')).map((el) =>
    JSON.parse(el.textContent || '{}'),
  );
}

describe('Group 3 — Structured data accuracy and Organization schema', () => {
  it('emits Organization JSON-LD exactly once in the rendered app', async () => {
    const router = createMemoryRouter(
      [
        {
          path: '/',
          element: <Layout />,
          children: [{ index: true, element: <HomePage /> }],
        },
      ],
      { initialEntries: ['/'] },
    );

    const { unmount } = render(
      <HelmetProvider>
        <RouterProvider router={router} />
      </HelmetProvider>,
    );

    await waitFor(() => {
      const orgSchemas = getJsonLdScripts().filter((s) => s['@type'] === 'Organization');
      expect(orgSchemas).toHaveLength(1);
    });

    const [org] = getJsonLdScripts().filter((s) => s['@type'] === 'Organization');
    expect(org.url).toBe('https://ateevibes.com');
    expect(org.logo).toBe('https://ateevibes.com/brand/logo.png');
    expect(org.address).toBeUndefined();
    expect(org.taxID).toBeUndefined();
    unmount();
  });

  it('omits offers.price for all six priceConfirmed:false products and for waffle-polo', () => {
    const unconfirmed = PRODUCTS.filter((p) => p.priceConfirmed === false);
    expect(unconfirmed).toHaveLength(6);

    const wafflePolo = PRODUCTS.find((p) => p.slug === 'waffle-polo');
    expect(wafflePolo).toBeDefined();
    expect(wafflePolo?.status).toBe('coming-soon');

    for (const product of [...unconfirmed, wafflePolo!]) {
      const jsonLd = generateProductJsonLd(product);
      expect(jsonLd.offers.price).toBeUndefined();
      expect(jsonLd.offers.priceCurrency).toBe('INR');
      expect(jsonLd.sku).toBe(`ATV-${product.pno}`);
    }

    const confirmedActive = PRODUCTS.filter(
      (p) => p.priceConfirmed === true && p.status === 'active',
    );
    expect(confirmedActive.length).toBeGreaterThan(0);
    for (const product of confirmedActive) {
      const jsonLd = generateProductJsonLd(product);
      expect(jsonLd.offers.price).toBe(product.mrp);
    }
  });

  it('emits absolute 1200w WebP/PNG product image URLs and arrays for multi-image products', () => {
    const multiVariantProduct = PRODUCTS.find(
      (p) => new Set(p.variants.flatMap((v) => v.images)).size > 1,
    );
    expect(multiVariantProduct).toBeDefined();

    const jsonLd = generateProductJsonLd(multiVariantProduct!);
    expect(Array.isArray(jsonLd.image)).toBe(true);
    for (const imgUrl of jsonLd.image as string[]) {
      expect(imgUrl).toMatch(/^https:\/\/ateevibes\.com\/.+-1200\.webp$/);
      expect(imgUrl).not.toMatch(/\.svg/i);
    }

    const comingSoonProduct = PRODUCTS.find((p) => p.slug === 'waffle-polo')!;
    const comingSoonJsonLd = generateProductJsonLd(comingSoonProduct);
    expect(typeof comingSoonJsonLd.image).toBe('string');
    expect(comingSoonJsonLd.image).toMatch(/^https:\/\/ateevibes\.com\/products\/1401\/coming-soon-1200\.webp$/);

    const svgOnlyJsonLd = generateProductJsonLd({
      ...comingSoonProduct,
      variants: [{ ...comingSoonProduct.variants[0], images: ['/brand/tshirt-silhouette.svg'] }],
    });
    expect(svgOnlyJsonLd.image).toBe('https://ateevibes.com/brand/og-image.png');
  });

  it('emits BreadcrumbList JSON-LD on visible category ShopPage routes', async () => {
    const router = createMemoryRouter(
      [{ path: '/shop/:category', element: <ShopPage /> }],
      { initialEntries: ['/shop/jacquard'] },
    );

    const { unmount } = render(
      <HelmetProvider>
        <RouterProvider router={router} />
      </HelmetProvider>,
    );

    await waitFor(() => {
      const breadcrumbs = getJsonLdScripts().filter((s) => s['@type'] === 'BreadcrumbList');
      expect(breadcrumbs).toHaveLength(1);
    });

    const [bc] = getJsonLdScripts().filter((s) => s['@type'] === 'BreadcrumbList');
    expect(bc.itemListElement.map((i: { name: string }) => i.name)).toEqual([
      'Home',
      'Shop',
      'Jacquard Tees',
    ]);
    unmount();
  });

  it('emits full FAQ_LIST plain text in FAQPage JSON-LD even when UI filter narrows visible items', async () => {
    const router = createMemoryRouter([{ path: '/faq', element: <FAQPage /> }], {
      initialEntries: ['/faq'],
    });

    const { unmount } = render(
      <HelmetProvider>
        <RouterProvider router={router} />
      </HelmetProvider>,
    );

    fireEvent.change(screen.getByPlaceholderText(/Search by keyword/i), {
      target: { value: 'Cash on Delivery' },
    });

    await waitFor(() => {
      const faqSchemas = getJsonLdScripts().filter((s) => s['@type'] === 'FAQPage');
      expect(faqSchemas).toHaveLength(1);
      expect(faqSchemas[0].mainEntity).toHaveLength(FAQ_LIST.length);
    });

    const [faqSchema] = getJsonLdScripts().filter((s) => s['@type'] === 'FAQPage');
    for (const q of faqSchema.mainEntity) {
      expect(q.acceptedAnswer.text).not.toMatch(/<[^>]+>/);
    }
    unmount();
  });
});
