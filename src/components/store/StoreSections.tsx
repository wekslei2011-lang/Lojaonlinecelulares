import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Award,
  ChevronDown,
  Headset,
  MessageCircle,
  RefreshCw,
  Search,
  ShieldCheck,
  Truck,
  X,
} from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { calculateDiscountPercent, getEffectivePrice, sanitizeLinkUrl, sanitizeMediaUrl } from '../../lib/format';
import { buildWhatsAppUrl } from '../../lib/whatsapp';
import type { SectionConfig } from '../../types/store';
import { DynamicIcon } from './DynamicIcon';
import { HeroCarousel } from './HeroCarousel';
import { ProductCard } from './ProductCard';

function getPaddingClass(p: SectionConfig['padding_y']) {
  if (p === 'compact') return 'py-6 sm:py-8';
  if (p === 'spacious') return 'py-14 sm:py-20';
  return 'py-10 sm:py-14';
}

export function StoreSections({
  filterOpenTrigger,
  onSelectSectionInEditor,
  selectedSectionId,
}: {
  filterOpenTrigger?: number;
  onSelectSectionInEditor?: (id: string) => void;
  selectedSectionId?: string;
}) {
  const {
    products,
    categories,
    banners,
    visualSettings,
    whatsappSettings,
    generalSettings,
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
    trackEvent,
  } = useStore();

  const [openFaqId, setOpenFaqId] = useState<string | null>(generalSettings.faqs?.[0]?.id || null);
  const [showMobileFilters, setShowMobileFilters] = useState(false);

  React.useEffect(() => {
    if (filterOpenTrigger && filterOpenTrigger > 0) {
      setShowMobileFilters(true);
    }
  }, [filterOpenTrigger]);

  const primaryColor = visualSettings.primary_color || '#2563EB';
  const brands = useMemo(() => {
    const set = new Set(products.map((p) => p.brand).filter(Boolean));
    return Array.from(set).sort();
  }, [products]);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = products.filter((p) => {
      if (!p.is_published && !onSelectSectionInEditor) return false;
      if (selectedCategorySlug !== 'all') {
        const cat = categories.find((c) => c.slug === selectedCategorySlug);
        if (cat && p.category_id !== cat.id && p.category_name.toLowerCase() !== cat.name.toLowerCase()) {
          return false;
        }
      }
      if (selectedBrand !== 'all' && p.brand !== selectedBrand) return false;
      const effective = getEffectivePrice(p.original_price, p.promo_price);
      if (priceMax !== null && effective > priceMax) return false;
      if (onlyDeals && calculateDiscountPercent(p.original_price, p.promo_price) <= 0) return false;
      if (q) {
        const hay = `${p.name} ${p.brand} ${p.category_name} ${p.short_description}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (sortBy === 'price_asc') {
      return [...list].sort(
        (a, b) => getEffectivePrice(a.original_price, a.promo_price) - getEffectivePrice(b.original_price, b.promo_price)
      );
    }
    if (sortBy === 'price_desc') {
      return [...list].sort(
        (a, b) => getEffectivePrice(b.original_price, b.promo_price) - getEffectivePrice(a.original_price, a.promo_price)
      );
    }
    return list;
  }, [products, categories, selectedCategorySlug, selectedBrand, priceMax, onlyDeals, searchQuery, sortBy, onSelectSectionInEditor]);

  const midBanner = banners.find((b) => b.is_active && b.placement === 'mid_promo');

  const wrapEditorHighlight = (sec: SectionConfig, content: React.ReactNode) => {
    if (!onSelectSectionInEditor) return content;
    const isSelected = selectedSectionId === sec.id;
    return (
      <div
        key={sec.id}
        onClick={(e) => {
          e.stopPropagation();
          onSelectSectionInEditor(sec.id);
        }}
        className={`relative cursor-pointer transition-all ${
          isSelected ? 'ring-2 ring-blue-600 ring-offset-2' : 'hover:ring-1 hover:ring-blue-400/60'
        }`}
      >
        {isSelected && (
          <span className="absolute top-2 right-2 z-30 bg-blue-600 text-white text-[10px] font-bold px-2.5 py-1 rounded-md shadow">
            Editando: {sec.label}
          </span>
        )}
        {content}
      </div>
    );
  };

  return (
    <main>
      {visualSettings.sections
        .filter((sec) => sec.enabled)
        .map((sec) => {
          const pad = getPaddingClass(sec.padding_y);

          if (sec.type === 'hero') {
            return wrapEditorHighlight(sec, <HeroCarousel key={sec.id} />);
          }

          if (sec.type === 'benefits') {
            const items = [
              { icon: Truck, title: 'Frete Rápido', desc: 'Envio expresso para todo o Brasil' },
              { icon: RefreshCw, title: 'Garantia & Troca', desc: '7 dias para troca facilitada' },
              { icon: ShieldCheck, title: '100% Originais', desc: 'Produtos lacrados com Nota Fiscal' },
              { icon: Headset, title: 'Suporte Humano', desc: 'Atendimento direto pelo WhatsApp' },
            ];
            return wrapEditorHighlight(
              sec,
              <section
                key={sec.id}
                className="border-b border-slate-100 bg-white"
                style={{ backgroundColor: sec.bg_color || '#FFFFFF' }}
              >
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-6">
                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
                    {items.map((item) => {
                      const Icon = item.icon;
                      return (
                        <div key={item.title} className="flex items-center gap-3">
                          <span
                            className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
                            style={{ backgroundColor: `${primaryColor}14`, color: primaryColor }}
                          >
                            <Icon className="w-5 h-5" />
                          </span>
                          <div className="min-w-0">
                            <p className="font-display font-semibold text-xs sm:text-sm text-slate-900 truncate">
                              {item.title}
                            </p>
                            <p className="text-[11px] sm:text-xs text-slate-500 truncate">{item.desc}</p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </section>
            );
          }

          if (sec.type === 'categories') {
            return wrapEditorHighlight(
              sec,
              <section
                key={sec.id}
                id="categorias"
                className={pad}
                style={{ backgroundColor: sec.bg_color || '#FFFFFF' }}
              >
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                  <div className="flex items-end justify-between gap-4 mb-6">
                    <div>
                      <h2 className="font-display font-bold text-xl sm:text-2xl lg:text-3xl text-slate-950">
                        {sec.title}
                      </h2>
                      {sec.subtitle && <p className="text-sm text-slate-500 mt-1">{sec.subtitle}</p>}
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedCategorySlug('all');
                        document.getElementById('produtos')?.scrollIntoView({ behavior: 'smooth' });
                      }}
                      className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold hover:underline whitespace-nowrap shrink-0"
                      style={{ color: primaryColor }}
                    >
                      <span>{sec.cta_text || 'Ver Todas'}</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>

                  {/* Mobile Horizontal Icon Circles (Reference Image 4) */}
                  <div className="flex sm:hidden items-start gap-4 overflow-x-auto pb-2 -mx-1 px-1">
                    {categories
                      .filter((c) => c.is_active)
                      .map((cat) => {
                        const active = selectedCategorySlug === cat.slug;
                        return (
                          <button
                            key={cat.id}
                            type="button"
                            onClick={() => {
                              setSelectedCategorySlug(active ? 'all' : cat.slug);
                              document.getElementById('produtos')?.scrollIntoView({ behavior: 'smooth' });
                            }}
                            className="flex flex-col items-center gap-2 min-w-[68px] shrink-0"
                          >
                            <span
                              className={`w-14 h-14 rounded-full flex items-center justify-center border transition-all ${
                                active ? 'text-white shadow-md scale-105' : 'bg-slate-50 border-slate-200 text-slate-700'
                              }`}
                              style={active ? { backgroundColor: primaryColor, borderColor: primaryColor } : undefined}
                            >
                              <DynamicIcon name={cat.icon_name} className="w-6 h-6" />
                            </span>
                            <span
                              className={`text-[11px] font-medium text-center leading-tight ${
                                active ? 'text-blue-600 font-semibold' : 'text-slate-600'
                              }`}
                            >
                              {cat.name}
                            </span>
                          </button>
                        );
                      })}
                  </div>

                  {/* Desktop & Tablet Tinted Category Cards (Reference Image 1 & 3) */}
                  <div className="hidden sm:grid sm:grid-cols-3 lg:grid-cols-6 gap-4">
                    {categories
                      .filter((c) => c.is_active)
                      .map((cat) => {
                        const active = selectedCategorySlug === cat.slug;
                        const catImg = sanitizeMediaUrl(cat.image_url);
                        return (
                          <button
                            key={cat.id}
                            type="button"
                            onClick={() => {
                              setSelectedCategorySlug(active ? 'all' : cat.slug);
                              document.getElementById('produtos')?.scrollIntoView({ behavior: 'smooth' });
                            }}
                            className={`group text-left p-4 border transition-all flex flex-col justify-between gap-3 hover:-translate-y-0.5 hover:shadow-md ${
                              active ? 'ring-2 ring-offset-1' : 'border-slate-200/80'
                            }`}
                            style={{
                              backgroundColor: cat.accent_bg || '#EFF6FF',
                              borderRadius: 'var(--store-radius, 14px)',
                              borderColor: active ? primaryColor : undefined,
                            }}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-display font-bold text-sm text-slate-900 leading-tight">
                                {cat.name}
                              </span>
                              <span
                                className="w-7 h-7 rounded-lg bg-white/80 flex items-center justify-center shrink-0"
                                style={{ color: primaryColor }}
                              >
                                <DynamicIcon name={cat.icon_name} className="w-4 h-4" />
                              </span>
                            </div>

                            <div className="aspect-4/3 rounded-xl overflow-hidden bg-white/80 flex items-center justify-center p-2">
                              {catImg ? (
                                <img
                                  src={catImg}
                                  alt={cat.name}
                                  referrerPolicy="no-referrer"
                                  className="w-full h-full object-contain group-hover:scale-105 transition-transform"
                                />
                              ) : (
                                <DynamicIcon name={cat.icon_name} className="w-8 h-8 text-slate-400" />
                              )}
                            </div>

                            <span
                              className="inline-flex items-center gap-1 text-xs font-semibold"
                              style={{ color: primaryColor }}
                            >
                              Explorar <ArrowRight className="w-3.5 h-3.5" />
                            </span>
                          </button>
                        );
                      })}
                  </div>
                </div>
              </section>
            );
          }

          if (sec.type === 'featured_products') {
            return wrapEditorHighlight(
              sec,
              <section
                key={sec.id}
                id="produtos"
                className={pad}
                style={{ backgroundColor: sec.bg_color || '#FFFFFF' }}
              >
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                  <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
                    <div>
                      <h2 className="font-display font-bold text-xl sm:text-2xl lg:text-3xl text-slate-950">
                        {sec.title}
                      </h2>
                      {sec.subtitle && <p className="text-sm text-slate-500 mt-1">{sec.subtitle}</p>}
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setShowMobileFilters((v) => !v)}
                        className="lg:hidden inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700"
                      >
                        Filtros {selectedCategorySlug !== 'all' || selectedBrand !== 'all' || onlyDeals ? '• Ativos' : ''}
                      </button>
                    </div>
                  </div>

                  {/* Smart Search + Filters Bar */}
                  <div
                    className={`${
                      showMobileFilters ? 'block' : 'hidden lg:block'
                    } bg-slate-50 border border-slate-200/80 p-3.5 sm:p-4 mb-7`}
                    style={{ borderRadius: 'var(--store-radius, 14px)' }}
                  >
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 items-center">
                      <div className="lg:col-span-4 relative">
                        <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          value={searchQuery}
                          onChange={(e) => setSearchQuery(e.target.value)}
                          placeholder="Buscar produto, marca ou modelo..."
                          className="w-full pl-10 pr-8 py-2.5 bg-white border border-slate-200 rounded-xl text-sm outline-none focus:border-blue-500"
                        />
                        {searchQuery && (
                          <button
                            type="button"
                            onClick={() => setSearchQuery('')}
                            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        )}
                      </div>

                      <div className="lg:col-span-2">
                        <select
                          aria-label="Filtrar por categoria"
                          value={selectedCategorySlug}
                          onChange={(e) => setSelectedCategorySlug(e.target.value)}
                          className="w-full px-3 py-2.5 bg-white border border-slate-200 rounded-xl text-sm text-slate-700 outline-none focus:border-blue-500"
                        >
                          <option value="all">Todas Categorias</option>
                          {categories
                            .filter((c) => c.is_active)
                            .map((c) => (
                              <option key={c.id} value={c.slug}>
                                {c.name}
                              </option>
                            ))}
                        </select>
                      </div>

                      <div className="lg:col-span-2">
                        <select
                          aria-label="Filtrar por marca"
                          value={selectedBrand}
                          onChange={(e) => setSelectedBrand(e.target.value)}
                          className="w-full px-3 py-2.5 bg-white border border-slate-200 rounded-xl text-sm text-slate-700 outline-none focus:border-blue-500"
                        >
                          <option value="all">Todas Marcas</option>
                          {brands.map((b) => (
                            <option key={b} value={b}>
                              {b}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="lg:col-span-2">
                        <select
                          aria-label="Filtrar por preço máximo"
                          value={priceMax === null ? '' : String(priceMax)}
                          onChange={(e) => setPriceMax(e.target.value ? Number(e.target.value) : null)}
                          className="w-full px-3 py-2.5 bg-white border border-slate-200 rounded-xl text-sm text-slate-700 outline-none focus:border-blue-500"
                        >
                          <option value="">Qualquer Preço</option>
                          <option value="500">Até R$ 500</option>
                          <option value="1500">Até R$ 1.500</option>
                          <option value="3500">Até R$ 3.500</option>
                          <option value="9000">Até R$ 9.000</option>
                        </select>
                      </div>

                      <div className="lg:col-span-2 flex items-center gap-2">
                        <select
                          aria-label="Ordenar produtos"
                          value={sortBy}
                          onChange={(e) => setSortBy(e.target.value as any)}
                          className="w-full px-3 py-2.5 bg-white border border-slate-200 rounded-xl text-sm text-slate-700 outline-none focus:border-blue-500"
                        >
                          <option value="featured">Mais Relevantes</option>
                          <option value="price_asc">Menor Preço</option>
                          <option value="price_desc">Maior Preço</option>
                        </select>
                      </div>
                    </div>

                    {/* Quick filter toggles */}
                    <div className="flex flex-wrap items-center justify-between gap-2 mt-3 pt-3 border-t border-slate-200/70">
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setOnlyDeals(!onlyDeals)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                            onlyDeals
                              ? 'text-white'
                              : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
                          }`}
                          style={onlyDeals ? { backgroundColor: primaryColor } : undefined}
                        >
                          Somente em Promoção
                        </button>
                        {(selectedCategorySlug !== 'all' ||
                          selectedBrand !== 'all' ||
                          priceMax !== null ||
                          onlyDeals ||
                          searchQuery) && (
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedCategorySlug('all');
                              setSelectedBrand('all');
                              setPriceMax(null);
                              setOnlyDeals(false);
                              setSearchQuery('');
                            }}
                            className="px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-600 hover:text-slate-900 underline"
                          >
                            Limpar filtros
                          </button>
                        )}
                      </div>
                      <span className="text-xs text-slate-500 tabular-nums">
                        {filteredProducts.length} {filteredProducts.length === 1 ? 'produto' : 'produtos'}
                      </span>
                    </div>
                  </div>

                  {filteredProducts.length === 0 ? (
                    <div className="text-center py-16 bg-slate-50 rounded-2xl border border-slate-200/80">
                      <p className="font-display font-semibold text-slate-800 text-lg">
                        Nenhum produto encontrado com esses filtros.
                      </p>
                      <p className="text-sm text-slate-500 mt-1">
                        Tente limpar a busca ou selecionar outra categoria.
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedCategorySlug('all');
                          setSelectedBrand('all');
                          setPriceMax(null);
                          setOnlyDeals(false);
                          setSearchQuery('');
                        }}
                        className="mt-4 px-5 py-2.5 rounded-xl text-sm font-semibold text-white"
                        style={{ backgroundColor: primaryColor }}
                      >
                        Mostrar Todos os Produtos
                      </button>
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3.5 sm:gap-5 lg:gap-6">
                      {filteredProducts.map((product) => (
                        <ProductCard key={product.id} product={product} />
                      ))}
                    </div>
                  )}
                </div>
              </section>
            );
          }

          if (sec.type === 'promo_banner') {
            const promoImg = sanitizeMediaUrl(midBanner?.desktop_image_url || sec.extra_image_url);
            const title = midBanner?.title || sec.title;
            const subtitle = midBanner?.subtitle || sec.subtitle;
            const ctaText = midBanner?.cta_text || sec.cta_text || 'Ver Acessórios';
            const kicker = midBanner?.kicker || 'TRABALHE COM PERFORMANCE';
            const bgColor = midBanner?.background_color || '#0B1120';

            return wrapEditorHighlight(
              sec,
              <section key={sec.id} id="ofertas" className={pad} style={{ backgroundColor: sec.bg_color || '#FFFFFF' }}>
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                  <div
                    className="relative overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-center text-white shadow-xl"
                    style={{ backgroundColor: bgColor, borderRadius: 'var(--store-radius, 18px)' }}
                  >
                    <div className="lg:col-span-6 p-7 sm:p-10 lg:p-12 space-y-4 z-10">
                      <p className="text-xs font-bold uppercase tracking-[0.16em] text-blue-400">{kicker}</p>
                      <h2 className="font-display font-extrabold text-2xl sm:text-3xl lg:text-4xl leading-tight text-balance">
                        {title}
                      </h2>
                      <p className="text-sm sm:text-base text-slate-300 max-w-lg">{subtitle}</p>
                      <button
                        type="button"
                        onClick={() => {
                          setOnlyDeals(true);
                          document.getElementById('produtos')?.scrollIntoView({ behavior: 'smooth' });
                        }}
                        className="inline-flex items-center gap-2 px-5 py-3 rounded-xl text-sm font-bold text-white border border-white/25 hover:bg-white hover:text-slate-900 transition-colors"
                      >
                        <span>{ctaText}</span>
                        <ArrowRight className="w-4 h-4" />
                      </button>
                    </div>
                    <div className="lg:col-span-6 h-56 sm:h-72 lg:h-full relative">
                      {promoImg && (
                        <img
                          src={promoImg}
                          alt={title}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      )}
                      {midBanner?.discount_badge && (
                        <span
                          className="absolute bottom-4 right-4 px-4 py-2 rounded-full text-xs font-extrabold text-white shadow-lg"
                          style={{ backgroundColor: primaryColor }}
                        >
                          {midBanner.discount_badge}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </section>
            );
          }

          if (sec.type === 'split_promos') {
            const leftImg = sanitizeMediaUrl(sec.extra_image_url);
            const rightImg = sanitizeMediaUrl(sec.secondary_image_url);
            return wrapEditorHighlight(
              sec,
              <section key={sec.id} className={pad} style={{ backgroundColor: sec.bg_color || '#FFFFFF' }}>
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5 sm:gap-6">
                    <div
                      className="bg-slate-100/80 border border-slate-200/80 p-6 sm:p-8 flex items-center justify-between gap-4 overflow-hidden"
                      style={{ borderRadius: 'var(--store-radius, 16px)' }}
                    >
                      <div className="space-y-3 max-w-xs">
                        <h3 className="font-display font-bold text-xl sm:text-2xl text-slate-900">{sec.title}</h3>
                        <p className="text-sm text-slate-600">{sec.subtitle}</p>
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedCategorySlug('audio-fones');
                            document.getElementById('produtos')?.scrollIntoView({ behavior: 'smooth' });
                          }}
                          className="inline-flex items-center gap-1.5 text-sm font-bold hover:underline"
                          style={{ color: primaryColor }}
                        >
                          {sec.cta_text || 'Ver Novidades'} <ArrowRight className="w-4 h-4" />
                        </button>
                      </div>
                      {leftImg && (
                        <img
                          src={leftImg}
                          alt={sec.title}
                          referrerPolicy="no-referrer"
                          className="w-32 sm:w-44 h-32 sm:h-40 object-contain shrink-0"
                        />
                      )}
                    </div>

                    <div
                      className="bg-blue-50/70 border border-blue-100 p-6 sm:p-8 flex items-center justify-between gap-4 overflow-hidden"
                      style={{ borderRadius: 'var(--store-radius, 16px)' }}
                    >
                      <div className="space-y-3 max-w-xs">
                        <h3 className="font-display font-bold text-xl sm:text-2xl text-slate-900">
                          {sec.secondary_title || 'Mais Vendidos'}
                        </h3>
                        <p className="text-sm text-slate-600">
                          {sec.secondary_subtitle || 'Os queridinhos dos clientes com entrega expressa.'}
                        </p>
                        <button
                          type="button"
                          onClick={() => {
                            setOnlyDeals(false);
                            setSelectedCategorySlug('all');
                            document.getElementById('produtos')?.scrollIntoView({ behavior: 'smooth' });
                          }}
                          className="inline-flex items-center gap-1.5 text-sm font-bold hover:underline"
                          style={{ color: primaryColor }}
                        >
                          {sec.secondary_cta_text || 'Ver Mais Vendidos'} <ArrowRight className="w-4 h-4" />
                        </button>
                      </div>
                      {rightImg && (
                        <img
                          src={rightImg}
                          alt={sec.secondary_title || 'Mais Vendidos'}
                          referrerPolicy="no-referrer"
                          className="w-32 sm:w-44 h-32 sm:h-40 object-contain shrink-0"
                        />
                      )}
                    </div>
                  </div>
                </div>
              </section>
            );
          }

          if (sec.type === 'why_choose_us') {
            const pillars = [
              {
                icon: Award,
                title: '+5.000 Clientes Satisfeitos',
                desc: 'Avaliação média de 4.9 estrelas em todo o Brasil.',
              },
              {
                icon: ShieldCheck,
                title: 'Melhores Preços & Pix',
                desc: 'Condições exclusivas à vista ou parcelamento facilitado.',
              },
              {
                icon: Headset,
                title: 'Consultoria Especializada',
                desc: 'Tire dúvidas técnicas em tempo real com nossa equipe.',
              },
              {
                icon: Truck,
                title: 'Garantia Oficial Real',
                desc: 'Nota fiscal e garantia de até 12 meses em todo catálogo.',
              },
            ];
            return wrapEditorHighlight(
              sec,
              <section key={sec.id} className={pad} style={{ backgroundColor: sec.bg_color || '#F8FAFC' }}>
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                  <div className="text-center max-w-2xl mx-auto mb-8">
                    <h2 className="font-display font-bold text-xl sm:text-2xl lg:text-3xl text-slate-950">
                      {sec.title}
                    </h2>
                    {sec.subtitle && <p className="text-sm text-slate-500 mt-1.5">{sec.subtitle}</p>}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
                    {pillars.map((item) => {
                      const Icon = item.icon;
                      return (
                        <div
                          key={item.title}
                          className="bg-white border border-slate-200/80 p-5 flex items-start gap-3.5"
                          style={{ borderRadius: 'var(--store-radius, 14px)' }}
                        >
                          <span
                            className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
                            style={{ backgroundColor: `${primaryColor}14`, color: primaryColor }}
                          >
                            <Icon className="w-5 h-5" />
                          </span>
                          <div>
                            <h3 className="font-display font-semibold text-sm text-slate-900">{item.title}</h3>
                            <p className="text-xs text-slate-500 mt-1 leading-relaxed">{item.desc}</p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </section>
            );
          }

          if (sec.type === 'faq_policies') {
            return wrapEditorHighlight(
              sec,
              <section
                key={sec.id}
                id="duvidas"
                className={pad}
                style={{ backgroundColor: sec.bg_color || '#FFFFFF' }}
              >
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                    <div className="lg:col-span-5 space-y-5">
                      <div>
                        <h2 className="font-display font-bold text-xl sm:text-2xl lg:text-3xl text-slate-950">
                          {sec.title}
                        </h2>
                        {sec.subtitle && <p className="text-sm text-slate-500 mt-1.5">{sec.subtitle}</p>}
                      </div>

                      <div
                        className="p-5 bg-slate-50 border border-slate-200/80 space-y-2"
                        style={{ borderRadius: 'var(--store-radius, 14px)' }}
                      >
                        <h3 className="font-display font-semibold text-sm text-slate-900">Informações de Entrega</h3>
                        <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                          {generalSettings.delivery_info}
                        </p>
                      </div>

                      <div
                        className="p-5 bg-slate-50 border border-slate-200/80 space-y-2"
                        style={{ borderRadius: 'var(--store-radius, 14px)' }}
                      >
                        <h3 className="font-display font-semibold text-sm text-slate-900">Políticas da Loja</h3>
                        <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                          {generalSettings.store_policies}
                        </p>
                      </div>
                    </div>

                    <div className="lg:col-span-7 space-y-3">
                      {generalSettings.faqs.map((faq) => {
                        const isOpen = openFaqId === faq.id;
                        return (
                          <div
                            key={faq.id}
                            className="border border-slate-200 bg-white overflow-hidden"
                            style={{ borderRadius: 'var(--store-radius, 14px)' }}
                          >
                            <button
                              type="button"
                              onClick={() => setOpenFaqId(isOpen ? null : faq.id)}
                              className="w-full px-5 py-4 flex items-center justify-between gap-4 text-left font-display font-semibold text-sm sm:text-base text-slate-900 hover:bg-slate-50 transition-colors"
                            >
                              <span>{faq.question}</span>
                              <ChevronDown
                                className={`w-4 h-4 text-slate-500 shrink-0 transition-transform ${
                                  isOpen ? 'rotate-180' : ''
                                }`}
                              />
                            </button>
                            {isOpen && (
                              <div className="px-5 pb-4 text-sm text-slate-600 leading-relaxed border-t border-slate-100 pt-3">
                                {faq.answer}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </section>
            );
          }

          if (sec.type === 'newsletter_cta') {
            return wrapEditorHighlight(
              sec,
              <section key={sec.id} className="py-4 sm:py-6 bg-white">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                  <div
                    className="p-6 sm:p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6 text-white shadow-lg"
                    style={{
                      backgroundColor: sec.bg_color || primaryColor,
                      borderRadius: 'var(--store-radius, 16px)',
                    }}
                  >
                    <div className="space-y-1.5">
                      <h2 className="font-display font-bold text-xl sm:text-2xl">{sec.title}</h2>
                      <p className="text-sm text-white/85 max-w-xl">{sec.subtitle}</p>
                    </div>
                    <a
                      href={buildWhatsAppUrl(
                        whatsappSettings.main_number,
                        whatsappSettings.button_overrides?.find((b) => b.id === 'btn-header-contact')?.custom_message ||
                          whatsappSettings.greeting_message
                      )}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => trackEvent('whatsapp_click', undefined, 'vip_banner')}
                      className="inline-flex items-center gap-2.5 px-6 py-3.5 rounded-xl bg-slate-950 text-white font-semibold text-sm hover:bg-slate-900 transition-colors whitespace-nowrap shrink-0 shadow-md"
                    >
                      <MessageCircle className="w-4 h-4 text-emerald-400" />
                      <span>{sec.cta_text || 'Falar no WhatsApp'}</span>
                    </a>
                  </div>
                </div>
              </section>
            );
          }

          return null;
        })}
    </main>
  );
}
