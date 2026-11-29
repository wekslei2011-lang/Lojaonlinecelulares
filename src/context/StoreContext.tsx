import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  DEFAULT_BANNERS,
  DEFAULT_CATEGORIES,
  DEFAULT_GENERAL_SETTINGS,
  DEFAULT_PRODUCTS,
  DEFAULT_REVIEWS,
  DEFAULT_VISUAL_SETTINGS,
  DEFAULT_WHATSAPP_SETTINGS,
} from '../data/defaultStoreData';
import { getEffectivePrice, getRadiusValue, sanitizeMediaUrl } from '../lib/format';
import type {
  Banner,
  CartItem,
  Category,
  GeneralSettings,
  Product,
  Review,
  StoreBootstrapResponse,
  VisualSettings,
  WhatsAppSettings,
} from '../types/store';

interface ToastState {
  id: number;
  message: string;
  type: 'success' | 'error' | 'info';
}

interface StoreContextValue {
  loading: boolean;
  supabaseConfigured: boolean;
  products: Product[];
  categories: Category[];
  banners: Banner[];
  reviews: Review[];
  visualSettings: VisualSettings;
  whatsappSettings: WhatsAppSettings;
  generalSettings: GeneralSettings;
  cart: CartItem[];
  cartCount: number;
  cartTotal: number;
  isCartOpen: boolean;
  setIsCartOpen: (open: boolean) => void;
  addToCart: (product: Product, selectedColor?: string, selectedModel?: string, quantity?: number) => void;
  updateCartQuantity: (key: string, quantity: number) => void;
  removeFromCart: (key: string) => void;
  clearCart: () => void;
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  selectedCategorySlug: string;
  setSelectedCategorySlug: (slug: string) => void;
  selectedBrand: string;
  setSelectedBrand: (brand: string) => void;
  priceMax: number | null;
  setPriceMax: (val: number | null) => void;
  onlyDeals: boolean;
  setOnlyDeals: (val: boolean) => void;
  sortBy: 'featured' | 'price_asc' | 'price_desc' | 'rating';
  setSortBy: (val: 'featured' | 'price_asc' | 'price_desc' | 'rating') => void;
  activeProductSlug: string | null;
  openProduct: (slug: string) => void;
  closeProduct: () => void;
  trackEvent: (eventType: 'product_view' | 'whatsapp_click' | 'page_view', productId?: string, source?: string) => void;
  reloadStore: () => Promise<void>;
  toast: (message: string, type?: 'success' | 'error' | 'info') => void;
  toasts: ToastState[];
  previewVisualOverride: VisualSettings | null;
  setPreviewVisualOverride: (v: VisualSettings | null) => void;
}

const StoreContext = createContext<StoreContextValue | null>(null);

const CART_STORAGE_KEY = 'volthub_cart_v1';

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [loading, setLoading] = useState(true);
  const [supabaseConfigured, setSupabaseConfigured] = useState(false);
  const [products, setProducts] = useState<Product[]>(DEFAULT_PRODUCTS);
  const [categories, setCategories] = useState<Category[]>(DEFAULT_CATEGORIES);
  const [banners, setBanners] = useState<Banner[]>(DEFAULT_BANNERS);
  const [reviews, setReviews] = useState<Review[]>(DEFAULT_REVIEWS.filter((r) => r.status === 'approved'));
  const [visualSettings, setVisualSettings] = useState<VisualSettings>(DEFAULT_VISUAL_SETTINGS);
  const [previewVisualOverride, setPreviewVisualOverride] = useState<VisualSettings | null>(null);
  const [whatsappSettings, setWhatsappSettings] = useState<WhatsAppSettings>(DEFAULT_WHATSAPP_SETTINGS);
  const [generalSettings, setGeneralSettings] = useState<GeneralSettings>(DEFAULT_GENERAL_SETTINGS);

  const [cart, setCart] = useState<CartItem[]>(() => {
    try {
      const saved = localStorage.getItem(CART_STORAGE_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategorySlug, setSelectedCategorySlug] = useState<string>('all');
  const [selectedBrand, setSelectedBrand] = useState<string>('all');
  const [priceMax, setPriceMax] = useState<number | null>(null);
  const [onlyDeals, setOnlyDeals] = useState(false);
  const [sortBy, setSortBy] = useState<'featured' | 'price_asc' | 'price_desc' | 'rating'>('featured');
  const [activeProductSlug, setActiveProductSlug] = useState<string | null>(() => {
    if (typeof window !== 'undefined' && window.location.pathname.startsWith('/produto/')) {
      return decodeURIComponent(window.location.pathname.replace('/produto/', '').replace(/\/+$/, ''));
    }
    return null;
  });
  const [toasts, setToasts] = useState<ToastState[]>([]);

  const toast = useCallback((message: string, type: 'success' | 'error' | 'info' = 'success') => {
    const id = Date.now() + Math.floor(Math.random() * 1000);
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  }, []);

  const reloadStore = useCallback(async () => {
    try {
      const res = await fetch('/api/store/bootstrap');
      if (res.ok) {
        const data: StoreBootstrapResponse = await res.json();
        setSupabaseConfigured(Boolean(data.configured));
        if (Array.isArray(data.products) && data.products.length > 0) setProducts(data.products);
        else if (data.configured) setProducts([]);
        if (Array.isArray(data.categories)) setCategories(data.categories);
        if (Array.isArray(data.banners)) setBanners(data.banners);
        if (Array.isArray(data.reviews)) setReviews(data.reviews);
        if (data.visualSettings) setVisualSettings(data.visualSettings);
        if (data.whatsappSettings) setWhatsappSettings(data.whatsappSettings);
        if (data.generalSettings) setGeneralSettings(data.generalSettings);
      }
    } catch (err) {
      console.error('Erro ao carregar dados da loja:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    reloadStore();
  }, [reloadStore]);

  // Persist shopper cart
  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // ignore storage errors
    }
  }, [cart]);

  // Browser back/forward sync for /produto/:slug
  useEffect(() => {
    const onPopState = () => {
      if (window.location.pathname.startsWith('/produto/')) {
        setActiveProductSlug(decodeURIComponent(window.location.pathname.replace('/produto/', '').replace(/\/+$/, '')));
      } else {
        setActiveProductSlug(null);
      }
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const effectiveVisual = previewVisualOverride || visualSettings;

  // Apply dynamic CSS theme tokens, typography, SEO title/meta, and favicon
  useEffect(() => {
    const root = document.documentElement;
    root.style.setProperty('--store-primary', effectiveVisual.primary_color || '#2563EB');
    root.style.setProperty('--store-secondary', effectiveVisual.secondary_color || '#0F172A');
    root.style.setProperty('--store-bg', effectiveVisual.background_color || '#FFFFFF');
    root.style.setProperty('--store-text', effectiveVisual.text_color || '#0F172A');
    root.style.setProperty('--store-button', effectiveVisual.button_color || effectiveVisual.primary_color || '#2563EB');
    root.style.setProperty('--store-radius', getRadiusValue(effectiveVisual.border_radius || 'rounded'));
    root.style.setProperty('--font-display', `'${effectiveVisual.font_display || 'Outfit'}', 'Plus Jakarta Sans', sans-serif`);
    root.style.setProperty('--font-body', `'${effectiveVisual.font_body || 'Plus Jakarta Sans'}', 'DM Sans', sans-serif`);

    if (generalSettings.seo_title) {
      document.title = generalSettings.seo_title;
    }
    const metaDesc = document.querySelector('meta[name="description"]');
    if (metaDesc && generalSettings.seo_description) {
      metaDesc.setAttribute('content', generalSettings.seo_description);
    }
    const fav = sanitizeMediaUrl(effectiveVisual.favicon_url);
    if (fav) {
      let link = document.querySelector<HTMLLinkElement>("link[rel='icon']");
      if (!link) {
        link = document.createElement('link');
        link.rel = 'icon';
        document.head.appendChild(link);
      }
      link.href = fav;
    }
  }, [effectiveVisual, generalSettings]);

  const trackEvent = useCallback(
    (eventType: 'product_view' | 'whatsapp_click' | 'page_view', productId?: string, source = 'storefront') => {
      fetch('/api/analytics/track', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ event_type: eventType, product_id: productId || null, source }),
      }).catch(() => {});
    },
    []
  );

  const openProduct = useCallback(
    (slug: string) => {
      setActiveProductSlug(slug);
      if (typeof window !== 'undefined' && !window.location.pathname.startsWith('/admin')) {
        window.history.pushState({}, '', `/produto/${encodeURIComponent(slug)}`);
      }
      const found = products.find((p) => p.slug === slug);
      if (found) {
        trackEvent('product_view', found.id, 'product_detail');
      }
    },
    [products, trackEvent]
  );

  const closeProduct = useCallback(() => {
    setActiveProductSlug(null);
    if (typeof window !== 'undefined' && window.location.pathname.startsWith('/produto/')) {
      window.history.pushState({}, '', '/');
    }
  }, []);

  const addToCart = useCallback(
    (product: Product, selectedColor?: string, selectedModel?: string, quantity = 1) => {
      if (!product.in_stock || product.stock_quantity <= 0) {
        toast('Este produto está temporariamente esgotado.', 'error');
        return;
      }
      const color = selectedColor || product.color_variations?.[0]?.name || 'Padrão';
      const model = selectedModel || product.model_variations?.[0] || 'Padrão';
      const key = `${product.id}__${color}__${model}`;
      const unitPrice = getEffectivePrice(product.original_price, product.promo_price);

      setCart((prev) => {
        const existing = prev.find((item) => item.key === key);
        if (existing) {
          return prev.map((item) =>
            item.key === key ? { ...item, quantity: Math.min(99, item.quantity + quantity) } : item
          );
        }
        return [
          ...prev,
          {
            key,
            product_id: product.id,
            name: product.name,
            slug: product.slug,
            image: product.images?.[0] || '',
            unit_price: unitPrice,
            original_price: product.original_price,
            selected_color: color,
            selected_model: model,
            quantity,
            whatsapp_custom_number: product.whatsapp_custom_number,
          },
        ];
      });
      toast(`${product.name} adicionado ao carrinho!`, 'success');
    },
    [toast]
  );

  const updateCartQuantity = useCallback((key: string, quantity: number) => {
    if (quantity <= 0) {
      setCart((prev) => prev.filter((item) => item.key !== key));
      return;
    }
    setCart((prev) => prev.map((item) => (item.key === key ? { ...item, quantity: Math.min(99, quantity) } : item)));
  }, []);

  const removeFromCart = useCallback((key: string) => {
    setCart((prev) => prev.filter((item) => item.key !== key));
  }, []);

  const clearCart = useCallback(() => {
    setCart([]);
  }, []);

  const cartCount = useMemo(() => cart.reduce((sum, item) => sum + item.quantity, 0), [cart]);
  const cartTotal = useMemo(() => cart.reduce((sum, item) => sum + item.unit_price * item.quantity, 0), [cart]);

  return (
    <StoreContext.Provider
      value={{
        loading,
        supabaseConfigured,
        products,
        categories,
        banners,
        reviews,
        visualSettings: effectiveVisual,
        whatsappSettings,
        generalSettings,
        cart,
        cartCount,
        cartTotal,
        isCartOpen,
        setIsCartOpen,
        addToCart,
        updateCartQuantity,
        removeFromCart,
        clearCart,
        searchQuery,
        setSearchQuery,
        selectedCategorySlug,
        setSelectedCategorySlug,
        selectedBrand,
        setSelectedBrand,
        priceMax,
        setPriceMax,
        onlyDeals,
        setOnlyDeals,
        sortBy,
        setSortBy,
        activeProductSlug,
        openProduct,
        closeProduct,
        trackEvent,
        reloadStore,
        toast,
        toasts,
        previewVisualOverride,
        setPreviewVisualOverride,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore deve ser usado dentro de StoreProvider');
  return ctx;
}
