import React, { useState } from 'react';
import { Edit3, Eye, EyeOff, Loader2, Monitor, Plus, Smartphone, Trash2, X } from 'lucide-react';
import { sanitizeMediaUrl, slugify } from '../../lib/format';
import type { Banner, Category, VisualSettings } from '../../types/store';
import { DynamicIcon } from '../store/DynamicIcon';
import { MediaUploader } from './MediaUploader';

const ICON_OPTIONS = [
  'Smartphone',
  'Headphones',
  'Watch',
  'BatteryCharging',
  'Laptop',
  'ShieldCheck',
  'Gamepad2',
  'Camera',
  'Speaker',
  'Tablet',
  'Cable',
  'Zap',
];

export function AdminCategories({
  accessToken,
  categories,
  onRefresh,
  toast,
}: {
  accessToken: string;
  categories: Category[];
  onRefresh: () => Promise<void>;
  toast: (msg: string, type?: 'success' | 'error' | 'info') => void;
}) {
  const [editing, setEditing] = useState<Partial<Category> | null>(null);
  const [saving, setSaving] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing?.name?.trim()) return;
    setSaving(true);
    try {
      const isUpdate = Boolean(editing.id);
      const url = isUpdate ? `/api/admin/categories/${editing.id}` : '/api/admin/categories';
      const res = await fetch(url, {
        method: isUpdate ? 'PUT' : 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({
          ...editing,
          slug: editing.slug?.trim() || slugify(editing.name),
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Erro ao salvar categoria');
      toast('Categoria salva com sucesso!', 'success');
      setEditing(null);
      await onRefresh();
    } catch (err: any) {
      toast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      const res = await fetch(`/api/admin/categories/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      if (!res.ok) throw new Error('Erro ao excluir categoria');
      toast('Categoria removida.', 'success');
      await onRefresh();
    } catch (err: any) {
      toast(err.message, 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display font-bold text-2xl text-slate-950">Gerenciamento de Categorias</h2>
          <p className="text-sm text-slate-500">Crie categorias, adicione imagens, ícones e defina a ordem de exibição.</p>
        </div>
        <button
          type="button"
          onClick={() =>
            setEditing({
              name: '',
              slug: '',
              description: '',
              image_url: '',
              icon_name: 'Smartphone',
              accent_bg: '#EFF6FF',
              display_order: categories.length + 1,
              is_active: true,
            })
          }
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold"
        >
          <Plus className="w-4 h-4" />
          <span>Nova Categoria</span>
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {categories.map((cat) => {
          const img = sanitizeMediaUrl(cat.image_url);
          return (
            <div
              key={cat.id}
              className="bg-white border border-slate-200 rounded-2xl p-4 flex flex-col justify-between gap-4"
            >
              <div className="flex items-start gap-3">
                <div
                  className="w-14 h-14 rounded-xl flex items-center justify-center shrink-0 overflow-hidden border border-slate-200"
                  style={{ backgroundColor: cat.accent_bg || '#EFF6FF' }}
                >
                  {img ? (
                    <img src={img} alt={cat.name} className="w-full h-full object-contain p-1" />
                  ) : (
                    <DynamicIcon name={cat.icon_name} className="w-6 h-6 text-blue-600" />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <h3 className="font-display font-bold text-base text-slate-900 truncate">{cat.name}</h3>
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-md ${
                        cat.is_active ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'
                      }`}
                    >
                      {cat.is_active ? 'Ativa' : 'Inativa'}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 mt-1 line-clamp-2">{cat.description}</p>
                  <p className="text-[11px] text-slate-400 mt-1 tabular-nums">Ordem: {cat.display_order}</p>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setEditing(cat)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  <span>Editar</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(cat.id)}
                  className="p-1.5 rounded-lg border border-red-200 text-red-600 hover:bg-red-50"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {editing && (
        <div className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <h3 className="font-display font-bold text-lg text-slate-950">
                {editing.id ? 'Editar Categoria' : 'Nova Categoria'}
              </h3>
              <button type="button" onClick={() => setEditing(null)} className="p-2 rounded-lg text-slate-500">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSave} className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Nome *</label>
                  <input
                    type="text"
                    required
                    value={editing.name || ''}
                    onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Ordem</label>
                  <input
                    type="number"
                    min="0"
                    value={editing.display_order ?? 1}
                    onChange={(e) => setEditing({ ...editing, display_order: Number(e.target.value) })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm tabular-nums"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Descrição</label>
                <input
                  type="text"
                  value={editing.description || ''}
                  onChange={(e) => setEditing({ ...editing, description: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Ícone (Mobile)</label>
                  <select
                    value={editing.icon_name || 'Smartphone'}
                    onChange={(e) => setEditing({ ...editing, icon_name: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white"
                  >
                    {ICON_OPTIONS.map((ic) => (
                      <option key={ic} value={ic}>
                        {ic}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Cor de fundo do card</label>
                  <input
                    type="color"
                    value={editing.accent_bg || '#EFF6FF'}
                    onChange={(e) => setEditing({ ...editing, accent_bg: e.target.value })}
                    className="w-full h-10 rounded-xl border border-slate-200 p-1 cursor-pointer"
                  />
                </div>
              </div>

              <MediaUploader
                label="Imagem da Categoria"
                value={editing.image_url || ''}
                accessToken={accessToken}
                onError={(m) => toast(m, 'error')}
                onSuccess={(m) => toast(m, 'success')}
                onChange={(url) => setEditing({ ...editing, image_url: url })}
              />

              <label className="inline-flex items-center gap-2 text-sm font-medium text-slate-800 cursor-pointer">
                <input
                  type="checkbox"
                  checked={editing.is_active !== false}
                  onChange={(e) => setEditing({ ...editing, is_active: e.target.checked })}
                />
                <span>Categoria ativa na loja</span>
              </label>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setEditing(null)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-semibold"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-blue-600 text-white text-sm font-semibold"
                >
                  {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>Salvar Categoria</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export function AdminBanners({
  accessToken,
  banners,
  visualSettings,
  onSaveCarouselSpeed,
  onRefresh,
  toast,
}: {
  accessToken: string;
  banners: Banner[];
  visualSettings: VisualSettings;
  onSaveCarouselSpeed: (speedMs: number) => Promise<void>;
  onRefresh: () => Promise<void>;
  toast: (msg: string, type?: 'success' | 'error' | 'info') => void;
}) {
  const [editing, setEditing] = useState<Partial<Banner> | null>(null);
  const [previewMode, setPreviewMode] = useState<'desktop' | 'mobile'>('desktop');
  const [saving, setSaving] = useState(false);
  const [speedSec, setSpeedSec] = useState(Math.round((visualSettings.carousel_speed_ms || 5500) / 1000));

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing?.title?.trim()) return;
    setSaving(true);
    try {
      const isUpdate = Boolean(editing.id);
      const url = isUpdate ? `/api/admin/banners/${editing.id}` : '/api/admin/banners';
      const res = await fetch(url, {
        method: isUpdate ? 'PUT' : 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify(editing),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Erro ao salvar banner');
      toast('Banner salvo no Supabase!', 'success');
      setEditing(null);
      await onRefresh();
    } catch (err: any) {
      toast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      const res = await fetch(`/api/admin/banners/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      if (!res.ok) throw new Error('Erro ao excluir banner');
      toast('Banner excluído.', 'success');
      await onRefresh();
    } catch (err: any) {
      toast(err.message, 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display font-bold text-2xl text-slate-950">Gerenciamento de Banners</h2>
          <p className="text-sm text-slate-500">Crie banners ilimitados, configure imagens desktop/mobile e visualize a prévia.</p>
        </div>
        <button
          type="button"
          onClick={() =>
            setEditing({
              kicker: 'NOVIDADES',
              title: 'Novo Banner Promocional',
              highlight_text: 'Ofertas Especiais',
              subtitle: 'Personalize o texto, cores, imagens e botão de destino.',
              cta_text: 'Comprar Agora',
              cta_link: '#produtos',
              secondary_cta_text: '',
              secondary_cta_link: '',
              discount_badge: 'ATÉ 25% OFF',
              desktop_image_url: '',
              mobile_image_url: '',
              background_color: '#070B14',
              text_color: '#FFFFFF',
              button_color: '#2563EB',
              text_position: 'left',
              display_order: banners.length + 1,
              is_active: true,
              placement: 'hero',
            })
          }
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold"
        >
          <Plus className="w-4 h-4" />
          <span>Criar Banner</span>
        </button>
      </div>

      {/* Carousel Speed Config */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="font-display font-semibold text-sm text-slate-900">Velocidade do Carrossel Automático</p>
          <p className="text-xs text-slate-500">Tempo de exibição de cada banner principal antes de girar.</p>
        </div>
        <div className="flex items-center gap-3">
          <input
            type="number"
            min="2"
            max="20"
            value={speedSec}
            onChange={(e) => setSpeedSec(Number(e.target.value))}
            className="w-20 px-3 py-2 rounded-xl border border-slate-200 text-sm tabular-nums"
          />
          <span className="text-xs text-slate-500">segundos</span>
          <button
            type="button"
            onClick={() => onSaveCarouselSpeed(Math.max(2, speedSec) * 1000)}
            className="px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800"
          >
            Aplicar Velocidade
          </button>
        </div>
      </div>

      {/* Banners List */}
      <div className="space-y-4">
        {banners.map((b) => {
          const img = sanitizeMediaUrl(b.desktop_image_url);
          return (
            <div
              key={b.id}
              className="bg-white border border-slate-200 rounded-2xl p-4 flex flex-col md:flex-row items-start md:items-center justify-between gap-4"
            >
              <div className="flex items-center gap-4 min-w-0">
                <div
                  className="w-28 h-16 rounded-xl overflow-hidden shrink-0 border border-slate-200 flex items-center justify-center"
                  style={{ backgroundColor: b.background_color }}
                >
                  {img && <img src={img} alt={b.title} className="w-full h-full object-cover" />}
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-blue-50 text-blue-700">
                      {b.placement === 'mid_promo' ? 'Banner Intermediário' : 'Carrossel Principal'}
                    </span>
                    <span className="text-xs text-slate-400 tabular-nums">Ordem #{b.display_order}</span>
                  </div>
                  <h3 className="font-display font-bold text-base text-slate-900 truncate mt-1">
                    {b.title} {b.highlight_text}
                  </h3>
                  <p className="text-xs text-slate-500 truncate max-w-lg">{b.subtitle}</p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={async () => {
                    await fetch(`/api/admin/banners/${b.id}`, {
                      method: 'PUT',
                      headers: {
                        'Content-Type': 'application/json',
                        Authorization: `Bearer ${accessToken}`,
                      },
                      body: JSON.stringify({ ...b, is_active: !b.is_active }),
                    });
                    await onRefresh();
                  }}
                  className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold ${
                    b.is_active ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  {b.is_active ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                  <span>{b.is_active ? 'Ativo' : 'Desativado'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setEditing(b)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  <span>Editar</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(b.id)}
                  className="p-2 rounded-lg border border-red-200 text-red-600 hover:bg-red-50"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Banner Editor Modal + Live Preview */}
      {editing && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-5xl max-h-[92vh] flex flex-col overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <h3 className="font-display font-bold text-lg text-slate-950">
                {editing.id ? 'Editar Banner + Prévia em Tempo Real' : 'Novo Banner + Prévia'}
              </h3>
              <button type="button" onClick={() => setEditing(null)} className="p-2 rounded-lg text-slate-500">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="flex-1 overflow-y-auto p-6 space-y-6">
              {/* Live Preview Box */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    Prévia Antes de Publicar
                  </span>
                  <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-slate-100">
                    <button
                      type="button"
                      onClick={() => setPreviewMode('desktop')}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded text-xs font-semibold ${
                        previewMode === 'desktop' ? 'bg-white shadow-xs text-slate-900' : 'text-slate-500'
                      }`}
                    >
                      <Monitor className="w-3.5 h-3.5" /> Computador
                    </button>
                    <button
                      type="button"
                      onClick={() => setPreviewMode('mobile')}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded text-xs font-semibold ${
                        previewMode === 'mobile' ? 'bg-white shadow-xs text-slate-900' : 'text-slate-500'
                      }`}
                    >
                      <Smartphone className="w-3.5 h-3.5" /> Celular
                    </button>
                  </div>
                </div>

                <div
                  className={`mx-auto rounded-2xl overflow-hidden border border-slate-200 p-6 transition-all ${
                    previewMode === 'mobile' ? 'max-w-[360px]' : 'w-full'
                  }`}
                  style={{ backgroundColor: editing.background_color || '#070B14', color: editing.text_color || '#FFFFFF' }}
                >
                  <div
                    className={`grid gap-4 items-center ${
                      previewMode === 'mobile' ? 'grid-cols-1' : 'grid-cols-12'
                    }`}
                  >
                    <div
                      className={`space-y-2 ${
                        previewMode === 'mobile'
                          ? ''
                          : editing.text_position === 'center'
                          ? 'col-span-12 text-center'
                          : editing.text_position === 'right'
                          ? 'col-span-6 order-2'
                          : 'col-span-6'
                      }`}
                    >
                      {editing.kicker && <p className="text-[10px] font-bold uppercase tracking-widest opacity-80">{editing.kicker}</p>}
                      <p className="font-display font-extrabold text-xl sm:text-2xl leading-tight">
                        {editing.title} <span className="text-blue-400">{editing.highlight_text}</span>
                      </p>
                      <p className="text-xs opacity-80 line-clamp-2">{editing.subtitle}</p>
                      {editing.cta_text && (
                        <span
                          className="inline-block px-4 py-2 rounded-lg text-xs font-bold text-white"
                          style={{ backgroundColor: editing.button_color || '#2563EB' }}
                        >
                          {editing.cta_text}
                        </span>
                      )}
                    </div>
                    {editing.text_position !== 'center' && (
                      <div className={previewMode === 'mobile' ? '' : editing.text_position === 'right' ? 'col-span-6 order-1' : 'col-span-6'}>
                        {(previewMode === 'mobile'
                          ? sanitizeMediaUrl(editing.mobile_image_url || editing.desktop_image_url)
                          : sanitizeMediaUrl(editing.desktop_image_url)) && (
                          <img
                            src={
                              previewMode === 'mobile'
                                ? sanitizeMediaUrl(editing.mobile_image_url || editing.desktop_image_url)
                                : sanitizeMediaUrl(editing.desktop_image_url)
                            }
                            alt=""
                            className="w-full h-36 object-cover rounded-xl"
                          />
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Local do Banner</label>
                  <select
                    value={editing.placement || 'hero'}
                    onChange={(e) => setEditing({ ...editing, placement: e.target.value as any })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white"
                  >
                    <option value="hero">Carrossel Principal (Topo)</option>
                    <option value="mid_promo">Banner Intermediário</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Posicionamento do Texto</label>
                  <select
                    value={editing.text_position || 'left'}
                    onChange={(e) => setEditing({ ...editing, text_position: e.target.value as any })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white"
                  >
                    <option value="left">Esquerda</option>
                    <option value="center">Centralizado</option>
                    <option value="right">Direita</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Ordem de Exibição</label>
                  <input
                    type="number"
                    min="0"
                    value={editing.display_order ?? 1}
                    onChange={(e) => setEditing({ ...editing, display_order: Number(e.target.value) })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm tabular-nums"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Rótulo Superior (Kicker)</label>
                  <input
                    type="text"
                    value={editing.kicker || ''}
                    onChange={(e) => setEditing({ ...editing, kicker: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Selo de Desconto</label>
                  <input
                    type="text"
                    value={editing.discount_badge || ''}
                    onChange={(e) => setEditing({ ...editing, discount_badge: e.target.value })}
                    placeholder="Ex: ATÉ 25% OFF"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Título Principal *</label>
                  <input
                    type="text"
                    required
                    value={editing.title || ''}
                    onChange={(e) => setEditing({ ...editing, title: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Texto Destacado (Azul)</label>
                  <input
                    type="text"
                    value={editing.highlight_text || ''}
                    onChange={(e) => setEditing({ ...editing, highlight_text: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Subtítulo</label>
                <textarea
                  rows={2}
                  value={editing.subtitle || ''}
                  onChange={(e) => setEditing({ ...editing, subtitle: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Texto Botão Principal</label>
                  <input
                    type="text"
                    value={editing.cta_text || ''}
                    onChange={(e) => setEditing({ ...editing, cta_text: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Destino do Botão Principal</label>
                  <input
                    type="text"
                    value={editing.cta_link || ''}
                    onChange={(e) => setEditing({ ...editing, cta_link: e.target.value })}
                    placeholder="#produtos, #categorias, #whatsapp-direto ou https://..."
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Texto Botão Secundário</label>
                  <input
                    type="text"
                    value={editing.secondary_cta_text || ''}
                    onChange={(e) => setEditing({ ...editing, secondary_cta_text: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Destino Botão Secundário</label>
                  <input
                    type="text"
                    value={editing.secondary_cta_link || ''}
                    onChange={(e) => setEditing({ ...editing, secondary_cta_link: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Cor de Fundo</label>
                  <input
                    type="color"
                    value={editing.background_color || '#070B14'}
                    onChange={(e) => setEditing({ ...editing, background_color: e.target.value })}
                    className="w-full h-10 rounded-xl border border-slate-200 p-1 cursor-pointer"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Cor do Texto</label>
                  <input
                    type="color"
                    value={editing.text_color || '#FFFFFF'}
                    onChange={(e) => setEditing({ ...editing, text_color: e.target.value })}
                    className="w-full h-10 rounded-xl border border-slate-200 p-1 cursor-pointer"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Cor do Botão</label>
                  <input
                    type="color"
                    value={editing.button_color || '#2563EB'}
                    onChange={(e) => setEditing({ ...editing, button_color: e.target.value })}
                    className="w-full h-10 rounded-xl border border-slate-200 p-1 cursor-pointer"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <MediaUploader
                  label="Imagem para Computador (Desktop)"
                  value={editing.desktop_image_url || ''}
                  accessToken={accessToken}
                  onError={(m) => toast(m, 'error')}
                  onSuccess={(m) => toast(m, 'success')}
                  onChange={(url) => setEditing({ ...editing, desktop_image_url: url })}
                />
                <MediaUploader
                  label="Imagem para Celular (Mobile - opcional)"
                  value={editing.mobile_image_url || ''}
                  accessToken={accessToken}
                  onError={(m) => toast(m, 'error')}
                  onSuccess={(m) => toast(m, 'success')}
                  onChange={(url) => setEditing({ ...editing, mobile_image_url: url })}
                />
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setEditing(null)}
                  className="px-4 py-2.5 rounded-xl border border-slate-200 text-sm font-semibold"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-blue-600 text-white text-sm font-semibold"
                >
                  {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>Salvar Banner</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
