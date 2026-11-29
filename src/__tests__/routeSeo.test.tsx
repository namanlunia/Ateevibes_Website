import { describe, it, expect, beforeEach } from 'vitest';
import '@testing-library/jest-dom/vitest';
import { render, waitFor } from '@testing-library/react';
import { createMemoryRouter, RouterProvider, Navigate } from 'react-router-dom';
import { HelmetProvider } from 'react-helmet-async';
import { HomePage } from '../pages/HomePage';
import { ShopPage } from '../pages/ShopPage';
import { ProductPage } from '../pages/ProductPage';
import { AboutPage } from '../pages/AboutPage';
import { FAQPage } from '../pages/FAQPage';
import { ShippingReturnsPage } from '../pages/ShippingReturnsPage';
import { SizeGuidePage } from '../pages/SizeGuidePage';
import { PrivacyPage } from '../pages/PrivacyPage';
import { TermsPage } from '../pages/TermsPage';
import { ContactPage } from '../pages/ContactPage';
import { CartPage } from '../pages/CartPage';
import { CheckoutPage } from '../pages/CheckoutPage';
import { WishlistPage } from '../pages/WishlistPage';
import { LoginPage } from '../pages/LoginPage';
import { SignupPage } from '../pages/SignupPage';
import { AccountPage } from '../pages/AccountPage';
import { AccountOrdersPage } from '../pages/AccountOrdersPage';
import { AccountOrderDetailPage } from '../pages/AccountOrderDetailPage';
import { AccountAddressesPage } from '../pages/AccountAddressesPage';
import { TrackOrderPage } from '../pages/TrackOrderPage';
import { OrderConfirmationPage } from '../pages/OrderConfirmationPage';
import { NotFoundPage } from '../pages/NotFoundPage';
import { useAuthStore } from '../store/authStore';
import { resolveSocialImage } from '../lib/seo';

function renderRoute(initialEntry: string) {
  const router = createMemoryRouter(
    [
      { path: '/', element: <HomePage /> },
      { path: '/shop', element: <ShopPage /> },
      { path: '/shop/:category', element: <ShopPage /> },
      { path: '/shop/:category/:sub', element: <ShopPage /> },
      { path: '/collections/full-sleeve', element: <Navigate to="/shop" replace /> },
      { path: '/collections/:collectionSlug', element: <ShopPage /> },
      { path: '/search', element: <ShopPage /> },
      { path: '/product/:slug', element: <ProductPage /> },
      { path: '/about', element: <AboutPage /> },
      { path: '/contact', element: <ContactPage /> },
      { path: '/faq', element: <FAQPage /> },
      { path: '/shipping-returns', element: <ShippingReturnsPage /> },
      { path: '/size-guide', element: <SizeGuidePage /> },
      { path: '/privacy', element: <PrivacyPage /> },
      { path: '/terms', element: <TermsPage /> },
      { path: '/cart', element: <CartPage /> },
      { path: '/checkout', element: <CheckoutPage /> },
      { path: '/wishlist', element: <WishlistPage /> },
      { path: '/login', element: <LoginPage /> },
      { path: '/signup', element: <SignupPage /> },
      {
        path: '/account',
        element: <AccountPage />,
        children: [
          { path: 'orders', element: <AccountOrdersPage /> },
          { path: 'orders/:id', element: <AccountOrderDetailPage /> },
          { path: 'addresses', element: <AccountAddressesPage /> },
        ],
      },
      { path: '/track-order', element: <TrackOrderPage /> },
      { path: '/order-confirmation/:orderId', element: <OrderConfirmationPage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
    { initialEntries: [initialEntry] },
  );

  return render(
    <HelmetProvider>
      <RouterProvider router={router} />
    </HelmetProvider>,
  );
}

describe('Group 2 — Route SEO metadata, canonical URLs, social images, and noindex rules', () => {
  beforeEach(() => {
    useAuthStore.setState({
      isAuthenticated: true,
      user: {
        id: 'u-1',
        name: 'Aarav Test',
        email: 'aarav@example.com',
        savedAddresses: [],
      },
    });
  });

  it('public policy and category pages have canonical links and no noindex directive', async () => {
    for (const [routePath, expectedCanonical] of [
      ['/', 'https://ateevibes.com/'],
      ['/shop/jacquard', 'https://ateevibes.com/shop/jacquard'],
      ['/shipping-returns', 'https://ateevibes.com/shipping-returns'],
      ['/privacy', 'https://ateevibes.com/privacy'],
      ['/terms', 'https://ateevibes.com/terms'],
      ['/faq', 'https://ateevibes.com/faq'],
      ['/about', 'https://ateevibes.com/about'],
      ['/size-guide', 'https://ateevibes.com/size-guide'],
      ['/contact', 'https://ateevibes.com/contact'],
    ] as const) {
      const { unmount } = renderRoute(routePath);

      await waitFor(() => {
        expect(document.querySelector('link[rel="canonical"]')?.getAttribute('href')).toBe(
          expectedCanonical,
        );
      });

      const robotsMeta = document.querySelector('meta[name="robots"]');
      expect(robotsMeta).toBeNull();
      unmount();
    }
  });

  it('private, account, search, confirmation, and 404 routes are marked noindex,nofollow with clean canonicals', async () => {
    for (const [routePath, expectedCanonical] of [
      ['/cart', 'https://ateevibes.com/cart'],
      ['/wishlist', 'https://ateevibes.com/wishlist'],
      ['/login', 'https://ateevibes.com/login'],
      ['/signup', 'https://ateevibes.com/signup'],
      ['/account', 'https://ateevibes.com/account'],
      ['/account/orders', 'https://ateevibes.com/account/orders'],
      ['/account/orders/ATV-PRIVATE-999', 'https://ateevibes.com/account/orders'],
      ['/account/addresses', 'https://ateevibes.com/account/addresses'],
      ['/track-order', 'https://ateevibes.com/track-order'],
      ['/order-confirmation/ATV-SECRET-777', 'https://ateevibes.com/order-confirmation'],
      ['/search?q=jacquard', 'https://ateevibes.com/search'],
      ['/does-not-exist-anywhere', 'https://ateevibes.com/404'],
    ] as const) {
      const { unmount } = renderRoute(routePath);

      await waitFor(() => {
        expect(document.querySelector('meta[name="robots"]')?.getAttribute('content')).toBe(
          'noindex,nofollow',
        );
      });

      const canonical = document.querySelector('link[rel="canonical"]')?.getAttribute('href');
      expect(canonical).toBe(expectedCanonical);
      expect(canonical).not.toContain('ATV-PRIVATE-999');
      expect(canonical).not.toContain('ATV-SECRET-777');
      expect(canonical).not.toContain('?q=');
      expect(document.title).not.toContain('ATV-SECRET-777');
      unmount();
    }
  });

  it('product social images are absolute 1200w WebP/PNG URLs and never SVG fallbacks', async () => {
    const { unmount } = renderRoute('/product/premium-matty-round-neck');

    await waitFor(() => {
      const ogImage = document.querySelector('meta[property="og:image"]')?.getAttribute('content');
      expect(ogImage).toMatch(/^https:\/\/ateevibes\.com\/products\/.*-1200\.webp$/);
      expect(ogImage).not.toMatch(/\.svg/i);
    });

    const twitterImage = document.querySelector('meta[name="twitter:image"]')?.getAttribute('content');
    expect(twitterImage).toMatch(/^https:\/\/ateevibes\.com\/products\/.*-1200\.webp$/);

    expect(resolveSocialImage('/brand/tshirt-silhouette.svg')).toBe(
      'https://ateevibes.com/brand/og-image.png',
    );
    expect(resolveSocialImage(null)).toBe('https://ateevibes.com/brand/og-image.png');
    unmount();
  });

  it('emits per-route twitter:url and OG image dimensions that match the resolved image', async () => {
    const { unmount } = renderRoute('/product/premium-matty-round-neck');

    await waitFor(() => {
      expect(document.querySelector('meta[name="twitter:url"]')?.getAttribute('content')).toBe(
        'https://ateevibes.com/product/premium-matty-round-neck',
      );
    });
    expect(document.querySelector('meta[property="og:image:width"]')?.getAttribute('content')).toBe(
      '1200',
    );
    expect(
      document.querySelector('meta[property="og:image:height"]')?.getAttribute('content'),
    ).toBe('1500');
    expect(document.querySelector('meta[property="og:image:alt"]')?.getAttribute('content')).toBe(
      document.title,
    );
    unmount();

    const fallback = renderRoute('/about');
    await waitFor(() => {
      expect(document.querySelector('meta[name="twitter:url"]')?.getAttribute('content')).toBe(
        'https://ateevibes.com/about',
      );
    });
    expect(document.querySelector('meta[property="og:image:width"]')?.getAttribute('content')).toBe(
      '1200',
    );
    expect(
      document.querySelector('meta[property="og:image:height"]')?.getAttribute('content'),
    ).toBe('630');
    fallback.unmount();
  });
});
