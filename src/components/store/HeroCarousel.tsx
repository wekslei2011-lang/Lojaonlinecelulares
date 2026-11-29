import React, { useEffect, useState } from 'react';
import { ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { sanitizeLinkUrl, sanitizeMediaUrl } from '../../lib/format';
import { buildWhatsAppUrl } from '../../lib/whatsapp';

export function HeroCarousel() {
  const { banners, visualSettings, whatsappSettings, trackEvent } = useStore();
  const heroBanners = banners.filter((b) => b.is_active && b.placement === 'hero');
  const [activeIndex, setActiveIndex] = useState(0);

  const speed = Math.max(2500, visualSettings.carousel_speed_ms || 5500);

  useEffect(() => {
    if (heroBanners.length <= 1) return;
    const timer = setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % heroBanners.length);
    }, speed);
    return () => clearInterval(timer);
  }, [heroBanners.length, speed]);

  useEffect(() => {
    if (activeIndex >= heroBanners.length) {
      setActiveIndex(0);
    }
  }, [activeIndex, heroBanners.length]);

  if (heroBanners.length === 0) return null;

  const current = heroBanners[activeIndex] || heroBanners[0];
  const desktopImg = sanitizeMediaUrl(current.desktop_image_url);
  const mobileImg = sanitizeMediaUrl(current.mobile_image_url) || desktopImg;
  const isLightBg = current.text_color.toLowerCase() === '#0f172a' || current.text_color.toLowerCase() === '#000000';

  const handleCtaClick = (link: string) => {
    const clean = sanitizeLinkUrl(link);
    if (clean === '#whatsapp-direto') {
      trackEvent('whatsapp_click', undefined, 'hero_banner');
      window.open(
        buildWhatsAppUrl(whatsappSettings.main_number, whatsappSettings.greeting_message),
        '_blank',
        'noopener,noreferrer'
      );
      return;
    }
    if (clean.startsWith('#')) {
      const target = document.getElementById(clean.slice(1));
      target?.scrollIntoView({ behavior: 'smooth' });
      return;
    }
    window.open(clean, '_blank', 'noopener,noreferrer');
  };

  return (
    <section id="inicio" className="relative overflow-hidden">
      <div
        className="relative transition-colors duration-500"
        style={{ backgroundColor: current.background_color || '#070B14' }}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 lg:py-16">
          <div
            className={`grid grid-cols-1 lg:grid-cols-12 gap-8 items-center ${
              current.text_position === 'center' ? 'text-center' : ''
            }`}
          >
            {/* Copy Column */}
            <div
              className={`space-y-4 sm:space-y-5 z-10 ${
                current.text_position === 'right'
                  ? 'lg:col-span-6 lg:order-2'
                  : current.text_position === 'center'
                  ? 'lg:col-span-12 max-w-3xl mx-auto'
                  : 'lg:col-span-6'
              }`}
              style={{ color: current.text_color || '#FFFFFF' }}
            >
              {current.kicker && (
                <p
                  className="text-xs font-bold tracking-[0.16em] uppercase"
                  style={{ color: isLightBg ? visualSettings.primary_color : '#60A5FA' }}
                >
                  {current.kicker}
                </p>
              )}

              <h1
                className="font-display font-extrabold tracking-tight leading-[1.08] text-balance"
                style={{ fontSize: 'clamp(2rem, 4.2vw, 3.5rem)' }}
              >
                {current.title}{' '}
                {current.highlight_text && (
                  <span style={{ color: isLightBg ? visualSettings.primary_color : '#3B82F6' }}>
                    {current.highlight_text}
                  </span>
                )}
              </h1>

              {current.subtitle && (
                <p
                  className={`text-sm sm:text-base leading-relaxed max-w-xl ${
                    current.text_position === 'center' ? 'mx-auto' : ''
                  }`}
                  style={{ opacity: 0.84 }}
                >
                  {current.subtitle}
                </p>
              )}

              <div
                className={`flex flex-wrap items-center gap-3 pt-1 ${
                  current.text_position === 'center' ? 'justify-center' : ''
                }`}
              >
                {current.cta_text && (
                  <button
                    type="button"
                    onClick={() => handleCtaClick(current.cta_link)}
                    className="inline-flex items-center gap-2 px-6 py-3 rounded-xl text-sm font-bold text-white shadow-lg shadow-blue-600/25 hover:brightness-110 active:scale-95 transition-all whitespace-nowrap shrink-0"
                    style={{ backgroundColor: current.button_color || visualSettings.primary_color }}
                  >
                    <span>{current.cta_text}</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                )}

                {current.secondary_cta_text && (
                  <button
                    type="button"
                    onClick={() => handleCtaClick(current.secondary_cta_link)}
                    className={`inline-flex items-center gap-2 px-5 py-3 rounded-xl text-sm font-semibold border transition-colors whitespace-nowrap shrink-0 ${
                      isLightBg
                        ? 'border-slate-300 text-slate-800 hover:bg-slate-100'
                        : 'border-white/25 text-white hover:bg-white/10'
                    }`}
                  >
                    {current.secondary_cta_text}
                  </button>
                )}
              </div>
            </div>

            {/* Visual Image Column */}
            {current.text_position !== 'center' && (
              <div
                className={`relative ${
                  current.text_position === 'right' ? 'lg:col-span-6 lg:order-1' : 'lg:col-span-6'
                }`}
              >
                <div className="relative rounded-2xl overflow-hidden aspect-16/10 lg:aspect-16/10 shadow-2xl border border-white/10">
                  {desktopImg ? (
                    <>
                      <img
                        src={desktopImg}
                        alt={current.title}
                        referrerPolicy="no-referrer"
                        className="hidden sm:block w-full h-full object-cover"
                      />
                      <img
                        src={mobileImg}
                        alt={current.title}
                        referrerPolicy="no-referrer"
                        className="sm:hidden w-full h-full object-cover"
                      />
                    </>
                  ) : (
                    <div className="w-full h-full bg-gradient-to-br from-blue-600/30 to-slate-900 flex items-center justify-center text-white/60 text-sm">
                      {current.title}
                    </div>
                  )}

                  {current.discount_badge && (
                    <div className="absolute top-4 right-4 w-20 h-20 rounded-full bg-white text-slate-900 shadow-xl flex flex-col items-center justify-center text-center p-2 border border-slate-100">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Oferta</span>
                      <span
                        className="font-display font-extrabold text-sm leading-tight"
                        style={{ color: current.button_color || visualSettings.primary_color }}
                      >
                        {current.discount_badge}
                      </span>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Carousel Controls & Dots */}
        {heroBanners.length > 1 && (
          <>
            <button
              type="button"
              onClick={() => setActiveIndex((prev) => (prev - 1 + heroBanners.length) % heroBanners.length)}
              aria-label="Banner anterior"
              className="hidden md:flex absolute left-4 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-black/30 hover:bg-black/50 text-white items-center justify-center backdrop-blur-xs transition-colors"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={() => setActiveIndex((prev) => (prev + 1) % heroBanners.length)}
              aria-label="Próximo banner"
              className="hidden md:flex absolute right-4 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-black/30 hover:bg-black/50 text-white items-center justify-center backdrop-blur-xs transition-colors"
            >
              <ChevronRight className="w-5 h-5" />
            </button>

            <div className="pb-5 flex items-center justify-center gap-2">
              {heroBanners.map((banner, idx) => (
                <button
                  key={banner.id}
                  type="button"
                  aria-label={`Ir para banner ${idx + 1}`}
                  onClick={() => setActiveIndex(idx)}
                  className={`h-2 rounded-full transition-all ${
                    idx === activeIndex ? 'w-7 bg-blue-500' : 'w-2 bg-slate-400/50 hover:bg-slate-300'
                  }`}
                />
              ))}
            </div>
          </>
        )}
      </div>
    </section>
  );
}
