import React, { useState } from 'react';
import { Menu, Search, ShoppingCart, SlidersHorizontal, X, Zap } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { sanitizeLinkUrl, sanitizeMediaUrl } from '../../lib/format';

interface HeaderProps {
  onOpenAdmin: () => void;
  onFocusFilters?: () => void;
}

export function Header({ onOpenAdmin, onFocusFilters }: HeaderProps) {
  const {
    visualSettings,
    cartCount,
    setIsCartOpen,
    searchQuery,
    setSearchQuery,
    setSelectedCategorySlug,
    setOnlyDeals,
  } = useStore();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [desktopSearchOpen, setDesktopSearchOpen] = useState(false);

  const primaryColor = visualSettings.primary_color || '#2563EB';
  const secondaryColor = visualSettings.secondary_color || '#0F172A';
  const logoSrc = sanitizeMediaUrl(visualSettings.logo_url);

  const handleNavClick = (target: string) => {
    setMobileMenuOpen(false);
    if (target === '#ofertas') {
      setOnlyDeals(true);
      const el = document.getElementById('produtos');
      el?.scrollIntoView({ behavior: 'smooth' });
      return;
    }
    if (target === '#produtos') {
      setOnlyDeals(false);
    }
    const clean = sanitizeLinkUrl(target);
    if (clean.startsWith('#')) {
      const id = clean.slice(1);
      const el = document.getElementById(id);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth' });
      }
    }
  };

  const scrollToCatalog = () => {
    const el = document.getElementById('produtos');
    el?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <>
      {/* Top Announcement Bar (max 40px) */}
      {visualSettings.top_bar_enabled && visualSettings.top_bar_text && (
        <div
          className="text-white text-[11px] sm:text-xs py-2 px-4 text-center font-medium tracking-wide"
          style={{ backgroundColor: secondaryColor }}
        >
          <p className="truncate max-w-6xl mx-auto">{visualSettings.top_bar_text}</p>
        </div>
      )}

      {/* Main Sticky Header */}
      <header
        className={`${
          visualSettings.header_sticky ? 'sticky top-0' : 'relative'
        } z-40 bg-white/95 backdrop-blur-md border-b border-slate-200/80 transition-colors`}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="h-16 flex items-center justify-between gap-4 lg:gap-8">
            {/* Mobile Hamburger Button */}
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Abrir menu"
              className="lg:hidden p-2 -ml-2 rounded-lg text-slate-700 hover:bg-slate-100 transition-colors"
            >
              <Menu className="w-6 h-6" />
            </button>

            {/* Zone 1: Brand Wordmark / Logo */}
            <a
              href="#inicio"
              onClick={(e) => {
                e.preventDefault();
                setSelectedCategorySlug('all');
                setOnlyDeals(false);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className={`flex items-center gap-2.5 shrink-0 whitespace-nowrap ${
                visualSettings.logo_position === 'center' ? 'lg:mx-auto' : ''
              }`}
            >
              {logoSrc ? (
                <img
                  src={logoSrc}
                  alt={visualSettings.store_name}
                  referrerPolicy="no-referrer"
                  style={{ height: `${Math.min(48, Math.max(24, visualSettings.logo_height || 36))}px` }}
                  className="w-auto object-contain"
                />
              ) : (
                <span
                  className="w-9 h-9 rounded-xl flex items-center justify-center text-white shadow-sm shrink-0"
                  style={{ backgroundColor: primaryColor }}
                >
                  <Zap className="w-5 h-5 fill-current" />
                </span>
              )}
              <span className="font-display font-bold text-xl tracking-tight text-slate-900">
                {visualSettings.store_name}
              </span>
            </a>

            {/* Zone 2: Clean Single-Line Nav Links (Desktop) */}
            <nav className="hidden lg:flex items-center gap-7 text-sm font-medium text-slate-600">
              {visualSettings.nav_menu.slice(0, 6).map((item) => (
                <a
                  key={item.id}
                  href={sanitizeLinkUrl(item.target)}
                  onClick={(e) => {
                    e.preventDefault();
                    handleNavClick(item.target);
                  }}
                  className="hover:text-slate-950 transition-colors whitespace-nowrap shrink-0 py-1 border-b-2 border-transparent hover:border-current"
                >
                  {item.label}
                </a>
              ))}
            </nav>

            {/* Zone 3: Search + Cart Action */}
            <div className="flex items-center gap-2 sm:gap-3 shrink-0">
              {desktopSearchOpen ? (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    scrollToCatalog();
                  }}
                  className="hidden lg:flex items-center bg-slate-100 rounded-xl px-3 py-1.5 border border-slate-200 focus-within:border-blue-500 focus-within:bg-white transition-all"
                >
                  <Search className="w-4 h-4 text-slate-400 mr-2 shrink-0" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Buscar celulares, fones..."
                    autoFocus
                    className="bg-transparent text-sm text-slate-800 outline-none w-48"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery('');
                      setDesktopSearchOpen(false);
                    }}
                    className="text-slate-400 hover:text-slate-600 ml-1"
                    aria-label="Fechar busca"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </form>
              ) : (
                <button
                  type="button"
                  onClick={() => setDesktopSearchOpen(true)}
                  aria-label="Pesquisar produtos"
                  className="hidden lg:inline-flex items-center justify-center w-10 h-10 rounded-xl text-slate-700 hover:bg-slate-100 transition-colors"
                >
                  <Search className="w-5 h-5" />
                </button>
              )}

              <button
                type="button"
                onClick={() => setIsCartOpen(true)}
                aria-label="Abrir carrinho"
                className="relative inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-sm font-semibold text-white transition-transform active:scale-95 whitespace-nowrap shrink-0 shadow-sm"
                style={{ backgroundColor: visualSettings.button_color || primaryColor }}
              >
                <ShoppingCart className="w-4 h-4" />
                <span className="hidden sm:inline">Carrinho</span>
                <span className="inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full bg-white text-slate-900 text-xs font-bold tabular-nums">
                  {cartCount}
                </span>
              </button>
            </div>
          </div>

          {/* Mobile App-Style Search Bar (Reference Image 4) */}
          <div className="lg:hidden pb-3 pt-1 flex items-center gap-2">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                scrollToCatalog();
              }}
              className="flex-1 flex items-center bg-slate-100/90 border border-slate-200 rounded-full px-3.5 py-2 focus-within:bg-white focus-within:border-blue-500 transition-all"
            >
              <Search className="w-4 h-4 text-slate-400 mr-2 shrink-0" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Buscar celulares, eletrônicos, acessórios..."
                className="w-full bg-transparent text-sm text-slate-800 outline-none placeholder:text-slate-400"
              />
            </form>
            <button
              type="button"
              onClick={() => {
                scrollToCatalog();
                onFocusFilters?.();
              }}
              aria-label="Filtrar produtos"
              className="w-10 h-10 rounded-full border border-slate-200 bg-white flex items-center justify-center text-slate-700 hover:bg-slate-50 shrink-0"
            >
              <SlidersHorizontal className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Drawer Menu */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/50 backdrop-blur-xs"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative w-72 max-w-[85vw] bg-white h-full shadow-2xl flex flex-col p-6 z-10">
            <div className="flex items-center justify-between pb-5 border-b border-slate-100">
              <span className="font-display font-bold text-lg text-slate-900">
                {visualSettings.store_name}
              </span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="p-2 rounded-lg text-slate-500 hover:bg-slate-100"
                aria-label="Fechar menu"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex flex-col gap-1 py-4 flex-1">
              {visualSettings.nav_menu.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavClick(item.target)}
                  className="text-left px-3 py-3 rounded-xl text-sm font-semibold text-slate-700 hover:bg-slate-50 hover:text-blue-600 transition-colors"
                >
                  {item.label}
                </button>
              ))}
            </nav>
            <div className="pt-4 border-t border-slate-100">
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onOpenAdmin();
                }}
                className="w-full py-2.5 px-4 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50 transition-colors"
              >
                Painel Administrativo
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
