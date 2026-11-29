import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  DEFAULT_BANNERS,
  DEFAULT_CATEGORIES,
  DEFAULT_GENERAL_SETTINGS,
  DEFAULT_PRODUCTS,
  DEFAULT_REVIEWS,
  DEFAULT_VISUAL_SETTINGS,
  DEFAULT_WHATSAPP_SETTINGS,
} from '../data/defaultStoreData';
import type {
  AnalyticsSummary,
  AuditLog,
  Banner,
  Category,
  GeneralSettings,
  Product,
  Review,
  StoreBootstrapResponse,
  VisualHistoryEntry,
  VisualSettings,
  WhatsAppSettings,
} from '../types/store';
import { sanitizeMediaUrl, slugify } from './format';
import { db, handleFirestoreError, OperationType } from './firebase';

function toIsoString(value: unknown): string {
  if (value && typeof value === 'object' && 'toDate' in value && typeof (value as any).toDate === 'function') {
    return (value as any).toDate().toISOString();
  }
  if (typeof value === 'string' && value) return value;
  return new Date().toISOString();
}

function generateId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID().replace(/-/g, '')}`;
  }
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

function normalizeCategory(raw: any): Category {
  return {
    id: String(raw.id),
    name: String(raw.name || ''),
    slug: String(raw.slug || ''),
    description: String(raw.description || ''),
    image_url: String(raw.image_url || ''),
    icon_name: String(raw.icon_name || 'Smartphone'),
    accent_bg: String(raw.accent_bg || '#EFF6FF'),
    display_order: Number(raw.display_order || 0),
    is_active: raw.is_active !== false,
    created_at: toIsoString(raw.created_at),
  };
}

function normalizeProduct(raw: any): Product {
  return {
    id: String(raw.id),
    name: String(raw.name || ''),
    slug: String(raw.slug || ''),
    brand: String(raw.brand || 'VoltHub'),
    category_id: raw.category_id ? String(raw.category_id) : null,
    category_name: String(raw.category_name || 'Eletrônicos'),
    short_description: String(raw.short_description || ''),
    description: String(raw.description || ''),
    specs: Array.isArray(raw.specs) ? raw.specs : [],
    images: Array.isArray(raw.images) ? raw.images : [],
    original_price: Number(raw.original_price || 0),
    promo_price: raw.promo_price === null || raw.promo_price === undefined ? null : Number(raw.promo_price),
    stock_quantity: Number(raw.stock_quantity || 0),
    in_stock: Boolean(raw.in_stock),
    color_variations: Array.isArray(raw.color_variations) ? raw.color_variations : [],
    model_variations: Array.isArray(raw.model_variations) ? raw.model_variations : [],
    is_featured: Boolean(raw.is_featured),
    is_published: raw.is_published !== false,
    promo_badge: String(raw.promo_badge || ''),
    whatsapp_custom_number: String(raw.whatsapp_custom_number || ''),
    whatsapp_custom_message: String(raw.whatsapp_custom_message || ''),
    display_order: Number(raw.display_order || 0),
    views_count: Number(raw.views_count || 0),
    whatsapp_clicks_count: Number(raw.whatsapp_clicks_count || 0),
    created_at: toIsoString(raw.created_at),
    updated_at: toIsoString(raw.updated_at),
  };
}

function normalizeBanner(raw: any): Banner {
  return {
    id: String(raw.id),
    kicker: String(raw.kicker || ''),
    title: String(raw.title || ''),
    highlight_text: String(raw.highlight_text || ''),
    subtitle: String(raw.subtitle || ''),
    cta_text: String(raw.cta_text || ''),
    cta_link: String(raw.cta_link || '#produtos'),
    secondary_cta_text: String(raw.secondary_cta_text || ''),
    secondary_cta_link: String(raw.secondary_cta_link || ''),
    discount_badge: String(raw.discount_badge || ''),
    desktop_image_url: String(raw.desktop_image_url || ''),
    mobile_image_url: String(raw.mobile_image_url || ''),
    background_color: String(raw.background_color || '#070B14'),
    text_color: String(raw.text_color || '#FFFFFF'),
    button_color: String(raw.button_color || '#2563EB'),
    text_position: ['left', 'center', 'right'].includes(raw.text_position) ? raw.text_position : 'left',
    display_order: Number(raw.display_order || 0),
    is_active: raw.is_active !== false,
    placement: raw.placement === 'mid_promo' ? 'mid_promo' : 'hero',
    created_at: toIsoString(raw.created_at),
  };
}

function normalizeReview(raw: any): Review {
  return {
    id: String(raw.id),
    product_id: String(raw.product_id || ''),
    customer_name: String(raw.customer_name || ''),
    rating: Number(raw.rating || 5),
    comment: String(raw.comment || ''),
    status: ['pending', 'approved', 'rejected'].includes(raw.status) ? raw.status : 'pending',
    admin_reply: String(raw.admin_reply || ''),
    created_at: toIsoString(raw.created_at),
  };
}

export function sanitizeProductPayload(body: Partial<Product>, existingId: string) {
  const name = String(body.name || '').trim().slice(0, 180);
  const slugInput = String(body.slug || '').trim();
  const slug = slugify(slugInput || name) || `produto-${Date.now()}`;
  const originalPrice = Math.max(0, Number(body.original_price) || 0);
  const rawPromo =
    body.promo_price === null || body.promo_price === undefined || String(body.promo_price) === ''
      ? null
      : Math.max(0, Number(body.promo_price));
  const promoPrice = rawPromo !== null && rawPromo > 0 && rawPromo < originalPrice ? rawPromo : null;
  const stockQuantity = Math.max(0, Math.floor(Number(body.stock_quantity) || 0));
  const inStock = typeof body.in_stock === 'boolean' ? body.in_stock && stockQuantity > 0 : stockQuantity > 0;

  const images = Array.isArray(body.images)
    ? body.images.map((u) => sanitizeMediaUrl(String(u))).filter(Boolean).slice(0, 10)
    : [];

  const specs = Array.isArray(body.specs)
    ? body.specs
        .map((s) => ({
          label: String(s?.label || '').trim().slice(0, 80),
          value: String(s?.value || '').trim().slice(0, 240),
        }))
        .filter((s) => s.label && s.value)
        .slice(0, 25)
    : [];

  const colorVariations = Array.isArray(body.color_variations)
    ? body.color_variations
        .map((c) => ({
          name: String(c?.name || '').trim().slice(0, 60),
          hex: /^#[0-9A-Fa-f]{6}$/.test(String(c?.hex || '')) ? String(c.hex) : '#2563EB',
        }))
        .filter((c) => c.name)
        .slice(0, 15)
    : [];

  const modelVariations = Array.isArray(body.model_variations)
    ? body.model_variations.map((m) => String(m).trim().slice(0, 80)).filter(Boolean).slice(0, 15)
    : [];

  return {
    id: existingId,
    name,
    slug,
    brand: String(body.brand || 'VoltHub').trim().slice(0, 80),
    category_id: body.category_id ? String(body.category_id).slice(0, 128) : null,
    category_name: String(body.category_name || 'Eletrônicos').trim().slice(0, 80),
    short_description: String(body.short_description || '').trim().slice(0, 300),
    description: String(body.description || '').trim().slice(0, 8000),
    specs,
    images,
    original_price: originalPrice,
    promo_price: promoPrice,
    stock_quantity: stockQuantity,
    in_stock: inStock,
    color_variations: colorVariations,
    model_variations: modelVariations,
    is_featured: Boolean(body.is_featured),
    is_published: body.is_published !== false,
    promo_badge: String(body.promo_badge || '').trim().slice(0, 40),
    whatsapp_custom_number: String(body.whatsapp_custom_number || '').replace(/\D/g, '').slice(0, 20),
    whatsapp_custom_message: String(body.whatsapp_custom_message || '').trim().slice(0, 800),
    display_order: Math.max(0, Math.floor(Number(body.display_order) || 0)),
    views_count: Math.max(0, Math.floor(Number(body.views_count) || 0)),
    whatsapp_clicks_count: Math.max(0, Math.floor(Number(body.whatsapp_clicks_count) || 0)),
  };
}

export async function logAdminAudit(
  adminEmail: string,
  action: string,
  entityType: string,
  entityId = '',
  details: Record<string, unknown> = {}
) {
  const logId = generateId('audit');
  const path = `admin_audit_logs/${logId}`;
  try {
    await setDoc(doc(db, 'admin_audit_logs', logId), {
      admin_email: adminEmail.slice(0, 160),
      action: action.slice(0, 60),
      entity_type: entityType.slice(0, 60),
      entity_id: entityId.slice(0, 128),
      details,
      created_at: serverTimestamp(),
    });
  } catch (err) {
    console.error('Falha ao gravar log de auditoria no Firestore:', err, path);
  }
}

export async function ensureFirestoreSeeded(adminEmail: string): Promise<void> {
  const settingsRef = doc(db, 'store_settings', 'published_visual');
  let settingsSnap;
  try {
    settingsSnap = await getDoc(settingsRef);
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, 'store_settings/published_visual');
  }

  if (settingsSnap.exists()) {
    return;
  }

  try {
    const batch = writeBatch(db);

    batch.set(doc(db, 'store_settings', 'published_visual'), {
      id: 'published_visual',
      data: DEFAULT_VISUAL_SETTINGS,
      updated_at: serverTimestamp(),
    });
    batch.set(doc(db, 'store_settings', 'draft_visual'), {
      id: 'draft_visual',
      data: DEFAULT_VISUAL_SETTINGS,
      updated_at: serverTimestamp(),
    });
    batch.set(doc(db, 'store_settings', 'visual_history'), {
      id: 'visual_history',
      data: { entries: [] },
      updated_at: serverTimestamp(),
    });
    batch.set(doc(db, 'store_settings', 'whatsapp'), {
      id: 'whatsapp',
      data: DEFAULT_WHATSAPP_SETTINGS,
      updated_at: serverTimestamp(),
    });
    batch.set(doc(db, 'store_settings', 'general'), {
      id: 'general',
      data: DEFAULT_GENERAL_SETTINGS,
      updated_at: serverTimestamp(),
    });

    for (const cat of DEFAULT_CATEGORIES) {
      batch.set(doc(db, 'categories', cat.id), {
        id: cat.id,
        name: cat.name.slice(0, 80),
        slug: cat.slug.slice(0, 100),
        description: String(cat.description || '').slice(0, 500),
        image_url: String(cat.image_url || ''),
        icon_name: String(cat.icon_name || 'Smartphone').slice(0, 40),
        accent_bg: String(cat.accent_bg || '#EFF6FF').slice(0, 20),
        display_order: cat.display_order,
        is_active: cat.is_active,
        created_at: serverTimestamp(),
        updated_at: serverTimestamp(),
      });
    }

    for (const prod of DEFAULT_PRODUCTS) {
      const sanitized = sanitizeProductPayload(prod, prod.id);
      batch.set(doc(db, 'products', prod.id), {
        ...sanitized,
        created_at: serverTimestamp(),
        updated_at: serverTimestamp(),
      });
    }

    for (const banner of DEFAULT_BANNERS) {
      batch.set(doc(db, 'banners', banner.id), {
        id: banner.id,
        kicker: String(banner.kicker || '').slice(0, 80),
        title: String(banner.title || '').slice(0, 140),
        highlight_text: String(banner.highlight_text || '').slice(0, 140),
        subtitle: String(banner.subtitle || '').slice(0, 400),
        cta_text: String(banner.cta_text || '').slice(0, 60),
        cta_link: String(banner.cta_link || '#produtos').slice(0, 300),
        secondary_cta_text: String(banner.secondary_cta_text || '').slice(0, 60),
        secondary_cta_link: String(banner.secondary_cta_link || '').slice(0, 300),
        discount_badge: String(banner.discount_badge || '').slice(0, 40),
        desktop_image_url: String(banner.desktop_image_url || ''),
        mobile_image_url: String(banner.mobile_image_url || ''),
        background_color: String(banner.background_color || '#070B14').slice(0, 20),
        text_color: String(banner.text_color || '#FFFFFF').slice(0, 20),
        button_color: String(banner.button_color || '#2563EB').slice(0, 20),
        text_position: banner.text_position,
        display_order: banner.display_order,
        is_active: banner.is_active,
        placement: banner.placement,
        created_at: serverTimestamp(),
        updated_at: serverTimestamp(),
      });
    }

    for (const rev of DEFAULT_REVIEWS) {
      batch.set(doc(db, 'reviews', rev.id), {
        id: rev.id,
        product_id: rev.product_id,
        customer_name: rev.customer_name.slice(0, 80),
        rating: rev.rating,
        comment: rev.comment.slice(0, 1000),
        status: rev.status,
        admin_reply: String(rev.admin_reply || '').slice(0, 1000),
        created_at: serverTimestamp(),
        updated_at: serverTimestamp(),
      });
    }

    await batch.commit();
    await logAdminAudit(adminEmail, 'seed', 'store', 'initial', { seeded: true });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'store_settings/seed');
  }
}

export async function fetchPublicStoreBootstrap(): Promise<StoreBootstrapResponse> {
  try {
    const [visualSnap, whatsappSnap, generalSnap, catsSnap, prodsSnap, bannersSnap, reviewsSnap] = await Promise.all([
      getDoc(doc(db, 'store_settings', 'published_visual')),
      getDoc(doc(db, 'store_settings', 'whatsapp')),
      getDoc(doc(db, 'store_settings', 'general')),
      getDocs(query(collection(db, 'categories'), where('is_active', '==', true))),
      getDocs(query(collection(db, 'products'), where('is_published', '==', true))),
      getDocs(query(collection(db, 'banners'), where('is_active', '==', true))),
      getDocs(query(collection(db, 'reviews'), where('status', '==', 'approved'))),
    ]);

    const isSeeded = visualSnap.exists();
    if (!isSeeded) {
      return {
        configured: true,
        products: DEFAULT_PRODUCTS.filter((p) => p.is_published),
        categories: DEFAULT_CATEGORIES.filter((c) => c.is_active),
        banners: DEFAULT_BANNERS.filter((b) => b.is_active),
        reviews: DEFAULT_REVIEWS.filter((r) => r.status === 'approved'),
        visualSettings: DEFAULT_VISUAL_SETTINGS,
        whatsappSettings: DEFAULT_WHATSAPP_SETTINGS,
        generalSettings: DEFAULT_GENERAL_SETTINGS,
      };
    }

    const categories = catsSnap.docs
      .map((d) => normalizeCategory(d.data()))
      .sort((a, b) => a.display_order - b.display_order);

    const products = prodsSnap.docs
      .map((d) => normalizeProduct(d.data()))
      .sort((a, b) => a.display_order - b.display_order);

    const banners = bannersSnap.docs
      .map((d) => normalizeBanner(d.data()))
      .sort((a, b) => a.display_order - b.display_order);

    const reviews = reviewsSnap.docs
      .map((d) => normalizeReview(d.data()))
      .sort((a, b) => new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime());

    return {
      configured: true,
      products,
      categories,
      banners,
      reviews,
      visualSettings: { ...DEFAULT_VISUAL_SETTINGS, ...(visualSnap.data()?.data || {}) },
      whatsappSettings: { ...DEFAULT_WHATSAPP_SETTINGS, ...(whatsappSnap.data()?.data || {}) },
      generalSettings: { ...DEFAULT_GENERAL_SETTINGS, ...(generalSnap.data()?.data || {}) },
    };
  } catch (err) {
    console.error('Erro ao buscar vitrine no Firestore:', err);
    return {
      configured: true,
      products: DEFAULT_PRODUCTS.filter((p) => p.is_published),
      categories: DEFAULT_CATEGORIES.filter((c) => c.is_active),
      banners: DEFAULT_BANNERS.filter((b) => b.is_active),
      reviews: DEFAULT_REVIEWS.filter((r) => r.status === 'approved'),
      visualSettings: DEFAULT_VISUAL_SETTINGS,
      whatsappSettings: DEFAULT_WHATSAPP_SETTINGS,
      generalSettings: DEFAULT_GENERAL_SETTINGS,
    };
  }
}

export async function trackPublicAnalyticsEvent(
  eventType: 'product_view' | 'whatsapp_click' | 'page_view',
  productId?: string | null,
  source = 'storefront'
): Promise<void> {
  const eventId = generateId('evt');
  try {
    await setDoc(doc(db, 'analytics_events', eventId), {
      event_type: eventType,
      product_id: productId ? String(productId).slice(0, 128) : null,
      source: String(source || 'storefront').slice(0, 64),
      created_at: serverTimestamp(),
    });
  } catch {
    // Analytics nunca deve interromper a navegação do cliente
  }
}

export async function submitPublicReview(input: {
  product_id: string;
  customer_name: string;
  rating: number;
  comment: string;
}): Promise<void> {
  const reviewId = generateId('rev');
  const customerName = input.customer_name.trim().slice(0, 80);
  const comment = input.comment.trim().slice(0, 1000);
  const rating = Math.min(5, Math.max(1, Math.round(Number(input.rating) || 5)));

  try {
    await setDoc(doc(db, 'reviews', reviewId), {
      id: reviewId,
      product_id: input.product_id,
      customer_name: customerName,
      rating,
      comment,
      status: 'pending',
      admin_reply: '',
      created_at: serverTimestamp(),
      updated_at: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `reviews/${reviewId}`);
  }
}

export async function fetchAdminBootstrap(adminEmail: string): Promise<{
  products: Product[];
  categories: Category[];
  banners: Banner[];
  reviews: Review[];
  publishedVisual: VisualSettings;
  draftVisual: VisualSettings;
  visualHistory: VisualHistoryEntry[];
  whatsappSettings: WhatsAppSettings;
  generalSettings: GeneralSettings;
  auditLogs: AuditLog[];
}> {
  await ensureFirestoreSeeded(adminEmail);

  try {
    const [
      pubVisualSnap,
      draftVisualSnap,
      historySnap,
      whatsappSnap,
      generalSnap,
      catsSnap,
      prodsSnap,
      bannersSnap,
      reviewsSnap,
      auditSnap,
    ] = await Promise.all([
      getDoc(doc(db, 'store_settings', 'published_visual')),
      getDoc(doc(db, 'store_settings', 'draft_visual')),
      getDoc(doc(db, 'store_settings', 'visual_history')),
      getDoc(doc(db, 'store_settings', 'whatsapp')),
      getDoc(doc(db, 'store_settings', 'general')),
      getDocs(collection(db, 'categories')),
      getDocs(collection(db, 'products')),
      getDocs(collection(db, 'banners')),
      getDocs(collection(db, 'reviews')),
      getDocs(query(collection(db, 'admin_audit_logs'), orderBy('created_at', 'desc'), limit(25))),
    ]);

    return {
      products: prodsSnap.docs.map((d) => normalizeProduct(d.data())).sort((a, b) => a.display_order - b.display_order),
      categories: catsSnap.docs.map((d) => normalizeCategory(d.data())).sort((a, b) => a.display_order - b.display_order),
      banners: bannersSnap.docs.map((d) => normalizeBanner(d.data())).sort((a, b) => a.display_order - b.display_order),
      reviews: reviewsSnap.docs
        .map((d) => normalizeReview(d.data()))
        .sort((a, b) => new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime()),
      publishedVisual: { ...DEFAULT_VISUAL_SETTINGS, ...(pubVisualSnap.data()?.data || {}) },
      draftVisual: { ...DEFAULT_VISUAL_SETTINGS, ...(draftVisualSnap.data()?.data || {}) },
      visualHistory: Array.isArray(historySnap.data()?.data?.entries) ? historySnap.data()?.data?.entries : [],
      whatsappSettings: { ...DEFAULT_WHATSAPP_SETTINGS, ...(whatsappSnap.data()?.data || {}) },
      generalSettings: { ...DEFAULT_GENERAL_SETTINGS, ...(generalSnap.data()?.data || {}) },
      auditLogs: auditSnap.docs.map((d) => ({
        id: d.id,
        admin_email: String(d.data().admin_email || ''),
        action: String(d.data().action || ''),
        entity_type: String(d.data().entity_type || ''),
        entity_id: String(d.data().entity_id || ''),
        details: (d.data().details as Record<string, unknown>) || {},
        created_at: toIsoString(d.data().created_at),
      })),
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, 'admin/bootstrap');
  }
}

export async function fetchAdminAnalytics(period: '7d' | '30d' | '90d' | 'all'): Promise<AnalyticsSummary> {
  try {
    const [prodsSnap, reviewsSnap, eventsSnap] = await Promise.all([
      getDocs(collection(db, 'products')),
      getDocs(collection(db, 'reviews')),
      getDocs(collection(db, 'analytics_events')),
    ]);

    const products = prodsSnap.docs.map((d) => normalizeProduct(d.data()));
    const daysBack = period === '7d' ? 7 : period === '30d' ? 30 : period === '90d' ? 90 : null;
    const cutoffTime = daysBack ? Date.now() - daysBack * 86400000 : 0;

    const events = eventsSnap.docs
      .map((d) => ({
        event_type: String(d.data().event_type || ''),
        product_id: d.data().product_id ? String(d.data().product_id) : null,
        created_at: toIsoString(d.data().created_at),
      }))
      .filter((e) => !cutoffTime || new Date(e.created_at).getTime() >= cutoffTime);

    const viewCountsByProduct = new Map<string, number>();
    const waCountsByProduct = new Map<string, number>();
    const dailyMap = new Map<string, { views: number; whatsapp_clicks: number }>();

    let eventViews = 0;
    let eventWaClicks = 0;

    for (const ev of events) {
      const dateKey = ev.created_at.slice(0, 10);
      const dayBucket = dailyMap.get(dateKey) || { views: 0, whatsapp_clicks: 0 };
      if (ev.event_type === 'product_view' || ev.event_type === 'page_view') {
        eventViews += 1;
        dayBucket.views += 1;
        if (ev.product_id) {
          viewCountsByProduct.set(ev.product_id, (viewCountsByProduct.get(ev.product_id) || 0) + 1);
        }
      } else if (ev.event_type === 'whatsapp_click') {
        eventWaClicks += 1;
        dayBucket.whatsapp_clicks += 1;
        if (ev.product_id) {
          waCountsByProduct.set(ev.product_id, (waCountsByProduct.get(ev.product_id) || 0) + 1);
        }
      }
      dailyMap.set(dateKey, dayBucket);
    }

    const enrichedProducts = products
      .map((p) => ({
        ...p,
        views_count: p.views_count + (viewCountsByProduct.get(p.id) || 0),
        whatsapp_clicks_count: p.whatsapp_clicks_count + (waCountsByProduct.get(p.id) || 0),
      }))
      .sort((a, b) => b.views_count - a.views_count);

    const baseViews = products.reduce((sum, p) => sum + p.views_count, 0);
    const baseWa = products.reduce((sum, p) => sum + p.whatsapp_clicks_count, 0);

    const daily_series = Array.from(dailyMap.entries())
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([date, vals]) => ({
        date: date.split('-').reverse().slice(0, 2).join('/'),
        views: vals.views,
        whatsapp_clicks: vals.whatsapp_clicks,
      }));

    return {
      total_products: products.length,
      in_stock_products: products.filter((p) => p.in_stock && p.stock_quantity > 0).length,
      out_of_stock_products: products.filter((p) => !p.in_stock || p.stock_quantity <= 0).length,
      total_reviews: reviewsSnap.size,
      pending_reviews: reviewsSnap.docs.filter((d) => d.data().status === 'pending').length,
      total_views: period === 'all' ? baseViews + eventViews : eventViews + Math.round(baseViews * 0.2),
      total_whatsapp_clicks: period === 'all' ? baseWa + eventWaClicks : eventWaClicks + Math.round(baseWa * 0.2),
      top_products: enrichedProducts.slice(0, 6),
      daily_series,
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, 'admin/analytics');
  }
}

export async function saveProductAdmin(
  adminEmail: string,
  payload: Partial<Product>,
  id?: string
): Promise<void> {
  const targetId = id || generateId('prod');
  const sanitized = sanitizeProductPayload(payload, targetId);
  try {
    if (id) {
      const { id: _id, created_at: _c, ...updateFields } = sanitized as any;
      await updateDoc(doc(db, 'products', targetId), {
        ...updateFields,
        updated_at: serverTimestamp(),
      });
      await logAdminAudit(adminEmail, 'update', 'product', targetId, { name: sanitized.name });
    } else {
      await setDoc(doc(db, 'products', targetId), {
        ...sanitized,
        created_at: serverTimestamp(),
        updated_at: serverTimestamp(),
      });
      await logAdminAudit(adminEmail, 'create', 'product', targetId, { name: sanitized.name });
    }
  } catch (err) {
    handleFirestoreError(err, id ? OperationType.UPDATE : OperationType.CREATE, `products/${targetId}`);
  }
}

export async function duplicateProductAdmin(adminEmail: string, prod: Product): Promise<void> {
  const newId = generateId('prod');
  const sanitized = sanitizeProductPayload(
    {
      ...prod,
      name: `${prod.name} (Cópia)`,
      slug: `${prod.slug}-copia-${Date.now().toString().slice(-4)}`,
      is_published: false,
      is_featured: false,
      views_count: 0,
      whatsapp_clicks_count: 0,
    },
    newId
  );
  try {
    await setDoc(doc(db, 'products', newId), {
      ...sanitized,
      created_at: serverTimestamp(),
      updated_at: serverTimestamp(),
    });
    await logAdminAudit(adminEmail, 'duplicate', 'product', newId, { sourceId: prod.id });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `products/${newId}`);
  }
}

export async function deleteProductAdmin(adminEmail: string, id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'products', id));
    await logAdminAudit(adminEmail, 'delete', 'product', id);
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `products/${id}`);
  }
}

export async function reorderProductsAdmin(
  adminEmail: string,
  items: Array<{ id: string; display_order: number }>
): Promise<void> {
  try {
    const batch = writeBatch(db);
    for (const item of items) {
      batch.update(doc(db, 'products', item.id), {
        display_order: Math.max(0, Math.floor(item.display_order)),
        updated_at: serverTimestamp(),
      });
    }
    await batch.commit();
    await logAdminAudit(adminEmail, 'reorder', 'product', 'batch', { count: items.length });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, 'products/reorder');
  }
}

export async function saveCategoryAdmin(
  adminEmail: string,
  payload: Partial<Category>,
  id?: string
): Promise<void> {
  const targetId = id || generateId('cat');
  const name = String(payload.name || '').trim().slice(0, 80);
  const slug = slugify(String(payload.slug || '').trim() || name) || `categoria-${Date.now()}`;
  const fields = {
    name,
    slug,
    description: String(payload.description || '').trim().slice(0, 500),
    image_url: sanitizeMediaUrl(payload.image_url),
    icon_name: String(payload.icon_name || 'Smartphone').trim().slice(0, 40),
    accent_bg: /^#[0-9A-Fa-f]{6}$/.test(String(payload.accent_bg || '')) ? String(payload.accent_bg) : '#EFF6FF',
    display_order: Math.max(0, Math.floor(Number(payload.display_order) || 0)),
    is_active: payload.is_active !== false,
  };
  try {
    if (id) {
      await updateDoc(doc(db, 'categories', targetId), {
        ...fields,
        updated_at: serverTimestamp(),
      });
      await logAdminAudit(adminEmail, 'update', 'category', targetId, { name });
    } else {
      await setDoc(doc(db, 'categories', targetId), {
        id: targetId,
        ...fields,
        created_at: serverTimestamp(),
        updated_at: serverTimestamp(),
      });
      await logAdminAudit(adminEmail, 'create', 'category', targetId, { name });
    }
  } catch (err) {
    handleFirestoreError(err, id ? OperationType.UPDATE : OperationType.CREATE, `categories/${targetId}`);
  }
}

export async function deleteCategoryAdmin(adminEmail: string, id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'categories', id));
    await logAdminAudit(adminEmail, 'delete', 'category', id);
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `categories/${id}`);
  }
}

export async function saveBannerAdmin(
  adminEmail: string,
  payload: Partial<Banner>,
  id?: string
): Promise<void> {
  const targetId = id || generateId('ban');
  const fields = {
    kicker: String(payload.kicker || '').trim().slice(0, 80),
    title: String(payload.title || '').trim().slice(0, 140),
    highlight_text: String(payload.highlight_text || '').trim().slice(0, 140),
    subtitle: String(payload.subtitle || '').trim().slice(0, 400),
    cta_text: String(payload.cta_text || '').trim().slice(0, 60),
    cta_link: String(payload.cta_link || '#produtos').trim().slice(0, 300),
    secondary_cta_text: String(payload.secondary_cta_text || '').trim().slice(0, 60),
    secondary_cta_link: String(payload.secondary_cta_link || '').trim().slice(0, 300),
    discount_badge: String(payload.discount_badge || '').trim().slice(0, 40),
    desktop_image_url: sanitizeMediaUrl(payload.desktop_image_url),
    mobile_image_url: sanitizeMediaUrl(payload.mobile_image_url),
    background_color: /^#[0-9A-Fa-f]{6}$/.test(String(payload.background_color || ''))
      ? String(payload.background_color)
      : '#070B14',
    text_color: /^#[0-9A-Fa-f]{6}$/.test(String(payload.text_color || '')) ? String(payload.text_color) : '#FFFFFF',
    button_color: /^#[0-9A-Fa-f]{6}$/.test(String(payload.button_color || ''))
      ? String(payload.button_color)
      : '#2563EB',
    text_position: ['left', 'center', 'right'].includes(String(payload.text_position))
      ? (payload.text_position as 'left' | 'center' | 'right')
      : 'left',
    display_order: Math.max(0, Math.floor(Number(payload.display_order) || 0)),
    is_active: payload.is_active !== false,
    placement: payload.placement === 'mid_promo' ? 'mid_promo' : 'hero',
  };
  try {
    if (id) {
      await updateDoc(doc(db, 'banners', targetId), {
        ...fields,
        updated_at: serverTimestamp(),
      });
      await logAdminAudit(adminEmail, 'update', 'banner', targetId, { title: fields.title });
    } else {
      await setDoc(doc(db, 'banners', targetId), {
        id: targetId,
        ...fields,
        created_at: serverTimestamp(),
        updated_at: serverTimestamp(),
      });
      await logAdminAudit(adminEmail, 'create', 'banner', targetId, { title: fields.title });
    }
  } catch (err) {
    handleFirestoreError(err, id ? OperationType.UPDATE : OperationType.CREATE, `banners/${targetId}`);
  }
}

export async function deleteBannerAdmin(adminEmail: string, id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'banners', id));
    await logAdminAudit(adminEmail, 'delete', 'banner', id);
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `banners/${id}`);
  }
}

export async function saveDraftVisualAdmin(
  adminEmail: string,
  draftVisual: VisualSettings,
  label = 'Rascunho manual'
): Promise<void> {
  try {
    const historySnap = await getDoc(doc(db, 'store_settings', 'visual_history'));
    const existingEntries: VisualHistoryEntry[] = Array.isArray(historySnap.data()?.data?.entries)
      ? historySnap.data()?.data?.entries
      : [];

    const nextEntries: VisualHistoryEntry[] = [
      {
        id: generateId('hist'),
        saved_at: new Date().toISOString(),
        label,
        snapshot: draftVisual,
      },
      ...existingEntries,
    ].slice(0, 15);

    const batch = writeBatch(db);
    batch.set(doc(db, 'store_settings', 'draft_visual'), {
      id: 'draft_visual',
      data: draftVisual,
      updated_at: serverTimestamp(),
    });
    batch.set(doc(db, 'store_settings', 'visual_history'), {
      id: 'visual_history',
      data: { entries: nextEntries },
      updated_at: serverTimestamp(),
    });
    await batch.commit();
    await logAdminAudit(adminEmail, 'save_draft', 'visual_settings', 'draft_visual', { label });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, 'store_settings/draft_visual');
  }
}

export async function publishVisualAdmin(
  adminEmail: string,
  visualSettings: VisualSettings
): Promise<void> {
  try {
    const historySnap = await getDoc(doc(db, 'store_settings', 'visual_history'));
    const existingEntries: VisualHistoryEntry[] = Array.isArray(historySnap.data()?.data?.entries)
      ? historySnap.data()?.data?.entries
      : [];

    const nextEntries: VisualHistoryEntry[] = [
      {
        id: generateId('hist'),
        saved_at: new Date().toISOString(),
        label: 'Publicado na loja',
        snapshot: visualSettings,
      },
      ...existingEntries,
    ].slice(0, 15);

    const batch = writeBatch(db);
    batch.set(doc(db, 'store_settings', 'published_visual'), {
      id: 'published_visual',
      data: visualSettings,
      updated_at: serverTimestamp(),
    });
    batch.set(doc(db, 'store_settings', 'draft_visual'), {
      id: 'draft_visual',
      data: visualSettings,
      updated_at: serverTimestamp(),
    });
    batch.set(doc(db, 'store_settings', 'visual_history'), {
      id: 'visual_history',
      data: { entries: nextEntries },
      updated_at: serverTimestamp(),
    });
    await batch.commit();
    await logAdminAudit(adminEmail, 'publish', 'visual_settings', 'published_visual');
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, 'store_settings/published_visual');
  }
}

export async function saveWhatsAppSettingsAdmin(
  adminEmail: string,
  whatsappSettings: WhatsAppSettings
): Promise<void> {
  try {
    await setDoc(doc(db, 'store_settings', 'whatsapp'), {
      id: 'whatsapp',
      data: whatsappSettings,
      updated_at: serverTimestamp(),
    });
    await logAdminAudit(adminEmail, 'update', 'whatsapp_settings', 'whatsapp');
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, 'store_settings/whatsapp');
  }
}

export async function saveGeneralSettingsAdmin(
  adminEmail: string,
  generalSettings: GeneralSettings
): Promise<void> {
  try {
    await setDoc(doc(db, 'store_settings', 'general'), {
      id: 'general',
      data: generalSettings,
      updated_at: serverTimestamp(),
    });
    await logAdminAudit(adminEmail, 'update', 'general_settings', 'general');
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, 'store_settings/general');
  }
}

export async function moderateReviewAdmin(
  adminEmail: string,
  id: string,
  status: 'approved' | 'rejected',
  adminReply: string
): Promise<void> {
  try {
    await updateDoc(doc(db, 'reviews', id), {
      status,
      admin_reply: adminReply.trim().slice(0, 1000),
      updated_at: serverTimestamp(),
    });
    await logAdminAudit(adminEmail, 'moderate', 'review', id, { status });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `reviews/${id}`);
  }
}

export async function deleteReviewAdmin(adminEmail: string, id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'reviews', id));
    await logAdminAudit(adminEmail, 'delete', 'review', id);
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `reviews/${id}`);
  }
}
