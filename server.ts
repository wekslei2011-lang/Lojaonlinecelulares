import 'dotenv/config';
import express, { type Request, type Response, type NextFunction } from 'express';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { createClient, type SupabaseClient, type User } from '@supabase/supabase-js';
import {
  DEFAULT_BANNERS,
  DEFAULT_CATEGORIES,
  DEFAULT_GENERAL_SETTINGS,
  DEFAULT_PRODUCTS,
  DEFAULT_REVIEWS,
  DEFAULT_VISUAL_SETTINGS,
  DEFAULT_WHATSAPP_SETTINGS,
} from './src/data/defaultStoreData.ts';
import { slugify, sanitizeMediaUrl } from './src/lib/format.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const ALLOWED_ADMIN_EMAIL = (process.env.ALLOWED_ADMIN_EMAIL || 'wekslei8@gmail.com').trim().toLowerCase();
const SUPABASE_URL = (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '').trim();
const SUPABASE_ANON_KEY = (process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY || '').trim();
const SUPABASE_SERVICE_ROLE_KEY = (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();

function getSupabaseAdmin(): SupabaseClient | null {
  if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
    return null;
  }
  return createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}

const supabaseAdmin = getSupabaseAdmin();

interface AdminRequest extends Request {
  adminUser?: User;
}

function isAuthorizedAdminUser(user: User | null | undefined): boolean {
  if (!user || !user.email) return false;
  const emailMatches = user.email.trim().toLowerCase() === ALLOWED_ADMIN_EMAIL;
  const isVerified = Boolean(
    user.email_confirmed_at ||
      user.confirmed_at ||
      user.user_metadata?.email_verified === true ||
      user.app_metadata?.provider === 'google'
  );
  return emailMatches && isVerified;
}

async function requireAdmin(req: AdminRequest, res: Response, next: NextFunction) {
  if (!supabaseAdmin) {
    return res.status(503).json({
      error: 'Supabase não configurado no servidor. Defina SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY nos Secrets.',
    });
  }

  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Token de autenticação ausente.' });
  }

  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) {
    return res.status(401).json({ error: 'Token inválido.' });
  }

  try {
    const { data, error } = await supabaseAdmin.auth.getUser(token);
    if (error || !data?.user) {
      return res.status(401).json({ error: 'Sessão Google/Supabase expirada ou inválida.' });
    }

    if (!isAuthorizedAdminUser(data.user)) {
      return res.status(403).json({
        error: `Acesso negado. Apenas a conta Google autorizada (${ALLOWED_ADMIN_EMAIL}) pode acessar o painel administrativo.`,
      });
    }

    req.adminUser = data.user;
    return next();
  } catch (err) {
    console.error('Erro ao validar token admin no Supabase:', err);
    return res.status(401).json({ error: 'Falha na validação de identidade no servidor.' });
  }
}

async function logAudit(
  adminEmail: string,
  action: string,
  entityType: string,
  entityId = '',
  details: Record<string, unknown> = {}
) {
  if (!supabaseAdmin) return;
  try {
    await supabaseAdmin.from('admin_audit_logs').insert({
      admin_email: adminEmail,
      action,
      entity_type: entityType,
      entity_id: entityId,
      details,
    });
  } catch (err) {
    console.error('Erro ao gravar log de auditoria:', err);
  }
}

let seedChecked = false;
async function ensureSeeded(client: SupabaseClient): Promise<boolean> {
  if (seedChecked) return true;
  try {
    const { data: settingsRow, error: settingsErr } = await client
      .from('store_settings')
      .select('id')
      .eq('id', 'main')
      .maybeSingle();

    if (settingsErr) {
      console.error('Erro ao verificar store_settings no Supabase:', settingsErr.message);
      return false;
    }

    if (!settingsRow) {
      await client.from('store_settings').insert({
        id: 'main',
        published_visual: DEFAULT_VISUAL_SETTINGS,
        draft_visual: DEFAULT_VISUAL_SETTINGS,
        visual_history: [],
        whatsapp_config: DEFAULT_WHATSAPP_SETTINGS,
        general_config: DEFAULT_GENERAL_SETTINGS,
      });
    }

    const { count: catCount } = await client
      .from('categories')
      .select('*', { count: 'exact', head: true });

    if ((catCount ?? 0) === 0) {
      await client.from('categories').upsert(DEFAULT_CATEGORIES, { onConflict: 'id' });
    }

    const { count: prodCount } = await client
      .from('products')
      .select('*', { count: 'exact', head: true });

    if ((prodCount ?? 0) === 0) {
      await client.from('products').upsert(DEFAULT_PRODUCTS, { onConflict: 'id' });
    }

    const { count: bannerCount } = await client
      .from('banners')
      .select('*', { count: 'exact', head: true });

    if ((bannerCount ?? 0) === 0) {
      await client.from('banners').upsert(DEFAULT_BANNERS, { onConflict: 'id' });
    }

    const { count: reviewCount } = await client
      .from('reviews')
      .select('*', { count: 'exact', head: true });

    if ((reviewCount ?? 0) === 0) {
      await client.from('reviews').upsert(DEFAULT_REVIEWS, { onConflict: 'id' });
    }

    seedChecked = true;
    return true;
  } catch (err) {
    console.error('Erro no seed automático do Supabase:', err);
    return false;
  }
}

function sanitizeProductPayload(body: Record<string, unknown>) {
  const name = String(body.name || '').trim().slice(0, 180);
  const slugInput = String(body.slug || '').trim();
  const slug = slugify(slugInput || name) || `produto-${Date.now()}`;
  const originalPrice = Math.max(0, Number(body.original_price) || 0);
  const rawPromo = body.promo_price === null || body.promo_price === '' || body.promo_price === undefined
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
        .map((s: any) => ({
          label: String(s?.label || '').trim().slice(0, 80),
          value: String(s?.value || '').trim().slice(0, 240),
        }))
        .filter((s) => s.label && s.value)
        .slice(0, 25)
    : [];

  const colorVariations = Array.isArray(body.color_variations)
    ? body.color_variations
        .map((c: any) => ({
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
    name,
    slug,
    brand: String(body.brand || 'VoltHub').trim().slice(0, 80),
    category_id: body.category_id ? String(body.category_id) : null,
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
    updated_at: new Date().toISOString(),
  };
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '8mb' }));

  async function getPublicConfigPayload() {
    let schemaReady = false;
    if (supabaseAdmin) {
      try {
        const { error } = await supabaseAdmin.from('store_settings').select('id').limit(1);
        schemaReady = !error;
      } catch {
        schemaReady = false;
      }
    }

    return {
      supabaseUrl: SUPABASE_URL,
      supabaseAnonKey: SUPABASE_ANON_KEY,
      backendConfigured: Boolean(supabaseAdmin),
      hasUrl: Boolean(SUPABASE_URL),
      hasAnonKey: Boolean(SUPABASE_ANON_KEY),
      hasServiceRoleKey: Boolean(SUPABASE_SERVICE_ROLE_KEY),
      schemaReady,
      allowedAdminEmail: ALLOWED_ADMIN_EMAIL,
    };
  }

  function injectPublicConfigIntoHtml(html: string, payload: Record<string, unknown>) {
    const serialized = JSON.stringify(payload).replace(/</g, '\\u003c');
    const scriptTag = `<script>window.__VOLTHUB_PUBLIC_CONFIG__=${serialized};</script>`;
    return html.includes('</head>') ? html.replace('</head>', `${scriptTag}</head>`) : `${scriptTag}${html}`;
  }

  // Configuração pública para o frontend conectar ao Supabase Auth (sem expor Service Role Key)
  app.get('/api/public-config', async (_req, res) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
    res.setHeader('Pragma', 'no-cache');
    res.setHeader('Expires', '0');

    const payload = await getPublicConfigPayload();
    res.json(payload);
  });

  app.get('/api/health', async (_req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    let schemaReady = false;
    if (supabaseAdmin) {
      const { error } = await supabaseAdmin.from('store_settings').select('id').limit(1);
      schemaReady = !error;
    }
    res.json({
      status: 'ok',
      supabaseConfigured: Boolean(supabaseAdmin),
      schemaReady,
      timestamp: new Date().toISOString(),
    });
  });

  // Bootstrap público da loja (carrega somente dados publicados/ativos do Supabase)
  app.get('/api/store/bootstrap', async (_req, res) => {
    if (!supabaseAdmin) {
      return res.json({
        configured: false,
        schemaReady: false,
        products: DEFAULT_PRODUCTS,
        categories: DEFAULT_CATEGORIES,
        banners: DEFAULT_BANNERS,
        reviews: DEFAULT_REVIEWS.filter((r) => r.status === 'approved'),
        visualSettings: DEFAULT_VISUAL_SETTINGS,
        whatsappSettings: DEFAULT_WHATSAPP_SETTINGS,
        generalSettings: DEFAULT_GENERAL_SETTINGS,
      });
    }

    try {
      const ready = await ensureSeeded(supabaseAdmin);
      if (!ready) {
        return res.json({
          configured: true,
          schemaReady: false,
          products: DEFAULT_PRODUCTS,
          categories: DEFAULT_CATEGORIES,
          banners: DEFAULT_BANNERS,
          reviews: DEFAULT_REVIEWS.filter((r) => r.status === 'approved'),
          visualSettings: DEFAULT_VISUAL_SETTINGS,
          whatsappSettings: DEFAULT_WHATSAPP_SETTINGS,
          generalSettings: DEFAULT_GENERAL_SETTINGS,
        });
      }

      const [productsRes, categoriesRes, bannersRes, reviewsRes, settingsRes] = await Promise.all([
        supabaseAdmin
          .from('products')
          .select('*')
          .eq('is_published', true)
          .order('display_order', { ascending: true })
          .order('created_at', { ascending: false }),
        supabaseAdmin
          .from('categories')
          .select('*')
          .eq('is_active', true)
          .order('display_order', { ascending: true }),
        supabaseAdmin
          .from('banners')
          .select('*')
          .eq('is_active', true)
          .order('display_order', { ascending: true }),
        supabaseAdmin
          .from('reviews')
          .select('*')
          .eq('status', 'approved')
          .order('created_at', { ascending: false }),
        supabaseAdmin.from('store_settings').select('*').eq('id', 'main').single(),
      ]);

      return res.json({
        configured: true,
        products: productsRes.data || [],
        categories: categoriesRes.data || [],
        banners: bannersRes.data || [],
        reviews: reviewsRes.data || [],
        visualSettings: settingsRes.data?.published_visual || DEFAULT_VISUAL_SETTINGS,
        whatsappSettings: settingsRes.data?.whatsapp_config || DEFAULT_WHATSAPP_SETTINGS,
        generalSettings: settingsRes.data?.general_config || DEFAULT_GENERAL_SETTINGS,
      });
    } catch (err) {
      console.error('Erro em /api/store/bootstrap:', err);
      return res.status(500).json({ error: 'Erro ao carregar dados da loja no Supabase.' });
    }
  });

  // Rastrear visualizações e cliques no WhatsApp
  app.post('/api/analytics/track', async (req, res) => {
    if (!supabaseAdmin) return res.json({ ok: true, tracked: false });

    const eventType = String(req.body?.event_type || '');
    const productId = req.body?.product_id ? String(req.body.product_id) : null;
    const source = String(req.body?.source || 'storefront').slice(0, 60);

    if (!['product_view', 'whatsapp_click', 'page_view'].includes(eventType)) {
      return res.status(400).json({ error: 'Tipo de evento inválido.' });
    }

    try {
      await supabaseAdmin.from('analytics_events').insert({
        event_type: eventType,
        product_id: productId,
        source,
      });

      if (productId && (eventType === 'product_view' || eventType === 'whatsapp_click')) {
        const { data: prod } = await supabaseAdmin
          .from('products')
          .select('views_count, whatsapp_clicks_count')
          .eq('id', productId)
          .maybeSingle();
        if (prod) {
          const patch =
            eventType === 'product_view'
              ? { views_count: (prod.views_count || 0) + 1 }
              : { whatsapp_clicks_count: (prod.whatsapp_clicks_count || 0) + 1 };
          await supabaseAdmin.from('products').update(patch).eq('id', productId);
        }
      }
      return res.json({ ok: true, tracked: true });
    } catch (err) {
      console.error('Erro ao registrar evento:', err);
      return res.status(500).json({ error: 'Erro ao registrar métrica.' });
    }
  });

  // Envio de avaliação pelo cliente (sempre entra como 'pending' para moderação)
  app.post('/api/reviews', async (req, res) => {
    if (!supabaseAdmin) {
      return res.status(503).json({ error: 'Supabase não configurado.' });
    }
    const productId = String(req.body?.product_id || '').trim();
    const customerName = String(req.body?.customer_name || '').trim().slice(0, 100);
    const comment = String(req.body?.comment || '').trim().slice(0, 1200);
    const rating = Math.min(5, Math.max(1, Math.floor(Number(req.body?.rating) || 5)));

    if (!productId || !customerName || !comment) {
      return res.status(400).json({ error: 'Preencha nome, nota e comentário.' });
    }

    try {
      const { data, error } = await supabaseAdmin
        .from('reviews')
        .insert({
          product_id: productId,
          customer_name: customerName,
          rating,
          comment,
          status: 'pending',
          admin_reply: '',
        })
        .select()
        .single();

      if (error) throw error;
      return res.status(201).json({ review: data });
    } catch (err) {
      console.error('Erro ao enviar avaliação:', err);
      return res.status(500).json({ error: 'Não foi possível salvar sua avaliação.' });
    }
  });

  // =========================================================================
  // ROTAS ADMINISTRATIVAS PROTEGIDAS (Somente wekslei8@gmail.com via Google Auth)
  // =========================================================================

  app.get('/api/admin/me', requireAdmin, (req: AdminRequest, res) => {
    res.json({
      authorized: true,
      email: req.adminUser?.email,
      name: req.adminUser?.user_metadata?.full_name || 'Administrador',
      avatar: req.adminUser?.user_metadata?.avatar_url || '',
    });
  });

  app.get('/api/admin/bootstrap', requireAdmin, async (_req: AdminRequest, res) => {
    try {
      await ensureSeeded(supabaseAdmin!);
      const [productsRes, categoriesRes, bannersRes, reviewsRes, settingsRes, logsRes] = await Promise.all([
        supabaseAdmin!.from('products').select('*').order('display_order', { ascending: true }).order('created_at', { ascending: false }),
        supabaseAdmin!.from('categories').select('*').order('display_order', { ascending: true }),
        supabaseAdmin!.from('banners').select('*').order('display_order', { ascending: true }),
        supabaseAdmin!.from('reviews').select('*').order('created_at', { ascending: false }),
        supabaseAdmin!.from('store_settings').select('*').eq('id', 'main').single(),
        supabaseAdmin!.from('admin_audit_logs').select('*').order('created_at', { ascending: false }).limit(50),
      ]);

      return res.json({
        products: productsRes.data || [],
        categories: categoriesRes.data || [],
        banners: bannersRes.data || [],
        reviews: reviewsRes.data || [],
        publishedVisual: settingsRes.data?.published_visual || DEFAULT_VISUAL_SETTINGS,
        draftVisual: settingsRes.data?.draft_visual || DEFAULT_VISUAL_SETTINGS,
        visualHistory: settingsRes.data?.visual_history || [],
        whatsappSettings: settingsRes.data?.whatsapp_config || DEFAULT_WHATSAPP_SETTINGS,
        generalSettings: settingsRes.data?.general_config || DEFAULT_GENERAL_SETTINGS,
        auditLogs: logsRes.data || [],
      });
    } catch (err) {
      console.error('Erro em /api/admin/bootstrap:', err);
      return res.status(500).json({ error: 'Erro ao carregar painel administrativo do Supabase.' });
    }
  });

  app.get('/api/admin/analytics', requireAdmin, async (req: AdminRequest, res) => {
    try {
      const period = String(req.query.period || '30d');
      const now = new Date();
      let startDate: Date | null = null;
      if (period === '7d') startDate = new Date(now.getTime() - 7 * 86400000);
      else if (period === '30d') startDate = new Date(now.getTime() - 30 * 86400000);
      else if (period === '90d') startDate = new Date(now.getTime() - 90 * 86400000);

      const [productsRes, reviewsRes] = await Promise.all([
        supabaseAdmin!.from('products').select('id, name, in_stock, stock_quantity, views_count, whatsapp_clicks_count, original_price, promo_price'),
        supabaseAdmin!.from('reviews').select('id, status'),
      ]);

      let eventsQuery = supabaseAdmin!.from('analytics_events').select('event_type, created_at');
      if (startDate) {
        eventsQuery = eventsQuery.gte('created_at', startDate.toISOString());
      }
      const { data: events } = await eventsQuery;

      const products = productsRes.data || [];
      const reviews = reviewsRes.data || [];

      const dailyMap = new Map<string, { views: number; whatsapp_clicks: number }>();
      for (const ev of events || []) {
        const day = String(ev.created_at).slice(0, 10);
        const current = dailyMap.get(day) || { views: 0, whatsapp_clicks: 0 };
        if (ev.event_type === 'product_view' || ev.event_type === 'page_view') current.views += 1;
        if (ev.event_type === 'whatsapp_click') current.whatsapp_clicks += 1;
        dailyMap.set(day, current);
      }

      const dailySeries = Array.from(dailyMap.entries())
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([date, counts]) => ({
          date: date.split('-').reverse().slice(0, 2).join('/'),
          views: counts.views,
          whatsapp_clicks: counts.whatsapp_clicks,
        }));

      const totalProductViews = products.reduce((s, p) => s + (p.views_count || 0), 0);
      const totalWhatsappClicks = products.reduce((s, p) => s + (p.whatsapp_clicks_count || 0), 0);

      const topProducts = [...products]
        .sort((a, b) => (b.views_count || 0) - (a.views_count || 0))
        .slice(0, 6);

      return res.json({
        total_products: products.length,
        in_stock_products: products.filter((p) => p.in_stock && p.stock_quantity > 0).length,
        out_of_stock_products: products.filter((p) => !p.in_stock || p.stock_quantity <= 0).length,
        total_reviews: reviews.length,
        pending_reviews: reviews.filter((r) => r.status === 'pending').length,
        total_views: period === 'all' ? totalProductViews : (events || []).filter((e) => e.event_type !== 'whatsapp_click').length || totalProductViews,
        total_whatsapp_clicks: period === 'all' ? totalWhatsappClicks : (events || []).filter((e) => e.event_type === 'whatsapp_click').length || totalWhatsappClicks,
        top_products: topProducts,
        daily_series: dailySeries,
      });
    } catch (err) {
      console.error('Erro em /api/admin/analytics:', err);
      return res.status(500).json({ error: 'Erro ao calcular estatísticas.' });
    }
  });

  // Upload de imagens para Supabase Storage (store-media)
  app.post('/api/admin/upload', requireAdmin, async (req: AdminRequest, res) => {
    try {
      const dataUrl = String(req.body?.dataUrl || '');
      const fileName = String(req.body?.fileName || 'imagem.png').replace(/[^a-zA-Z0-9._-]/g, '_');

      const match = dataUrl.match(/^data:(image\/(?:png|jpeg|jpg|webp|gif|x-icon|vnd\.microsoft\.icon));base64,(.+)$/i);
      if (!match) {
        return res.status(400).json({ error: 'Formato de imagem inválido. Envie PNG, JPG, WEBP ou ICO.' });
      }

      const contentType = match[1].toLowerCase();
      const buffer = Buffer.from(match[2], 'base64');
      if (buffer.length > 4 * 1024 * 1024) {
        return res.status(400).json({ error: 'Imagem excede o limite máximo de 4MB.' });
      }

      const storagePath = `uploads/${Date.now()}-${fileName}`;
      const { error: uploadError } = await supabaseAdmin!.storage
        .from('store-media')
        .upload(storagePath, buffer, { contentType, upsert: false });

      if (uploadError) {
        return res.status(500).json({
          error: `Falha no upload para o Storage do Supabase: ${uploadError.message}. Verifique se o bucket "store-media" foi criado via supabase/schema.sql.`,
        });
      }

      const { data: publicData } = supabaseAdmin!.storage.from('store-media').getPublicUrl(storagePath);
      await logAudit(req.adminUser!.email!, 'upload_media', 'storage', storagePath, { fileName });
      return res.json({ url: publicData.publicUrl });
    } catch (err) {
      console.error('Erro em /api/admin/upload:', err);
      return res.status(500).json({ error: 'Erro interno no upload de imagem.' });
    }
  });

  // CRUD Produtos
  app.post('/api/admin/products', requireAdmin, async (req: AdminRequest, res) => {
    try {
      const payload = sanitizeProductPayload(req.body);
      if (!payload.name) return res.status(400).json({ error: 'Nome do produto é obrigatório.' });

      const { data, error } = await supabaseAdmin!
        .from('products')
        .insert({ ...payload, slug: `${payload.slug}-${Date.now().toString().slice(-4)}` })
        .select()
        .single();

      if (error) throw error;
      await logAudit(req.adminUser!.email!, 'create', 'product', data.id, { name: data.name });
      return res.status(201).json({ product: data });
    } catch (err: any) {
      return res.status(500).json({ error: err.message || 'Erro ao criar produto.' });
    }
  });

  app.put('/api/admin/products/:id', requireAdmin, async (req: AdminRequest, res) => {
    try {
      const payload = sanitizeProductPayload(req.body);
      if (!payload.name) return res.status(400).json({ error: 'Nome do produto é obrigatório.' });

      const { data, error } = await supabaseAdmin!
        .from('products')
        .update(payload)
        .eq('id', req.params.id)
        .select()
        .single();

      if (error) throw error;
      await logAudit(req.adminUser!.email!, 'update', 'product', data.id, { name: data.name });
      return res.json({ product: data });
    } catch (err: any) {
      return res.status(500).json({ error: err.message || 'Erro ao atualizar produto.' });
    }
  });

  app.post('/api/admin/products/:id/duplicate', requireAdmin, async (req: AdminRequest, res) => {
    try {
      const { data: source, error: fetchErr } = await supabaseAdmin!
        .from('products')
        .select('*')
        .eq('id', req.params.id)
        .single();

      if (fetchErr || !source) return res.status(404).json({ error: 'Produto não encontrado.' });

      const { id: _id, created_at: _c, updated_at: _u, views_count: _v, whatsapp_clicks_count: _w, ...rest } = source;
      const { data: created, error: insertErr } = await supabaseAdmin!
        .from('products')
        .insert({
          ...rest,
          name: `${source.name} (Cópia)`,
          slug: `${source.slug}-copia-${Date.now().toString().slice(-4)}`,
          is_published: false,
          views_count: 0,
          whatsapp_clicks_count: 0,
        })
        .select()
        .single();

      if (insertErr) throw insertErr;
      await logAudit(req.adminUser!.email!, 'duplicate', 'product', created.id, { from: source.id });
      return res.status(201).json({ product: created });
    } catch (err: any) {
      return res.status(500).json({ error: err.message || 'Erro ao duplicar produto.' });
    }
  });

  app.delete('/api/admin/products/:id', requireAdmin, async (req: AdminRequest, res) => {
    try {
      const { error } = await supabaseAdmin!.from('products').delete().eq('id', req.params.id);
      if (error) throw error;
      await logAudit(req.adminUser!.email!, 'delete', 'product', String(req.params.id));
      return res.json({ ok: true });
    } catch (err: any) {
      return res.status(500).json({ error: err.message || 'Erro ao excluir produto.' });
    }
  });

  app.post('/api/admin/products/reorder', requireAdmin, async (req: AdminRequest, res) => {
    try {
      const items = Array.isArray(req.body?.items) ? req.body.items : [];
      for (const item of items) {
        if (item?.id) {
          await supabaseAdmin!
            .from('products')
            .update({ display_order: Math.max(0, Number(item.display_order) || 0) })
            .eq('id', item.id);
        }
      }
      await logAudit(req.adminUser!.email!, 'reorder', 'product', 'batch');
      return res.json({ ok: true });
    } catch (err: any) {
      return res.status(500).json({ error: err.message || 'Erro ao reordenar produtos.' });
    }
  });

  // CRUD Categorias
  app.post('/api/admin/categories', requireAdmin, async (req: AdminRequest, res) => {
    try {
      const name = String(req.body?.name || '').trim().slice(0, 80);
      if (!name) return res.status(400).json({ error: 'Nome da categoria é obrigatório.' });
      const payload = {
        name,
        slug: slugify(String(req.body?.slug || name)) || `cat-${Date.now()}`,
        description: String(req.body?.description || '').trim().slice(0, 240),
        image_url: sanitizeMediaUrl(String(req.body?.image_url || '')),
        icon_name: String(req.body?.icon_name || 'Smartphone').trim().slice(0, 40),
        accent_bg: /^#[0-9A-Fa-f]{6}$/.test(String(req.body?.accent_bg || '')) ? String(req.body.accent_bg) : '#EFF6FF',
        display_order: Math.max(0, Number(req.body?.display_order) || 0),
        is_active: req.body?.is_active !== false,
      };
      const { data, error } = await supabaseAdmin!.from('categories').insert(payload).select().single();
      if (error) throw error;
      await logAudit(req.adminUser!.email!, 'create', 'category', data.id, { name });
      return res.status(201).json({ category: data });
    } catch (err: any) {
      return res.status(500).json({ error: err.message || 'Erro ao criar categoria.' });
    }
  });

  app.put('/api/admin/categories/:id', requireAdmin, async (req: AdminRequest, res) => {
    try {
      const name = String(req.body?.name || '').trim().slice(0, 80);
      if (!name) return res.status(400).json({ error: 'Nome da categoria é obrigatório.' });
      const payload = {
        name,
        slug: slugify(String(req.body?.slug || name)),
        description: String(req.body?.description || '').trim().slice(0, 240),
        image_url: sanitizeMediaUrl(String(req.body?.image_url || '')),
        icon_name: String(req.body?.icon_name || 'Smartphone').trim().slice(0, 40),
        accent_bg: /^#[0-9A-Fa-f]{6}$/.test(String(req.body?.accent_bg || '')) ? String(req.body.accent_bg) : '#EFF6FF',
        display_order: Math.max(0, Number(req.body?.display_order) || 0),
        is_active: req.body?.is_active !== false,
        updated_at: new Date().toISOString(),
      };
      const { data, error } = await supabaseAdmin!.from('categories').update(payload).eq('id', req.params.id).select().single();
      if (error) throw error;
      await logAudit(req.adminUser!.email!, 'update', 'category', data.id, { name });
      return res.json({ category: data });
    } catch (err: any) {
      return res.status(500).json({ error: err.message || 'Erro ao atualizar categoria.' });
    }
  });

  app.delete('/api/admin/categories/:id', requireAdmin, async (req: AdminRequest, res) => {
    try {
      const { error } = await supabaseAdmin!.from('categories').delete().eq('id', req.params.id);
      if (error) throw error;
      await logAudit(req.adminUser!.email!, 'delete', 'category', String(req.params.id));
      return res.json({ ok: true });
    } catch (err: any) {
      return res.status(500).json({ error: err.message || 'Erro ao excluir categoria.' });
    }
  });

  // CRUD Banners
  app.post('/api/admin/banners', requireAdmin, async (req: AdminRequest, res) => {
    try {
      const payload = {
        title: String(req.body?.title || '').trim().slice(0, 140),
        highlight_text: String(req.body?.highlight_text || '').trim().slice(0, 140),
        subtitle: String(req.body?.subtitle || '').trim().slice(0, 400),
        kicker: String(req.body?.kicker || '').trim().slice(0, 80),
        cta_text: String(req.body?.cta_text || 'Comprar Agora').trim().slice(0, 60),
        cta_link: String(req.body?.cta_link || '#produtos').trim().slice(0, 200),
        secondary_cta_text: String(req.body?.secondary_cta_text || '').trim().slice(0, 60),
        secondary_cta_link: String(req.body?.secondary_cta_link || '').trim().slice(0, 200),
        discount_badge: String(req.body?.discount_badge || '').trim().slice(0, 40),
        desktop_image_url: sanitizeMediaUrl(String(req.body?.desktop_image_url || '')),
        mobile_image_url: sanitizeMediaUrl(String(req.body?.mobile_image_url || '')),
        background_color: String(req.body?.background_color || '#070B14').slice(0, 20),
        text_color: String(req.body?.text_color || '#FFFFFF').slice(0, 20),
        button_color: String(req.body?.button_color || '#2563EB').slice(0, 20),
        text_position: ['left', 'center', 'right'].includes(String(req.body?.text_position)) ? req.body.text_position : 'left',
        display_order: Math.max(0, Number(req.body?.display_order) || 0),
        is_active: req.body?.is_active !== false,
        placement: req.body?.placement === 'mid_promo' ? 'mid_promo' : 'hero',
      };
      if (!payload.title) return res.status(400).json({ error: 'Título do banner é obrigatório.' });
      const { data, error } = await supabaseAdmin!.from('banners').insert(payload).select().single();
      if (error) throw error;
      await logAudit(req.adminUser!.email!, 'create', 'banner', data.id, { title: data.title });
      return res.status(201).json({ banner: data });
    } catch (err: any) {
      return res.status(500).json({ error: err.message || 'Erro ao criar banner.' });
    }
  });

  app.put('/api/admin/banners/:id', requireAdmin, async (req: AdminRequest, res) => {
    try {
      const payload = {
        title: String(req.body?.title || '').trim().slice(0, 140),
        highlight_text: String(req.body?.highlight_text || '').trim().slice(0, 140),
        subtitle: String(req.body?.subtitle || '').trim().slice(0, 400),
        kicker: String(req.body?.kicker || '').trim().slice(0, 80),
        cta_text: String(req.body?.cta_text || 'Comprar Agora').trim().slice(0, 60),
        cta_link: String(req.body?.cta_link || '#produtos').trim().slice(0, 200),
        secondary_cta_text: String(req.body?.secondary_cta_text || '').trim().slice(0, 60),
        secondary_cta_link: String(req.body?.secondary_cta_link || '').trim().slice(0, 200),
        discount_badge: String(req.body?.discount_badge || '').trim().slice(0, 40),
        desktop_image_url: sanitizeMediaUrl(String(req.body?.desktop_image_url || '')),
        mobile_image_url: sanitizeMediaUrl(String(req.body?.mobile_image_url || '')),
        background_color: String(req.body?.background_color || '#070B14').slice(0, 20),
        text_color: String(req.body?.text_color || '#FFFFFF').slice(0, 20),
        button_color: String(req.body?.button_color || '#2563EB').slice(0, 20),
        text_position: ['left', 'center', 'right'].includes(String(req.body?.text_position)) ? req.body.text_position : 'left',
        display_order: Math.max(0, Number(req.body?.display_order) || 0),
        is_active: req.body?.is_active !== false,
        placement: req.body?.placement === 'mid_promo' ? 'mid_promo' : 'hero',
        updated_at: new Date().toISOString(),
      };
      const { data, error } = await supabaseAdmin!.from('banners').update(payload).eq('id', req.params.id).select().single();
      if (error) throw error;
      await logAudit(req.adminUser!.email!, 'update', 'banner', data.id, { title: data.title });
      return res.json({ banner: data });
    } catch (err: any) {
      return res.status(500).json({ error: err.message || 'Erro ao atualizar banner.' });
    }
  });

  app.delete('/api/admin/banners/:id', requireAdmin, async (req: AdminRequest, res) => {
    try {
      const { error } = await supabaseAdmin!.from('banners').delete().eq('id', req.params.id);
      if (error) throw error;
      await logAudit(req.adminUser!.email!, 'delete', 'banner', String(req.params.id));
      return res.json({ ok: true });
    } catch (err: any) {
      return res.status(500).json({ error: err.message || 'Erro ao excluir banner.' });
    }
  });

  // Identidade Visual & Editor Visual (Rascunho / Publicar / Histórico)
  app.put('/api/admin/visual-settings/draft', requireAdmin, async (req: AdminRequest, res) => {
    try {
      const draftVisual = req.body?.draftVisual;
      const label = String(req.body?.label || 'Rascunho salvo').slice(0, 100);
      if (!draftVisual) return res.status(400).json({ error: 'Dados visuais inválidos.' });

      const { data: current } = await supabaseAdmin!.from('store_settings').select('visual_history, draft_visual').eq('id', 'main').single();
      const history = Array.isArray(current?.visual_history) ? current.visual_history : [];
      const updatedHistory = [
        {
          id: `hist-${Date.now()}`,
          label,
          saved_at: new Date().toISOString(),
          snapshot: current?.draft_visual || draftVisual,
        },
        ...history,
      ].slice(0, 15);

      const { error } = await supabaseAdmin!
        .from('store_settings')
        .update({
          draft_visual: draftVisual,
          visual_history: updatedHistory,
          updated_at: new Date().toISOString(),
        })
        .eq('id', 'main');

      if (error) throw error;
      await logAudit(req.adminUser!.email!, 'save_draft', 'visual_settings', 'main', { label });
      return res.json({ draftVisual, visualHistory: updatedHistory });
    } catch (err: any) {
      return res.status(500).json({ error: err.message || 'Erro ao salvar rascunho.' });
    }
  });

  app.post('/api/admin/visual-settings/publish', requireAdmin, async (req: AdminRequest, res) => {
    try {
      const visualToPublish = req.body?.visualSettings;
      const { data: current } = await supabaseAdmin!.from('store_settings').select('*').eq('id', 'main').single();
      const targetVisual = visualToPublish || current?.draft_visual;
      const history = Array.isArray(current?.visual_history) ? current.visual_history : [];

      const updatedHistory = [
        {
          id: `pub-${Date.now()}`,
          label: 'Versão publicada anterior',
          saved_at: new Date().toISOString(),
          snapshot: current?.published_visual || targetVisual,
        },
        ...history,
      ].slice(0, 15);

      const { error } = await supabaseAdmin!
        .from('store_settings')
        .update({
          published_visual: targetVisual,
          draft_visual: targetVisual,
          visual_history: updatedHistory,
          updated_at: new Date().toISOString(),
        })
        .eq('id', 'main');

      if (error) throw error;
      await logAudit(req.adminUser!.email!, 'publish', 'visual_settings', 'main');
      return res.json({ publishedVisual: targetVisual, draftVisual: targetVisual, visualHistory: updatedHistory });
    } catch (err: any) {
      return res.status(500).json({ error: err.message || 'Erro ao publicar alterações visuais.' });
    }
  });

  // Configurações do WhatsApp
  app.put('/api/admin/whatsapp-settings', requireAdmin, async (req: AdminRequest, res) => {
    try {
      const whatsappConfig = req.body?.whatsappSettings;
      if (!whatsappConfig) return res.status(400).json({ error: 'Configurações do WhatsApp inválidas.' });

      const { error } = await supabaseAdmin!
        .from('store_settings')
        .update({ whatsapp_config: whatsappConfig, updated_at: new Date().toISOString() })
        .eq('id', 'main');

      if (error) throw error;
      await logAudit(req.adminUser!.email!, 'update', 'whatsapp_settings', 'main', {
        main_number: whatsappConfig.main_number,
      });
      return res.json({ whatsappSettings: whatsappConfig });
    } catch (err: any) {
      return res.status(500).json({ error: err.message || 'Erro ao salvar configurações do WhatsApp.' });
    }
  });

  // Configurações Gerais & SEO
  app.put('/api/admin/general-settings', requireAdmin, async (req: AdminRequest, res) => {
    try {
      const generalConfig = req.body?.generalSettings;
      if (!generalConfig) return res.status(400).json({ error: 'Configurações gerais inválidas.' });

      const { error } = await supabaseAdmin!
        .from('store_settings')
        .update({ general_config: generalConfig, updated_at: new Date().toISOString() })
        .eq('id', 'main');

      if (error) throw error;
      await logAudit(req.adminUser!.email!, 'update', 'general_settings', 'main');
      return res.json({ generalSettings: generalConfig });
    } catch (err: any) {
      return res.status(500).json({ error: err.message || 'Erro ao salvar configurações gerais.' });
    }
  });

  // Moderação de Avaliações
  app.put('/api/admin/reviews/:id', requireAdmin, async (req: AdminRequest, res) => {
    try {
      const status = ['pending', 'approved', 'rejected'].includes(String(req.body?.status))
        ? String(req.body.status)
        : 'approved';
      const adminReply = String(req.body?.admin_reply || '').trim().slice(0, 1000);

      const { data, error } = await supabaseAdmin!
        .from('reviews')
        .update({ status, admin_reply: adminReply, updated_at: new Date().toISOString() })
        .eq('id', req.params.id)
        .select()
        .single();

      if (error) throw error;
      await logAudit(req.adminUser!.email!, 'moderate', 'review', data.id, { status });
      return res.json({ review: data });
    } catch (err: any) {
      return res.status(500).json({ error: err.message || 'Erro ao atualizar avaliação.' });
    }
  });

  app.delete('/api/admin/reviews/:id', requireAdmin, async (req: AdminRequest, res) => {
    try {
      const { error } = await supabaseAdmin!.from('reviews').delete().eq('id', req.params.id);
      if (error) throw error;
      await logAudit(req.adminUser!.email!, 'delete', 'review', String(req.params.id));
      return res.json({ ok: true });
    } catch (err: any) {
      return res.status(500).json({ error: err.message || 'Erro ao excluir avaliação.' });
    }
  });

  // Vite Dev Middleware or Static Production Build
  const isProd = process.env.NODE_ENV === 'production' && fs.existsSync(path.join(__dirname, 'dist'));
  if (isProd) {
    const distPath = path.join(__dirname, 'dist');
    app.use(express.static(distPath, { index: false }));
    app.get('*', async (_req, res) => {
      try {
        const template = fs.readFileSync(path.join(distPath, 'index.html'), 'utf-8');
        const payload = await getPublicConfigPayload();
        res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
        res.setHeader('Pragma', 'no-cache');
        res.setHeader('Expires', '0');
        res.status(200).type('html').send(injectPublicConfigIntoHtml(template, payload));
      } catch {
        res.sendFile(path.join(distPath, 'index.html'));
      }
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });

    app.use(async (req, res, next) => {
      const accept = String(req.headers.accept || '');
      const isHtmlRoute =
        req.method === 'GET' &&
        !req.path.startsWith('/api/') &&
        !req.path.startsWith('/@') &&
        !req.path.startsWith('/src/') &&
        !req.path.startsWith('/node_modules/') &&
        !path.extname(req.path) &&
        accept.includes('text/html');

      if (!isHtmlRoute) {
        return next();
      }

      try {
        const rawHtml = fs.readFileSync(path.join(__dirname, 'index.html'), 'utf-8');
        const transformed = await vite.transformIndexHtml(req.originalUrl, rawHtml);
        const payload = await getPublicConfigPayload();
        res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
        res.setHeader('Pragma', 'no-cache');
        res.setHeader('Expires', '0');
        return res.status(200).type('html').send(injectPublicConfigIntoHtml(transformed, payload));
      } catch (err) {
        vite.ssrFixStacktrace(err as Error);
        return next(err);
      }
    });

    app.use(vite.middlewares);
  }

  const port = Number(process.env.PORT || 3000);
  app.listen(port, '0.0.0.0', () => {
    console.log(`VoltHub server listening on http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
