import React, { useCallback, useEffect, useState } from 'react';
import {
  ExternalLink,
  FolderKanban,
  Image as ImageIcon,
  LayoutDashboard,
  Loader2,
  LogOut,
  Menu,
  MessageCircle,
  Package,
  Palette,
  Settings,
  Sliders,
  Star,
  Wand2,
  X,
} from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { getSupabaseBrowserClient } from '../../lib/supabase';
import type {
  AuditLog,
  Banner,
  Category,
  GeneralSettings,
  Product,
  Review,
  VisualHistoryEntry,
  VisualSettings,
  WhatsAppSettings,
} from '../../types/store';
import { AdminDashboard } from './AdminDashboard';
import { AdminBanners, AdminCategories } from './AdminCategoriesBanners';
import { AdminProducts } from './AdminProducts';
import { AdminVisualEditor } from './AdminVisualEditor';
import { AdminGeneral, AdminReviews, AdminWhatsApp } from './AdminWhatsAppReviewsGeneral';

type AdminTab =
  | 'dashboard'
  | 'products'
  | 'categories'
  | 'banners'
  | 'identity'
  | 'editor'
  | 'whatsapp'
  | 'reviews'
  | 'general';

export function AdminLayout({
  accessToken,
  adminEmail,
  onSignOut,
  onBackToStore,
}: {
  accessToken: string;
  adminEmail: string;
  onSignOut: () => void;
  onBackToStore: () => void;
}) {
  const { toast, reloadStore } = useStore();
  const [activeTab, setActiveTab] = useState<AdminTab>('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [banners, setBanners] = useState<Banner[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [publishedVisual, setPublishedVisual] = useState<VisualSettings | null>(null);
  const [draftVisual, setDraftVisual] = useState<VisualSettings | null>(null);
  const [visualHistory, setVisualHistory] = useState<VisualHistoryEntry[]>([]);
  const [whatsappSettings, setWhatsappSettings] = useState<WhatsAppSettings | null>(null);
  const [generalSettings, setGeneralSettings] = useState<GeneralSettings | null>(null);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);

  const loadAdminBootstrap = useCallback(async () => {
    try {
      setError('');
      const res = await fetch('/api/admin/bootstrap', {
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Erro ao carregar dados do painel.');
      setProducts(data.products || []);
      setCategories(data.categories || []);
      setBanners(data.banners || []);
      setReviews(data.reviews || []);
      setPublishedVisual(data.publishedVisual);
      setDraftVisual(data.draftVisual);
      setVisualHistory(data.visualHistory || []);
      setWhatsappSettings(data.whatsappSettings);
      setGeneralSettings(data.generalSettings);
      setAuditLogs(data.auditLogs || []);
    } catch (err: any) {
      setError(err.message || 'Erro de comunicação com o servidor.');
    } finally {
      setLoading(false);
    }
  }, [accessToken]);

  useEffect(() => {
    loadAdminBootstrap();
  }, [loadAdminBootstrap]);

  const handleLogout = async () => {
    const supabase = await getSupabaseBrowserClient();
    await supabase?.auth.signOut();
    onSignOut();
  };

  const navItems: Array<{ id: AdminTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'products', label: 'Produtos', icon: Package },
    { id: 'categories', label: 'Categorias', icon: FolderKanban },
    { id: 'banners', label: 'Banners', icon: ImageIcon },
    { id: 'identity', label: 'Identidade Visual', icon: Palette },
    { id: 'editor', label: 'Editor Visual', icon: Wand2 },
    { id: 'whatsapp', label: 'WhatsApp', icon: MessageCircle },
    { id: 'reviews', label: 'Avaliações', icon: Star },
    { id: 'general', label: 'Configurações Gerais', icon: Settings },
  ];

  const handleSaveCarouselSpeed = async (speedMs: number) => {
    if (!draftVisual) return;
    try {
      const updated = { ...draftVisual, carousel_speed_ms: speedMs };
      const res = await fetch('/api/admin/visual-settings/publish', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({ visualSettings: updated }),
      });
      if (!res.ok) throw new Error('Erro ao atualizar velocidade');
      toast('Velocidade do carrossel salva e publicada!', 'success');
      await Promise.all([loadAdminBootstrap(), reloadStore()]);
    } catch (err: any) {
      toast(err.message, 'error');
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex">
      {/* Sidebar Desktop + Mobile Drawer */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-950/50 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <aside
        className={`fixed lg:static inset-y-0 left-0 z-50 w-64 bg-slate-950 text-slate-200 flex flex-col transition-transform duration-200 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="h-16 px-5 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Sliders className="w-5 h-5 text-blue-400" />
            <span className="font-display font-bold text-base text-white">Painel da Loja</span>
          </div>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden text-slate-400 hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveTab(item.id);
                  setSidebarOpen(false);
                }}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                  active
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'text-slate-300 hover:bg-slate-900 hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-800 space-y-3">
          <div className="text-xs">
            <p className="text-slate-400">Conta Google autorizada</p>
            <p className="font-semibold text-white truncate">{adminEmail}</p>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={onBackToStore}
              className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-white"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>Ver Loja</span>
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center justify-center p-2 rounded-xl bg-slate-800 hover:bg-red-600 text-slate-300 hover:text-white transition-colors"
              title="Sair"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="h-16 bg-white border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between gap-4 sticky top-0 z-30">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100"
            >
              <Menu className="w-5 h-5" />
            </button>
            <span className="font-display font-semibold text-sm sm:text-base text-slate-900">
              {navItems.find((n) => n.id === activeTab)?.label}
            </span>
          </div>

          <button
            type="button"
            onClick={() => {
              reloadStore();
              onBackToStore();
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            <span>Abrir Vitrine</span>
          </button>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {loading ? (
            <div className="py-24 flex items-center justify-center gap-2 text-slate-500 text-sm">
              <Loader2 className="w-5 h-5 animate-spin text-blue-600" />
              <span>Carregando painel administrativo do Supabase...</span>
            </div>
          ) : error ? (
            <div className="p-6 rounded-2xl bg-red-50 border border-red-200 text-sm text-red-700 space-y-2">
              <p className="font-bold">Não foi possível carregar os dados do Supabase</p>
              <p>{error}</p>
            </div>
          ) : (
            <>
              {activeTab === 'dashboard' && <AdminDashboard accessToken={accessToken} auditLogs={auditLogs} />}
              {activeTab === 'products' && (
                <AdminProducts
                  accessToken={accessToken}
                  products={products}
                  categories={categories}
                  onRefresh={async () => {
                    await Promise.all([loadAdminBootstrap(), reloadStore()]);
                  }}
                  toast={toast}
                />
              )}
              {activeTab === 'categories' && (
                <AdminCategories
                  accessToken={accessToken}
                  categories={categories}
                  onRefresh={async () => {
                    await Promise.all([loadAdminBootstrap(), reloadStore()]);
                  }}
                  toast={toast}
                />
              )}
              {activeTab === 'banners' && draftVisual && (
                <AdminBanners
                  accessToken={accessToken}
                  banners={banners}
                  visualSettings={draftVisual}
                  onSaveCarouselSpeed={handleSaveCarouselSpeed}
                  onRefresh={async () => {
                    await Promise.all([loadAdminBootstrap(), reloadStore()]);
                  }}
                  toast={toast}
                />
              )}
              {(activeTab === 'identity' || activeTab === 'editor') && draftVisual && publishedVisual && (
                <AdminVisualEditor
                  mode={activeTab === 'editor' ? 'editor' : 'identity'}
                  accessToken={accessToken}
                  draftVisual={draftVisual}
                  publishedVisual={publishedVisual}
                  visualHistory={visualHistory}
                  onRefresh={loadAdminBootstrap}
                  toast={toast}
                />
              )}
              {activeTab === 'whatsapp' && whatsappSettings && draftVisual && (
                <AdminWhatsApp
                  accessToken={accessToken}
                  whatsappSettings={whatsappSettings}
                  storeName={draftVisual.store_name}
                  onRefresh={loadAdminBootstrap}
                  onReloadStore={reloadStore}
                  toast={toast}
                />
              )}
              {activeTab === 'reviews' && generalSettings && (
                <AdminReviews
                  accessToken={accessToken}
                  reviews={reviews}
                  products={products}
                  generalSettings={generalSettings}
                  onRefresh={loadAdminBootstrap}
                  onReloadStore={reloadStore}
                  toast={toast}
                />
              )}
              {activeTab === 'general' && generalSettings && (
                <AdminGeneral
                  accessToken={accessToken}
                  generalSettings={generalSettings}
                  onRefresh={loadAdminBootstrap}
                  onReloadStore={reloadStore}
                  toast={toast}
                />
              )}
            </>
          )}
        </main>
      </div>
    </div>
  );
}
