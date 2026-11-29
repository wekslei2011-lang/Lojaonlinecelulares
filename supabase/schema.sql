-- ============================================================================
-- VoltHub Eletrônicos — Schema Completo Supabase (PostgreSQL + RLS + Storage)
-- Execute este script no SQL Editor do seu projeto Supabase.
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- Helper para verificar administrador autorizado exclusivamente por Gmail verificado
CREATE OR REPLACE FUNCTION public.is_authorized_admin()
RETURNS BOOLEAN
LANGUAGE SQL
STABLE
AS $$
  SELECT COALESCE(
    LOWER(auth.jwt() ->> 'email') = 'wekslei8@gmail.com'
    AND (auth.jwt() ->> 'email_verified')::boolean IS TRUE,
    FALSE
  );
$$;

-- 1. Categorias
CREATE TABLE IF NOT EXISTS public.categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  description TEXT DEFAULT '',
  image_url TEXT DEFAULT '',
  icon_name TEXT DEFAULT 'Smartphone',
  accent_bg TEXT DEFAULT '#EFF6FF',
  display_order INTEGER NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Produtos
CREATE TABLE IF NOT EXISTS public.products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  brand TEXT NOT NULL DEFAULT 'VoltHub',
  category_id UUID REFERENCES public.categories(id) ON DELETE SET NULL,
  category_name TEXT NOT NULL DEFAULT 'Smartphones',
  short_description TEXT DEFAULT '',
  description TEXT NOT NULL DEFAULT '',
  specs JSONB NOT NULL DEFAULT '[]'::jsonb,
  images JSONB NOT NULL DEFAULT '[]'::jsonb,
  original_price NUMERIC(12, 2) NOT NULL DEFAULT 0,
  promo_price NUMERIC(12, 2),
  stock_quantity INTEGER NOT NULL DEFAULT 10,
  in_stock BOOLEAN NOT NULL DEFAULT TRUE,
  color_variations JSONB NOT NULL DEFAULT '[]'::jsonb,
  model_variations JSONB NOT NULL DEFAULT '[]'::jsonb,
  is_featured BOOLEAN NOT NULL DEFAULT FALSE,
  is_published BOOLEAN NOT NULL DEFAULT TRUE,
  promo_badge TEXT DEFAULT '',
  whatsapp_custom_number TEXT DEFAULT '',
  whatsapp_custom_message TEXT DEFAULT '',
  display_order INTEGER NOT NULL DEFAULT 0,
  views_count INTEGER NOT NULL DEFAULT 0,
  whatsapp_clicks_count INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Banners
CREATE TABLE IF NOT EXISTS public.banners (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  highlight_text TEXT DEFAULT '',
  subtitle TEXT DEFAULT '',
  kicker TEXT DEFAULT '',
  cta_text TEXT DEFAULT 'Comprar Agora',
  cta_link TEXT DEFAULT '#produtos',
  secondary_cta_text TEXT DEFAULT '',
  secondary_cta_link TEXT DEFAULT '',
  discount_badge TEXT DEFAULT '',
  desktop_image_url TEXT NOT NULL DEFAULT '',
  mobile_image_url TEXT DEFAULT '',
  background_color TEXT NOT NULL DEFAULT '#070B14',
  text_color TEXT NOT NULL DEFAULT '#FFFFFF',
  button_color TEXT NOT NULL DEFAULT '#2563EB',
  text_position TEXT NOT NULL DEFAULT 'left', -- 'left' | 'center' | 'right'
  display_order INTEGER NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  placement TEXT NOT NULL DEFAULT 'hero', -- 'hero' | 'mid_promo'
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Avaliações de Clientes
CREATE TABLE IF NOT EXISTS public.reviews (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  customer_name TEXT NOT NULL,
  rating INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),
  comment TEXT NOT NULL,
  admin_reply TEXT DEFAULT '',
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. Configurações de Identidade Visual & Editor Visual (Rascunho + Publicado + Histórico)
CREATE TABLE IF NOT EXISTS public.store_settings (
  id TEXT PRIMARY KEY DEFAULT 'main',
  published_visual JSONB NOT NULL,
  draft_visual JSONB NOT NULL,
  visual_history JSONB NOT NULL DEFAULT '[]'::jsonb,
  whatsapp_config JSONB NOT NULL,
  general_config JSONB NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 6. Eventos de Analytics (Visualizações e Cliques no WhatsApp por Período)
CREATE TABLE IF NOT EXISTS public.analytics_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_type TEXT NOT NULL CHECK (event_type IN ('product_view', 'whatsapp_click', 'page_view')),
  product_id UUID REFERENCES public.products(id) ON DELETE SET NULL,
  source TEXT DEFAULT 'storefront',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 7. Histórico de Alterações Administrativas (Audit Log)
CREATE TABLE IF NOT EXISTS public.admin_audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  admin_email TEXT NOT NULL,
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id TEXT DEFAULT '',
  details JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Índices para performance
CREATE INDEX IF NOT EXISTS idx_products_published_order ON public.products (is_published, display_order);
CREATE INDEX IF NOT EXISTS idx_products_category ON public.products (category_id);
CREATE INDEX IF NOT EXISTS idx_reviews_product_status ON public.reviews (product_id, status);
CREATE INDEX IF NOT EXISTS idx_analytics_created_at ON public.analytics_events (created_at DESC, event_type);

-- Habilitar Row Level Security (RLS)
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.banners ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.store_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.analytics_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_audit_logs ENABLE ROW LEVEL SECURITY;

-- Políticas Públicas de Leitura (apenas itens publicados/ativos/aprovados)
DROP POLICY IF EXISTS "Public read active categories" ON public.categories;
CREATE POLICY "Public read active categories" ON public.categories
  FOR SELECT USING (is_active = TRUE OR public.is_authorized_admin());

DROP POLICY IF EXISTS "Public read published products" ON public.products;
CREATE POLICY "Public read published products" ON public.products
  FOR SELECT USING (is_published = TRUE OR public.is_authorized_admin());

DROP POLICY IF EXISTS "Public read active banners" ON public.banners;
CREATE POLICY "Public read active banners" ON public.banners
  FOR SELECT USING (is_active = TRUE OR public.is_authorized_admin());

DROP POLICY IF EXISTS "Public read approved reviews" ON public.reviews;
CREATE POLICY "Public read approved reviews" ON public.reviews
  FOR SELECT USING (status = 'approved' OR public.is_authorized_admin());

DROP POLICY IF EXISTS "Public insert pending review" ON public.reviews;
CREATE POLICY "Public insert pending review" ON public.reviews
  FOR INSERT WITH CHECK (status = 'pending' AND rating >= 1 AND rating <= 5);

DROP POLICY IF EXISTS "Public read store settings" ON public.store_settings;
CREATE POLICY "Public read store settings" ON public.store_settings
  FOR SELECT USING (TRUE);

DROP POLICY IF EXISTS "Public insert analytics events" ON public.analytics_events;
CREATE POLICY "Public insert analytics events" ON public.analytics_events
  FOR INSERT WITH CHECK (event_type IN ('product_view', 'whatsapp_click', 'page_view'));

-- Políticas Exclusivas do Administrador (wekslei8@gmail.com)
DROP POLICY IF EXISTS "Admin all categories" ON public.categories;
CREATE POLICY "Admin all categories" ON public.categories
  FOR ALL USING (public.is_authorized_admin()) WITH CHECK (public.is_authorized_admin());

DROP POLICY IF EXISTS "Admin all products" ON public.products;
CREATE POLICY "Admin all products" ON public.products
  FOR ALL USING (public.is_authorized_admin()) WITH CHECK (public.is_authorized_admin());

DROP POLICY IF EXISTS "Admin all banners" ON public.banners;
CREATE POLICY "Admin all banners" ON public.banners
  FOR ALL USING (public.is_authorized_admin()) WITH CHECK (public.is_authorized_admin());

DROP POLICY IF EXISTS "Admin all reviews" ON public.reviews;
CREATE POLICY "Admin all reviews" ON public.reviews
  FOR ALL USING (public.is_authorized_admin()) WITH CHECK (public.is_authorized_admin());

DROP POLICY IF EXISTS "Admin all store_settings" ON public.store_settings;
CREATE POLICY "Admin all store_settings" ON public.store_settings
  FOR ALL USING (public.is_authorized_admin()) WITH CHECK (public.is_authorized_admin());

DROP POLICY IF EXISTS "Admin read analytics_events" ON public.analytics_events;
CREATE POLICY "Admin read analytics_events" ON public.analytics_events
  FOR SELECT USING (public.is_authorized_admin());

DROP POLICY IF EXISTS "Admin all audit logs" ON public.admin_audit_logs;
CREATE POLICY "Admin all audit logs" ON public.admin_audit_logs
  FOR ALL USING (public.is_authorized_admin()) WITH CHECK (public.is_authorized_admin());

-- Bucket de Storage para imagens enviadas pelo painel administrativo
INSERT INTO storage.buckets (id, name, public)
VALUES ('store-media', 'store-media', TRUE)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "Public view store media" ON storage.objects;
CREATE POLICY "Public view store media" ON storage.objects
  FOR SELECT USING (bucket_id = 'store-media');

DROP POLICY IF EXISTS "Admin manage store media" ON storage.objects;
CREATE POLICY "Admin manage store media" ON storage.objects
  FOR ALL USING (bucket_id = 'store-media' AND public.is_authorized_admin())
  WITH CHECK (bucket_id = 'store-media' AND public.is_authorized_admin());
