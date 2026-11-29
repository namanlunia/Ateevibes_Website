import React, { useState, useEffect, useRef } from 'react';
import { useParams, Link, useNavigate, Navigate, useSearchParams } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Helmet } from 'react-helmet-async';
import {
  Heart,
  Share2,
  Star,
  ShoppingBag,
  Zap,
  Check,
  ChevronRight,
  Sparkles,
  Maximize2,
  ChevronDown,
  ShieldCheck,
  Bell,
  CheckCircle2,
  Wind,
  Feather,
  Activity,
  Droplets,
  ArrowRight,
} from 'lucide-react';
import { PRODUCTS, OLD_SLUG_MAP } from '../data/products';
import { REVIEWS_DATA } from '../data/reviews';
import { Product, Variant, SizeType } from '../types';
import { formatPrice } from '../lib/format';
import { POLICY_BULLETS } from '../config/policyCopy';
import { getProductSrcSet, PRODUCT_IMAGE_SIZES } from '../lib/images';
import { generateProductJsonLd, generateBreadcrumbJsonLd } from '../lib/seo';
import { useCartStore } from '../store/cartStore';
import { useWishlistStore } from '../store/wishlistStore';
import { useUIStore } from '../store/uiStore';
import { useRecentlyViewedStore } from '../store/recentlyViewedStore';
import { productService } from '../services/productService';
import { ProductCard } from '../components/product/ProductCard';
import { ColourSwatch } from '../components/product/ColourSwatch';
import { SizeGuideModal } from '../components/product/SizeGuideModal';
import { PincodeChecker } from '../components/product/PincodeChecker';
import { ProductLightbox } from '../components/product/ProductLightbox';
import { ReviewModal } from '../components/product/ReviewModal';
import { StickyMobileBar } from '../components/product/StickyMobileBar';
import { NotFoundPage } from './NotFoundPage';
import { siteConfig } from '../config/site';
import { commerceConfig } from '../config/commerce';
import { useFocusTrap } from '../hooks/useFocusTrap';

export const ProductPage: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const colourParam = searchParams.get('colour');

  const product = PRODUCTS.find((p) => p.slug === (slug && OLD_SLUG_MAP[slug] ? OLD_SLUG_MAP[slug] : slug));

  const getInitialVariant = (): Variant | null => {
    if (!product) return null;
    if (colourParam) {
      const matched = product.variants.find(
        (v) => v.colourSlug.toLowerCase() === colourParam.toLowerCase()
      );
      if (matched) return matched;
    }
    return product.variants[0] || null;
  };

  const [selectedVariant, setSelectedVariant] = useState<Variant | null>(getInitialVariant);
  const [selectedSize, setSelectedSize] = useState<SizeType | string>(() => product?.sizes[0] || 'M');
  const [sizeClearedNote, setSizeClearedNote] = useState<string | null>(null);
  const [qty, setQty] = useState(1);
  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [isLightboxOpen, setIsLightboxOpen] = useState(false);
  const [isSizeGuideOpen, setIsSizeGuideOpen] = useState(false);
  const [isReviewModalOpen, setIsReviewModalOpen] = useState(false);
  const [notifyModalOpen, setNotifyModalOpen] = useState(false);
  const [notifyEmail, setNotifyEmail] = useState('');
  const [notifySuccess, setNotifySuccess] = useState(false);
  const notifyModalRef = useFocusTrap<HTMLDivElement>(notifyModalOpen);

  useEffect(() => {
    if (!notifyModalOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setNotifyModalOpen(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [notifyModalOpen]);
  const [isMobileBarVisible, setIsMobileBarVisible] = useState(false);

  // Recommendations
  const [relatedProducts, setRelatedProducts] = useState<Product[]>([]);
  const [completeSetProducts, setCompleteSetProducts] = useState<Product[]>([]);

  // Accordion state
  const [accordions, setAccordions] = useState({
    description: true,
    fabric: false,
    shipping: false,
    sizeFit: false,
  });

  const mainCtaRef = useRef<HTMLButtonElement>(null);

  // Stores
  const addItem = useCartStore((state) => state.addItem);
  const openCart = useUIStore((state) => state.openCart);
  const addToast = useUIStore((state) => state.addToast);
  const toggleWishlist = useWishlistStore((state) => state.toggleItem);
  const isInWishlist = useWishlistStore((state) =>
    Boolean(product && state.items.some((p) => p.id === product.id))
  );
  const addRecentlyViewed = useRecentlyViewedStore((state) => state.addProduct);
  const allRecentlyViewed = useRecentlyViewedStore((state) => state.items);
  const recentlyViewed = React.useMemo(
    () => (product ? allRecentlyViewed.filter((p) => p.id !== product.id).slice(0, 4) : []),
    [allRecentlyViewed, product?.id]
  );

  const lastTrackedProductIdRef = useRef<string | null>(null);
  const isMountedRef = useRef(true);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  // Initialize product state & recently viewed
  useEffect(() => {
    let isActive = true;
    if (product) {
      const matched = colourParam
        ? product.variants.find((v) => v.colourSlug.toLowerCase() === colourParam.toLowerCase()) || product.variants[0]
        : product.variants[0];
      setSelectedVariant(matched || null);
      setSelectedSize(product.sizes[0] || 'M');
      setSizeClearedNote(null);
      setQty(1);
      setActiveImageIdx(0);

      if (lastTrackedProductIdRef.current !== product.id) {
        lastTrackedProductIdRef.current = product.id;
        addRecentlyViewed(product);
      }

      void productService.getRelated(product.id, 4).then((related) => {
        if (isActive) setRelatedProducts(related);
      });
      const activeColour = matched?.colourName || product.variants[0]?.colourName;
      if (activeColour) {
        void productService
          .getComplementarySet(product.id, activeColour, 4)
          .then((completeSet) => {
            if (isActive) setCompleteSetProducts(completeSet);
          });
      }
    }
    return () => {
      isActive = false;
    };
  }, [product?.id, slug, colourParam]);

  const handleSelectVariant = (v: Variant) => {
    setSelectedVariant(v);
    setActiveImageIdx(0);

    if (selectedSize) {
      const stock = v.stockBySize?.[selectedSize as SizeType] ?? 10;
      if (stock <= 0) {
        const cleared = selectedSize;
        setSelectedSize('');
        setSizeClearedNote(`Size ${cleared} is sold out in ${v.colourName}. Please choose another size.`);
      } else {
        setSizeClearedNote(null);
      }
    }

    if (product) {
      void productService
        .getComplementarySet(product.id, v.colourName, 4)
        .then((completeSet) => {
          if (isMountedRef.current) setCompleteSetProducts(completeSet);
        });
    }
  };

  // Observer for sticky mobile CTA bar
  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        setIsMobileBarVisible(!entry.isIntersecting);
      },
      { threshold: 0.1 }
    );

    if (mainCtaRef.current) {
      observer.observe(mainCtaRef.current);
    }

    return () => observer.disconnect();
  }, [product]);

  // Redirect legacy slugs with style numbers to clean new slugs
  if (slug && OLD_SLUG_MAP[slug]) {
    return <Navigate to={`/product/${OLD_SLUG_MAP[slug]}`} replace />;
  }

  if (!product || !selectedVariant) {
    return <NotFoundPage />;
  }

  const isComingSoon = product.status === 'coming-soon';
  const availableStock = selectedSize && selectedVariant.stockBySize?.[selectedSize] !== undefined
    ? selectedVariant.stockBySize[selectedSize]
    : (selectedSize ? 10 : 0);
  const isOutOfStock = !selectedSize || availableStock <= 0;

  // Active gallery photos (never render catalog posters with style numbers printed)
  const currentPhotos =
    selectedVariant.images?.length > 0
      ? selectedVariant.images
      : ['/brand/tshirt-silhouette.svg'];

  const activeMainImage = currentPhotos[activeImageIdx] || currentPhotos[0];

  // Cart actions
  const handleAddToCart = () => {
    if (isComingSoon || isOutOfStock) return;

    addItem({
      product,
      variant: selectedVariant,
      size: selectedSize,
      qty,
    });

    addToast({
      type: 'success',
      message: 'Added to your bag. Looking good.',
      actionLabel: 'View Bag',
      onAction: () => openCart(),
    });
  };

  const handleBuyNow = () => {
    if (isComingSoon || isOutOfStock) return;

    addItem({
      product,
      variant: selectedVariant,
      size: selectedSize,
      qty,
    });

    navigate('/checkout');
  };

  const handleShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: product.name,
          text: `Check out ${product.name} on Ateevibes!`,
          url: window.location.href,
        });
      } catch {
        // user cancelled
      }
    } else {
      navigator.clipboard.writeText(window.location.href);
      addToast({
        type: 'info',
        message: 'Product link copied to clipboard!',
        duration: 3000,
      });
    }
  };

  const handleNotifySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!notifyEmail.trim()) return;
    setNotifySuccess(true);
    addToast({
      type: 'info',
      message: `Drop alert subscriptions are opening soon — check back for updates on ${product?.name || 'this drop'}.`,
    });
  };

  // Product reviews (genuine customer feedback only)
  const productReviews = REVIEWS_DATA.filter((r) => r.productId === product.id && !r.isSample);

  // Icon mapping for highlights
  const getHighlightIcon = (text: string) => {
    const lower = text.toLowerCase();
    if (lower.includes('breathable')) return <Wind className="w-4 h-4 text-accent-700" />;
    if (lower.includes('lightweight')) return <Feather className="w-4 h-4 text-accent-700" />;
    if (lower.includes('stretch')) return <Activity className="w-4 h-4 text-accent-700" />;
    if (lower.includes('durable') || lower.includes('retention')) return <ShieldCheck className="w-4 h-4 text-accent-700" />;
    if (lower.includes('moisture')) return <Droplets className="w-4 h-4 text-accent-700" />;
    return <Sparkles className="w-4 h-4 text-accent-700" />;
  };

  return (
    <>
      <Helmet>
        <title>{`${product.name} | ${siteConfig.name}`}</title>
        <meta name="description" content={product.description} />
        <link rel="canonical" href={`${siteConfig.url}/product/${product.slug}`} />
        <meta property="og:type" content="product" />
        <meta property="og:url" content={`${siteConfig.url}/product/${product.slug}`} />
        <meta property="og:title" content={`${product.name} | ${siteConfig.name}`} />
        <meta property="og:description" content={product.description} />
        <meta property="og:image" content={selectedVariant.images[0] || '/brand/tshirt-silhouette.svg'} />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content={`${product.name} | ${siteConfig.name}`} />
        <meta name="twitter:description" content={product.description} />
        <meta name="twitter:image" content={selectedVariant.images[0] || '/brand/tshirt-silhouette.svg'} />
        <script type="application/ld+json">
          {JSON.stringify(generateProductJsonLd(product))}
        </script>
        <script type="application/ld+json">
          {JSON.stringify(
            generateBreadcrumbJsonLd([
              { name: 'Home', url: '/' },
              { name: 'Shop', url: '/shop' },
              { name: product.categoryName, url: `/shop/${product.category}` },
              { name: product.name, url: `/product/${product.slug}` },
            ])
          )}
        </script>
      </Helmet>

      <div className="py-6 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto w-full">
        {/* Breadcrumb */}
        <nav aria-label="Breadcrumb" className="mb-6 flex items-center gap-1.5 text-xs text-ink-600 flex-wrap">
          <Link to="/" className="hover:text-ink-900 transition-colors">Home</Link>
          <ChevronRight className="w-3.5 h-3.5" />
          <Link to="/shop" className="hover:text-ink-900 transition-colors">Shop</Link>
          <ChevronRight className="w-3.5 h-3.5" />
          <Link to={`/shop/${product.category}`} className="hover:text-ink-900 transition-colors">
            {product.categoryName}
          </Link>
          <ChevronRight className="w-3.5 h-3.5" />
          <span className="font-semibold text-ink-900 line-clamp-1">{product.name}</span>
        </nav>

        {/* Main Product Layout: 2 Columns */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-14 items-start">
          {/* LEFT: Image Gallery (Sticky Desktop) */}
          <div className="lg:col-span-7 space-y-4 lg:sticky lg:top-24">
            {/* Gallery Top Bar (Zoom trigger) */}
            <div className="flex items-center justify-end pb-1">
              <button
                onClick={() => setIsLightboxOpen(true)}
                aria-label="Expand image fullscreen"
                className="p-2 rounded-full bg-white border border-sandstone text-obsidian hover:border-gold/60 transition-colors flex items-center gap-1.5 text-xs font-semibold shadow-subtle"
              >
                <Maximize2 className="w-3.5 h-3.5 text-gold" />
                <span className="hidden sm:inline">Zoom</span>
              </button>
            </div>

            {/* Main Image Frame with hover zoom */}
            <div
              onClick={() => setIsLightboxOpen(true)}
              className="relative aspect-[4/5] rounded-2xl overflow-hidden bg-white border border-sandstone shadow-luxury group cursor-zoom-in"
            >
              <motion.img
                key={`${selectedVariant.id}-${activeImageIdx}`}
                src={activeMainImage}
                srcSet={getProductSrcSet(activeMainImage)}
                sizes={PRODUCT_IMAGE_SIZES}
                alt={`${product.name} view`}
                onError={(e) => {
                  e.currentTarget.srcset = '';
                  e.currentTarget.src = '/brand/tshirt-silhouette.svg';
                }}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
              />

              {/* Badges */}
              <div className="absolute top-4 right-4 flex flex-col gap-1.5 items-end">
                {isComingSoon && (
                  <span className="px-3 py-1 rounded-full text-[10px] font-semibold bg-obsidian text-warm-ivory border border-gold/30 uppercase tracking-[0.2em]">
                    Coming Soon
                  </span>
                )}
                {!isComingSoon && product.badges.includes('Best Seller') && (
                  <span className="px-3 py-1 rounded-full text-[10px] font-semibold bg-obsidian text-gold border border-gold/40 uppercase tracking-[0.2em] shadow-sm">
                    Best Seller
                  </span>
                )}
                {!isComingSoon && product.badges.includes('New') && (
                  <span className="px-3 py-1 rounded-full text-[10px] font-semibold bg-warm-ivory text-obsidian border border-sandstone uppercase tracking-[0.2em] shadow-sm">
                    New Drop
                  </span>
                )}
              </div>
            </div>

            {/* Thumbnail Rail */}
            {currentPhotos.length > 1 && (
              <div className="flex gap-3 overflow-x-auto pb-2 pt-1 no-scrollbar">
                {currentPhotos.map((img, idx) => (
                  <button
                    key={idx}
                    onClick={() => setActiveImageIdx(idx)}
                    className={`relative w-16 sm:w-20 aspect-[4/5] rounded-xl overflow-hidden border-2 transition-all shrink-0 ${
                      activeImageIdx === idx
                        ? 'border-obsidian ring-2 ring-gold/40 scale-105 shadow-sm'
                        : 'border-sandstone opacity-70 hover:opacity-100'
                    }`}
                  >
                    <img
                      src={img}
                      srcSet={getProductSrcSet(img)}
                      sizes="80px"
                      alt="thumbnail"
                      onError={(e) => {
                        e.currentTarget.srcset = '';
                        e.currentTarget.src = '/brand/placeholder.svg';
                      }}
                      className="w-full h-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* RIGHT: Product Details Column */}
          <div className="lg:col-span-5 space-y-6">
            {/* Header info */}
            <div className="space-y-3">
              <div className="flex items-center justify-between text-xs text-ink-600">
                <span className="font-semibold text-gold uppercase tracking-[0.2em] text-[11px]">
                  {product.categoryName} • {product.subCategoryName}
                </span>

                <div className="flex items-center gap-2">
                  <button
                    onClick={handleShare}
                    aria-label="Share product"
                    className="p-1.5 rounded-full hover:bg-black/5 text-ink-700 hover:text-obsidian"
                  >
                    <Share2 className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => {
                      const added = toggleWishlist(product);
                      addToast({
                        type: 'info',
                        message: added ? 'Saved to your wishlist' : 'Removed from wishlist',
                      });
                    }}
                    aria-label={isInWishlist ? 'Remove from wishlist' : 'Add to wishlist'}
                    className="p-1.5 rounded-full hover:bg-black/5 text-ink-700 hover:text-obsidian"
                  >
                    <Heart
                      className={`w-4 h-4 ${
                        isInWishlist ? 'fill-gold text-gold' : 'text-obsidian'
                      }`}
                    />
                  </button>
                </div>
              </div>

              <h1 className="font-display text-2xl sm:text-4xl font-normal text-obsidian leading-tight">
                {product.name}
              </h1>

              {/* Rating Review Anchor Link */}
              <div className="flex items-center gap-2 text-xs">
                {product.rating > 0 ? (
                  <a
                    href="#reviews-section"
                    className="flex items-center gap-1.5 font-medium text-ink-700 hover:text-gold transition-colors"
                  >
                    <div className="flex items-center gap-0.5">
                      {[1, 2, 3, 4, 5].map((s) => (
                        <Star
                          key={s}
                          className={`w-3.5 h-3.5 ${
                            s <= Math.round(product.rating)
                              ? 'fill-gold text-gold'
                              : 'text-sandstone'
                          }`}
                        />
                      ))}
                    </div>
                    <span className="font-bold text-obsidian">{product.rating.toFixed(1)}</span>
                    <span className="text-ink-600 underline">({product.reviewCount} reviews)</span>
                  </a>
                ) : (
                  <span className="text-ink-600">No reviews yet</span>
                )}
                <span className="text-sandstone">•</span>
                <span className="text-gold font-semibold uppercase tracking-[0.2em] text-[11px]">
                  {product.fabric}
                </span>
              </div>

              {/* Price Row */}
              <div className="flex items-baseline gap-3 pt-1">
                <span className="font-display text-3xl sm:text-4xl font-normal text-obsidian tabular-nums">
                  {formatPrice(product.mrp)}
                </span>
                <span className="text-xs text-ink-600 font-medium">Inclusive of all taxes</span>
              </div>

              <p className="text-xs sm:text-sm text-ink-700 leading-relaxed">
                {product.description}
              </p>
            </div>

            {/* Colour Selector */}
            <div className="space-y-3 pt-2 border-t border-sandstone">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-obsidian uppercase tracking-wider">Colourway</span>
                <span className="font-semibold text-gold">{selectedVariant.colourName}</span>
              </div>

              <ColourSwatch
                variants={product.variants}
                selectedVariantId={selectedVariant.id}
                onSelect={handleSelectVariant}
                size="lg"
                showCheckmark={true}
                ringOffsetClass="ring-offset-surface"
              />
            </div>

            {/* Size Selector with Stock Rules */}
            <div className="space-y-3 pt-2 border-t border-sandstone">
              <div className="flex items-center justify-between text-xs">
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-obsidian uppercase tracking-wider">Select Size</span>
                  {selectedSize && availableStock <= 5 && availableStock > 0 && (
                    <span className="text-status-warning font-semibold text-[11px] bg-status-warning/10 px-2 py-0.5 rounded-full">
                      Only {availableStock} left
                    </span>
                  )}
                  {selectedSize && isOutOfStock && (
                    <span className="text-status-error font-semibold text-[11px] bg-status-error/10 px-2 py-0.5 rounded-full">
                      Sold Out
                    </span>
                  )}
                </div>

                <button
                  onClick={() => setIsSizeGuideOpen(true)}
                  className="text-xs font-semibold text-gold hover:text-obsidian underline flex items-center gap-1"
                >
                  Size Guide
                </button>
              </div>

              <div className="grid grid-cols-4 gap-2" role="radiogroup" aria-label="Select size">
                {product.sizes.map((size) => {
                  const stock = selectedVariant.stockBySize?.[size] ?? 10;
                  const outOfStock = stock <= 0;
                  const isSelected = selectedSize === size;

                  return (
                    <button
                      key={size}
                      type="button"
                      role="radio"
                      aria-checked={isSelected}
                      aria-label={`Size ${size}${outOfStock ? ' - Sold out' : ` - ${stock} in stock`}`}
                      disabled={outOfStock}
                      onClick={() => { setSelectedSize(size); setSizeClearedNote(null); }}
                      className={`relative py-3 rounded-xl text-xs font-bold flex flex-col items-center justify-center transition-[background-color,color,border-color] duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-gold focus-visible:ring-offset-2 ${
                        isSelected
                          ? 'bg-chip-active-bg text-chip-active-text border-[1.5px] border-chip-active-border shadow-sm'
                          : outOfStock
                          ? 'bg-sandstone/20 text-ink-400 line-through border border-transparent cursor-not-allowed opacity-60'
                          : 'bg-chip-inactive-bg text-chip-inactive-text border border-chip-inactive-border hover:border-gold/50 shadow-subtle'
                      }`}
                    >
                      {isSelected && (
                        <Check className="absolute top-1.5 right-1.5 w-3 h-3 text-gold" strokeWidth={2.5} />
                      )}
                      <span className={`text-sm ${isSelected ? 'text-chip-active-text' : outOfStock ? 'text-ink-400' : 'text-chip-inactive-text'}`}>{size}</span>
                      <span className={`text-[10px] font-normal ${isSelected ? 'text-chip-active-stock' : outOfStock ? 'text-ink-400' : 'text-chip-inactive-stock'}`}>
                        {outOfStock ? 'Sold out' : `${stock} in stock`}
                      </span>
                    </button>
                  );
                })}
              </div>
              {sizeClearedNote && (
                <p className="text-xs text-status-warning font-medium mt-1.5" role="alert">
                  {sizeClearedNote}
                </p>
              )}
            </div>

            {/* Quantity Stepper & Add to Bag / Buy Now / Coming Soon */}
            <div className="space-y-3 pt-2">
              {!isComingSoon ? (
                <>
                  <div className="flex items-center gap-3">
                    {/* Stepper */}
                    <div className="flex items-center border border-sandstone rounded-full bg-white p-1 shadow-subtle">
                      <button
                        onClick={() => setQty(Math.max(1, qty - 1))}
                        disabled={qty <= 1}
                        className="w-8 h-8 rounded-full hover:bg-warm-ivory flex items-center justify-center text-obsidian text-sm font-bold disabled:opacity-30"
                      >
                        -
                      </button>
                      <span className="w-10 text-center text-sm font-bold text-obsidian tabular-nums">
                        {qty}
                      </span>
                      <button
                        onClick={() => setQty(Math.min(availableStock, qty + 1))}
                        disabled={qty >= availableStock}
                        className="w-8 h-8 rounded-full hover:bg-warm-ivory flex items-center justify-center text-obsidian text-sm font-bold disabled:opacity-30"
                      >
                        +
                      </button>
                    </div>

                    {/* Add to Cart */}
                    <button
                      ref={mainCtaRef}
                      onClick={handleAddToCart}
                      disabled={isOutOfStock}
                      className="flex-1 btn-primary py-3.5 px-6 text-xs sm:text-sm font-bold uppercase tracking-wider flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed shadow-luxury"
                    >
                      <ShoppingBag className="w-4 h-4 text-gold" />
                      <span>{!selectedSize ? 'Select a Size' : isOutOfStock ? 'Sold Out' : `Add to Bag • ${formatPrice(product.mrp * qty)}`}</span>
                    </button>
                  </div>

                  {/* Buy Now Button */}
                  <button
                    onClick={handleBuyNow}
                    disabled={isOutOfStock}
                    className="w-full btn-secondary py-3 text-xs sm:text-sm font-bold uppercase tracking-wider flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed bg-white"
                  >
                    <Zap className="w-4 h-4 text-gold fill-gold" />
                    <span>Buy It Now</span>
                  </button>
                </>
              ) : (
                /* Coming Soon Notify Me */
                <div className="space-y-3">
                  <button
                    disabled
                    className="w-full py-3.5 rounded-full bg-sandstone/30 text-ink-600 font-bold text-xs uppercase tracking-wider cursor-not-allowed"
                  >
                    Coming Soon — Not Yet Available
                  </button>
                  <button
                    onClick={() => setNotifyModalOpen(true)}
                    className="w-full btn-primary py-3 text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2"
                  >
                    <Bell className="w-4 h-4 text-gold" />
                    <span>Notify Me When In Stock</span>
                  </button>
                </div>
              )}
            </div>

            {/* Pincode Estimator */}
            <PincodeChecker />

            {/* Highlights Icon Chips Row */}
            {product.highlights.length > 0 && (
              <div className="space-y-2 pt-2 border-t border-sandstone">
                <span className="text-xs font-semibold text-obsidian uppercase tracking-wider">
                  Product Highlights
                </span>
                <div className="flex flex-wrap gap-2">
                  {product.highlights.map((h, i) => (
                    <span
                      key={i}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white border border-sandstone text-xs font-medium text-obsidian shadow-subtle"
                    >
                      {getHighlightIcon(h)}
                      <span>{h}</span>
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Accordions (Description, Fabric & Care, Shipping, Size & Fit) */}
            <div className="border-t border-sandstone divide-y divide-sandstone/60 text-xs sm:text-sm">
              {/* Description */}
              <div className="py-3.5">
                <button
                  onClick={() => setAccordions((a) => ({ ...a, description: !a.description }))}
                  className="w-full flex items-center justify-between font-semibold text-obsidian uppercase tracking-wider text-xs text-left"
                >
                  <span>Description & Details</span>
                  <ChevronDown
                    className={`w-4 h-4 transition-transform duration-200 text-gold ${
                      accordions.description ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                {accordions.description && (
                  <p className="mt-2 text-ink-600 text-xs sm:text-sm leading-relaxed">
                    {product.description}
                  </p>
                )}
              </div>

              {/* Fabric & Care */}
              <div className="py-3.5">
                <button
                  onClick={() => setAccordions((a) => ({ ...a, fabric: !a.fabric }))}
                  className="w-full flex items-center justify-between font-semibold text-obsidian uppercase tracking-wider text-xs text-left"
                >
                  <span>Fabric & Care</span>
                  <ChevronDown
                    className={`w-4 h-4 transition-transform duration-200 text-gold ${
                      accordions.fabric ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                {accordions.fabric && (
                  <div className="mt-2 space-y-2 text-xs text-ink-600">
                    <p><strong className="text-obsidian">Fabric Knit:</strong> {product.fabric}</p>
                    <p><strong className="text-obsidian">Composition:</strong> to be confirmed on physical care label</p>
                    <p><strong className="text-obsidian">Wash Care:</strong> Machine wash cold with like colours. Do not bleach. Tumble dry low or dry flat in shade. Iron inside out on low heat.</p>
                  </div>
                )}
              </div>

              {/* Shipping & Returns Policy */}
              <div className="py-3.5">
                <button
                  onClick={() => setAccordions((a) => ({ ...a, shipping: !a.shipping }))}
                  className="w-full flex items-center justify-between font-semibold text-obsidian uppercase tracking-wider text-xs text-left"
                >
                  <span>Shipping & Returns</span>
                  <ChevronDown
                    className={`w-4 h-4 transition-transform duration-200 text-gold ${
                      accordions.shipping ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                {accordions.shipping && (
                  <div className="mt-2 space-y-2.5 text-xs text-ink-600">
                    <div className="space-y-1">
                      <p className="font-semibold text-obsidian">Shipping Information:</p>
                      <p>• Free standard delivery on all orders over {formatPrice(commerceConfig.FREE_SHIPPING_THRESHOLD)} (otherwise flat {formatPrice(commerceConfig.SHIPPING_FLAT)}).</p>
                      <p>• Dispatched within 24 to 48 hours directly from the Ateevibes Mumbai hub.</p>
                      <p>• Estimated delivery time: {commerceConfig.DELIVERY_ESTIMATE_DAYS} via Express Air courier networks.</p>
                      <p>• Cash on Delivery (COD) available across 25,000+ PIN codes with flat {formatPrice(commerceConfig.COD_FEE)} fee.</p>
                    </div>
                    <div className="space-y-1.5 pt-2 border-t border-sandstone/60">
                      <p className="font-semibold text-obsidian">Returns & Exchanges Policy:</p>
                      <ul className="space-y-1 pl-3.5 list-disc">
                        {POLICY_BULLETS.map((bullet, idx) => (
                          <li key={idx}>{bullet}</li>
                        ))}
                      </ul>
                      <Link
                        to="/shipping-returns"
                        className="text-gold font-semibold underline block pt-1 hover:text-obsidian transition-colors"
                      >
                        View full Returns & Exchanges Policy →
                      </Link>
                    </div>
                  </div>
                )}
              </div>

              {/* Size & Fit */}
              <div className="py-3.5">
                <button
                  onClick={() => setAccordions((a) => ({ ...a, sizeFit: !a.sizeFit }))}
                  className="w-full flex items-center justify-between font-semibold text-obsidian uppercase tracking-wider text-xs text-left"
                >
                  <span>Size & Fit Notes</span>
                  <ChevronDown
                    className={`w-4 h-4 transition-transform duration-200 text-gold ${
                      accordions.sizeFit ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                {accordions.sizeFit && (
                  <div className="mt-2 space-y-1.5 text-xs text-ink-600">
                    <p>• Tailored modern regular fit — neither too snug nor oversized.</p>
                    <p>• Models wear Size M (Chest 40"). Fits true to size.</p>
                    <button
                      onClick={() => setIsSizeGuideOpen(true)}
                      className="text-gold font-semibold underline pt-1 block hover:text-obsidian"
                    >
                      Open Full Size Chart Table
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Complete the Set Cross-Sell */}
        {completeSetProducts.length > 0 && (
          <div className="mt-20 pt-12 border-t border-sandstone space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-[11px] font-semibold uppercase tracking-[0.2em] text-gold">
                  Style Coordination
                </span>
                <h3 className="font-display text-2xl font-normal text-obsidian">
                  Complete the Set in {selectedVariant.colourName}
                </h3>
              </div>
            </div>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
              {completeSetProducts.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          </div>
        )}

        {/* You May Also Like Cross-Sell */}
        {relatedProducts.length > 0 && (
          <div className="mt-16 pt-12 border-t border-sandstone space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-[11px] font-semibold uppercase tracking-[0.2em] text-gold">
                  Recommended For You
                </span>
                <h3 className="font-display text-2xl font-normal text-obsidian">
                  You May Also Like
                </h3>
              </div>
              <Link to={`/shop/${product.category}`} className="text-xs font-semibold tracking-wider uppercase text-obsidian hover:text-gold flex items-center gap-1 transition-colors">
                <span>View category</span>
                <ArrowRight className="w-3.5 h-3.5 text-gold" />
              </Link>
            </div>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
              {relatedProducts.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          </div>
        )}

        {/* Recently Viewed Block */}
        {recentlyViewed.length > 0 && (
          <div className="mt-16 pt-12 border-t border-sandstone space-y-6">
            <h3 className="font-display text-2xl font-normal text-obsidian">
              Recently Viewed
            </h3>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
              {recentlyViewed.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          </div>
        )}

        {/* Reviews Section */}
        <div id="reviews-section" className="mt-20 pt-16 border-t border-sandstone space-y-10">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div>
              <span className="text-[11px] font-semibold uppercase tracking-[0.2em] text-gold">
                Customer Voices
              </span>
              <h3 className="font-display text-3xl font-normal text-obsidian">
                Customer Reviews
              </h3>
            </div>
            <button
              onClick={() => setIsReviewModalOpen(true)}
              className="btn-primary px-6 py-2.5 text-xs font-bold uppercase tracking-wider"
            >
              Write a Review
            </button>
          </div>

          {productReviews.length > 0 ? (
            <div className="space-y-4">
              {productReviews.map((rev) => (
                <div
                  key={rev.id}
                  className="p-6 rounded-2xl bg-white border border-sandstone space-y-2 shadow-subtle"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="flex text-gold">
                        {Array.from({ length: rev.rating }).map((_, i) => (
                          <Star key={i} className="w-3.5 h-3.5 fill-gold text-gold" />
                        ))}
                      </div>
                      <span className="font-semibold text-xs text-obsidian">{rev.userName}</span>
                    </div>
                    <span className="text-[11px] text-ink-600">{rev.date}</span>
                  </div>
                  {rev.title && <h4 className="font-semibold text-sm text-obsidian">{rev.title}</h4>}
                  <p className="text-xs sm:text-sm text-ink-700 leading-relaxed">{rev.comment}</p>
                </div>
              ))}
            </div>
          ) : (
            <div className="bg-warm-ivory/60 rounded-2xl p-8 sm:p-12 border border-sandstone text-center space-y-3 shadow-subtle">
              <p className="font-display text-2xl font-normal text-obsidian">
                Be the First to Review This Garment
              </p>
              <p className="text-xs sm:text-sm text-ink-600 max-w-md mx-auto leading-relaxed">
                We value authentic customer feedback on fabric touch, silhouette, and drape. Share your experience with the community.
              </p>
              <div className="pt-2">
                <button
                  onClick={() => setIsReviewModalOpen(true)}
                  className="btn-primary px-6 py-2.5 text-xs font-bold uppercase tracking-wider inline-flex items-center gap-1.5"
                >
                  <span>Write First Review</span>
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Modals & Overlays */}
        <SizeGuideModal isOpen={isSizeGuideOpen} onClose={() => setIsSizeGuideOpen(false)} />
        <ProductLightbox
          images={currentPhotos}
          initialIndex={activeImageIdx}
          isOpen={isLightboxOpen}
          onClose={() => setIsLightboxOpen(false)}
          title={product.name}
        />
        <ReviewModal
          isOpen={isReviewModalOpen}
          onClose={() => setIsReviewModalOpen(false)}
          productName={product.name}
        />

        {/* Coming Soon Notify Modal */}
        <AnimatePresence>
          {notifyModalOpen && (
            <div
              ref={notifyModalRef}
              role="dialog"
              aria-modal="true"
              aria-label="Be the First to Know"
              className="fixed inset-0 z-[120] flex items-center justify-center p-4 sm:p-6"
            >
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setNotifyModalOpen(false)}
                className="fixed inset-0 bg-ink-900/60 backdrop-blur-md"
              />
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="relative w-full max-w-md bg-surface rounded-3xl p-6 sm:p-8 shadow-2xl border border-border z-10 space-y-4"
              >
                <div className="flex items-center justify-between">
                  <h3 className="font-display text-xl font-bold text-ink-900">Be the First to Know</h3>
                  <button
                    type="button"
                    aria-label="Close drop alert dialog"
                    onClick={() => setNotifyModalOpen(false)}
                    className="p-1 rounded-full text-ink-600 hover:text-ink-900"
                  >
                    ×
                  </button>
                </div>
                <p className="text-xs text-ink-600 leading-relaxed">
                  {product.name} is currently in development. Enter your email and we'll alert you the moment the drop is live.
                </p>

                {notifySuccess ? (
                  <div className="p-3 rounded-2xl bg-brand-green/40 border border-brand-green flex items-center gap-2 text-xs text-ink-900 font-bold">
                    <CheckCircle2 className="w-4 h-4 text-accent-700" />
                    <span>Drop alert subscriptions are opening soon — check back for launch dates.</span>
                  </div>
                ) : (
                  <form onSubmit={handleNotifySubmit} className="pt-1">
                    <div className="flex items-center w-full bg-surface-tint border border-border focus-within:border-ink-900 rounded-full p-1.5 shadow-sm transition-colors">
                      <input
                        type="email"
                        required
                        value={notifyEmail}
                        onChange={(e) => setNotifyEmail(e.target.value)}
                        placeholder="Enter your email address"
                        className="flex-1 min-w-0 bg-transparent pl-4 pr-3 py-2 text-xs sm:text-sm text-ink-900 placeholder:text-ink-600/60 focus:outline-none"
                      />
                      <button
                        type="submit"
                        className="btn-primary shrink-0 px-4 py-2 text-xs font-bold rounded-full whitespace-nowrap"
                      >
                        Notify Me
                      </button>
                    </div>
                  </form>
                )}
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        {/* Sticky Mobile Add-to-Cart Bar */}
        <StickyMobileBar
          product={product}
          selectedVariant={selectedVariant}
          selectedSize={selectedSize}
          isVisible={isMobileBarVisible && !isComingSoon}
          onAddToCart={handleAddToCart}
          disabled={isOutOfStock}
        />
      </div>
    </>
  );
};
