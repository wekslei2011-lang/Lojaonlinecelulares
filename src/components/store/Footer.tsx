import React from 'react';
import { Clock, Lock, Mail, MapPin, Phone, Zap } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { sanitizeLinkUrl, sanitizeMediaUrl } from '../../lib/format';

export function Footer({ onOpenAdmin }: { onOpenAdmin: () => void }) {
  const { visualSettings, generalSettings, categories, setSelectedCategorySlug, setOnlyDeals } = useStore();
  const logoSrc = sanitizeMediaUrl(visualSettings.logo_url);
  const primaryColor = visualSettings.primary_color || '#2563EB';

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    el?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <footer className="bg-[#0A0F1C] text-slate-300 pt-14 pb-24 lg:pb-10 mt-10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-8 pb-10 border-b border-slate-800/80">
          {/* Brand */}
          <div className="lg:col-span-4 space-y-4">
            <div className="flex items-center gap-2.5">
              {logoSrc ? (
                <img
                  src={logoSrc}
                  alt={visualSettings.store_name}
                  referrerPolicy="no-referrer"
                  className="h-8 w-auto object-contain"
                />
              ) : (
                <span
                  className="w-8 h-8 rounded-lg flex items-center justify-center text-white"
                  style={{ backgroundColor: primaryColor }}
                >
                  <Zap className="w-4 h-4 fill-current" />
                </span>
              )}
              <span className="font-display font-bold text-xl text-white">
                {visualSettings.store_name}
              </span>
            </div>
            <p className="text-sm text-slate-400 leading-relaxed max-w-sm">
              {visualSettings.footer_description}
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-1 text-xs font-medium">
              {generalSettings.instagram_url && (
                <a
                  href={sanitizeLinkUrl(generalSettings.instagram_url)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3 py-1.5 rounded-lg bg-slate-800/80 hover:bg-slate-700 text-slate-200 transition-colors"
                >
                  Instagram
                </a>
              )}
              {generalSettings.facebook_url && (
                <a
                  href={sanitizeLinkUrl(generalSettings.facebook_url)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3 py-1.5 rounded-lg bg-slate-800/80 hover:bg-slate-700 text-slate-200 transition-colors"
                >
                  Facebook
                </a>
              )}
              {generalSettings.youtube_url && (
                <a
                  href={sanitizeLinkUrl(generalSettings.youtube_url)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3 py-1.5 rounded-lg bg-slate-800/80 hover:bg-slate-700 text-slate-200 transition-colors"
                >
                  YouTube
                </a>
              )}
            </div>
          </div>

          {/* Categories */}
          <div className="lg:col-span-2 space-y-3">
            <h3 className="font-display font-semibold text-sm text-white uppercase tracking-wider">Categorias</h3>
            <ul className="space-y-2 text-sm">
              {categories
                .filter((c) => c.is_active)
                .slice(0, 5)
                .map((c) => (
                  <li key={c.id}>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedCategorySlug(c.slug);
                        scrollToSection('produtos');
                      }}
                      className="text-slate-400 hover:text-white transition-colors"
                    >
                      {c.name}
                    </button>
                  </li>
                ))}
            </ul>
          </div>

          {/* Institucional */}
          <div className="lg:col-span-2 space-y-3">
            <h3 className="font-display font-semibold text-sm text-white uppercase tracking-wider">Loja</h3>
            <ul className="space-y-2 text-sm">
              <li>
                <button
                  type="button"
                  onClick={() => {
                    setOnlyDeals(false);
                    scrollToSection('produtos');
                  }}
                  className="text-slate-400 hover:text-white transition-colors"
                >
                  Catálogo Completo
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => {
                    setOnlyDeals(true);
                    scrollToSection('produtos');
                  }}
                  className="text-slate-400 hover:text-white transition-colors"
                >
                  Ofertas & Promoções
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => scrollToSection('duvidas')}
                  className="text-slate-400 hover:text-white transition-colors"
                >
                  Entregas e Garantias
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => scrollToSection('duvidas')}
                  className="text-slate-400 hover:text-white transition-colors"
                >
                  Perguntas Frequentes
                </button>
              </li>
            </ul>
          </div>

          {/* Contact */}
          <div className="lg:col-span-4 space-y-3">
            <h3 className="font-display font-semibold text-sm text-white uppercase tracking-wider">Atendimento</h3>
            <div className="space-y-2.5 text-sm text-slate-400">
              <p className="font-semibold text-slate-200">{generalSettings.business_name}</p>
              <p className="flex items-start gap-2">
                <MapPin className="w-4 h-4 text-blue-400 shrink-0 mt-0.5" />
                <span>{generalSettings.address}</span>
              </p>
              <p className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-blue-400 shrink-0" />
                <span>{generalSettings.service_hours}</span>
              </p>
              <p className="flex items-center gap-2">
                <Phone className="w-4 h-4 text-blue-400 shrink-0" />
                <span>{generalSettings.phone_display}</span>
              </p>
              <p className="flex items-center gap-2">
                <Mail className="w-4 h-4 text-blue-400 shrink-0" />
                <span>{generalSettings.contact_email}</span>
              </p>
            </div>
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <p>{visualSettings.footer_copyright}</p>
          <button
            type="button"
            onClick={onOpenAdmin}
            className="inline-flex items-center gap-1.5 text-slate-400 hover:text-white transition-colors"
          >
            <Lock className="w-3.5 h-3.5" />
            <span>Painel Administrativo</span>
          </button>
        </div>
      </div>
    </footer>
  );
}
