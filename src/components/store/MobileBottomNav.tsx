import React from 'react';
import { Home, LayoutGrid, MessageCircle, ShoppingBag, Tag } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { buildWhatsAppUrl } from '../../lib/whatsapp';

export function MobileBottomNav() {
  const {
    visualSettings,
    whatsappSettings,
    cartCount,
    setIsCartOpen,
    setOnlyDeals,
    setSelectedCategorySlug,
    trackEvent,
  } = useStore();

  const primaryColor = visualSettings.primary_color || '#2563EB';

  const scrollTo = (id: string) => {
    const el = document.getElementById(id);
    el?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <nav
      aria-label="Navegação inferior"
      className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200 px-2 h-16 flex items-center justify-around shadow-[0_-4px_20px_rgba(15,23,42,0.06)]"
    >
      <button
        type="button"
        onClick={() => {
          setOnlyDeals(false);
          setSelectedCategorySlug('all');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        className="flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium text-slate-700 hover:text-blue-600 px-2 py-1"
      >
        <Home className="w-5 h-5" />
        <span>Início</span>
      </button>

      <button
        type="button"
        onClick={() => scrollTo('categorias')}
        className="flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium text-slate-600 hover:text-blue-600 px-2 py-1"
      >
        <LayoutGrid className="w-5 h-5" />
        <span>Categorias</span>
      </button>

      {/* Center Elevated App Button (Reference Image 4) */}
      <button
        type="button"
        onClick={() => setIsCartOpen(true)}
        aria-label="Abrir carrinho"
        className="relative -mt-6 w-14 h-14 rounded-full text-white shadow-lg flex flex-col items-center justify-center border-4 border-white active:scale-95 transition-transform"
        style={{ backgroundColor: primaryColor }}
      >
        <ShoppingBag className="w-5 h-5" />
        {cartCount > 0 && (
          <span className="absolute -top-1 -right-1 min-w-[20px] h-5 px-1 rounded-full bg-slate-950 text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
            {cartCount}
          </span>
        )}
      </button>

      <button
        type="button"
        onClick={() => {
          setOnlyDeals(true);
          scrollTo('produtos');
        }}
        className="flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium text-slate-600 hover:text-blue-600 px-2 py-1"
      >
        <Tag className="w-5 h-5" />
        <span>Ofertas</span>
      </button>

      <a
        href={buildWhatsAppUrl(whatsappSettings.main_number, whatsappSettings.greeting_message)}
        target="_blank"
        rel="noopener noreferrer"
        onClick={() => trackEvent('whatsapp_click', undefined, 'mobile_bottom_nav')}
        className="flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium text-emerald-600 hover:text-emerald-700 px-2 py-1"
      >
        <MessageCircle className="w-5 h-5" />
        <span>WhatsApp</span>
      </a>
    </nav>
  );
}
