import React, { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Eye,
  EyeOff,
  History,
  Loader2,
  Monitor,
  Plus,
  RotateCcw,
  Save,
  Smartphone,
  Trash2,
  Undo2,
} from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import type { SectionConfig, VisualHistoryEntry, VisualSettings } from '../../types/store';
import { Footer } from '../store/Footer';
import { Header } from '../store/Header';
import { StoreSections } from '../store/StoreSections';
import { MediaUploader } from './MediaUploader';

interface AdminVisualEditorProps {
  mode: 'identity' | 'editor';
  accessToken: string;
  draftVisual: VisualSettings;
  publishedVisual: VisualSettings;
  visualHistory: VisualHistoryEntry[];
  onRefresh: () => Promise<void>;
  toast: (msg: string, type?: 'success' | 'error' | 'info') => void;
}

export function AdminVisualEditor({
  mode,
  accessToken,
  draftVisual,
  visualHistory,
  onRefresh,
  toast,
}: AdminVisualEditorProps) {
  const { setPreviewVisualOverride, reloadStore } = useStore();
  const [localVisual, setLocalVisual] = useState<VisualSettings>(draftVisual);
  const [undoStack, setUndoStack] = useState<VisualSettings[]>([]);
  const [activeTab, setActiveTab] = useState<'brand' | 'colors' | 'header_footer' | 'sections'>(
    mode === 'editor' ? 'sections' : 'brand'
  );
  const [selectedSectionId, setSelectedSectionId] = useState<string>(
    draftVisual.sections?.[0]?.id || 'sec-hero'
  );
  const [previewDevice, setPreviewDevice] = useState<'desktop' | 'mobile'>('desktop');
  const [savingDraft, setSavingDraft] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [showHistory, setShowHistory] = useState(false);

  React.useEffect(() => {
    setLocalVisual(draftVisual);
  }, [draftVisual]);

  React.useEffect(() => {
    if (mode === 'editor') setActiveTab('sections');
    else if (activeTab === 'sections') setActiveTab('brand');
  }, [mode]);

  // Sync live preview with StoreContext while editing
  React.useEffect(() => {
    setPreviewVisualOverride(localVisual);
    return () => setPreviewVisualOverride(null);
  }, [localVisual, setPreviewVisualOverride]);

  const updateVisual = (updater: (prev: VisualSettings) => VisualSettings) => {
    setUndoStack((s) => [localVisual, ...s].slice(0, 20));
    setLocalVisual((prev) => updater(prev));
  };

  const handleUndo = () => {
    if (undoStack.length === 0) return;
    const [last, ...rest] = undoStack;
    setUndoStack(rest);
    setLocalVisual(last);
    toast('Última alteração desfeita.', 'info');
  };

  const handleSaveDraft = async (label = 'Rascunho manual') => {
    setSavingDraft(true);
    try {
      const res = await fetch('/api/admin/visual-settings/draft', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({ draftVisual: localVisual, label }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Erro ao salvar rascunho.');
      toast('Rascunho salvo no Supabase!', 'success');
      await onRefresh();
    } catch (err: any) {
      toast(err.message, 'error');
    } finally {
      setSavingDraft(false);
    }
  };

  const handlePublish = async () => {
    setPublishing(true);
    try {
      const res = await fetch('/api/admin/visual-settings/publish', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({ visualSettings: localVisual }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Erro ao publicar alterações.');
      toast('Alterações publicadas na loja ao vivo!', 'success');
      await Promise.all([onRefresh(), reloadStore()]);
    } catch (err: any) {
      toast(err.message, 'error');
    } finally {
      setPublishing(false);
    }
  };

  const handleRestoreVersion = (entry: VisualHistoryEntry) => {
    setUndoStack((s) => [localVisual, ...s].slice(0, 20));
    setLocalVisual(entry.snapshot);
    setShowHistory(false);
    toast(`Versão "${entry.label}" restaurada no rascunho. Clique em Publicar para aplicar na loja.`, 'info');
  };

  const moveSection = (index: number, dir: -1 | 1) => {
    const target = index + dir;
    if (target < 0 || target >= localVisual.sections.length) return;
    updateVisual((prev) => {
      const copy = [...prev.sections];
      const [moved] = copy.splice(index, 1);
      copy.splice(target, 0, moved);
      return { ...prev, sections: copy };
    });
  };

  const updateSection = (id: string, patch: Partial<SectionConfig>) => {
    updateVisual((prev) => ({
      ...prev,
      sections: prev.sections.map((s) => (s.id === id ? { ...s, ...patch } : s)),
    }));
  };

  const selectedSection = localVisual.sections.find((s) => s.id === selectedSectionId) || localVisual.sections[0];

  return (
    <div className="space-y-5">
      {/* Top Action Toolbar */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h2 className="font-display font-bold text-xl text-slate-950">
            {mode === 'editor' ? 'Editor Visual Integrado' : 'Identidade Visual da Loja'}
          </h2>
          <p className="text-xs text-slate-500">
            Clique em qualquer seção da prévia ou edite cores, tipografia, logotipo e textos em tempo real.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={undoStack.length === 0}
            onClick={handleUndo}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40"
          >
            <Undo2 className="w-4 h-4" />
            <span>Desfazer</span>
          </button>

          <button
            type="button"
            onClick={() => setShowHistory((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <History className="w-4 h-4" />
            <span>Histórico ({visualHistory.length})</span>
          </button>

          <button
            type="button"
            disabled={savingDraft}
            onClick={() => handleSaveDraft()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-blue-200 bg-blue-50 text-xs font-semibold text-blue-700 hover:bg-blue-100 disabled:opacity-50"
          >
            {savingDraft ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            <span>Salvar Rascunho</span>
          </button>

          <button
            type="button"
            disabled={publishing}
            onClick={handlePublish}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-xs font-semibold text-white shadow-sm disabled:opacity-50"
          >
            {publishing ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
            <span>Publicar Alterações</span>
          </button>
        </div>
      </div>

      {/* Version History Drawer */}
      {showHistory && (
        <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3">
          <p className="font-display font-bold text-sm text-slate-900">Restaurar Configurações Anteriores</p>
          {visualHistory.length === 0 ? (
            <p className="text-xs text-slate-400">Nenhuma versão anterior salva ainda.</p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {visualHistory.map((h) => (
                <div
                  key={h.id}
                  className="p-3 rounded-xl border border-slate-200 flex items-center justify-between gap-2 bg-slate-50"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-slate-800 truncate">{h.label}</p>
                    <p className="text-[11px] text-slate-500">
                      {new Date(h.saved_at).toLocaleString('pt-BR')}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleRestoreVersion(h)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 text-xs font-semibold text-blue-600 hover:bg-blue-50 shrink-0"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Restaurar</span>
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Split Screen Builder: Controls Left + Live Preview Right */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* Left Controls */}
        <div className="xl:col-span-5 bg-white border border-slate-200 rounded-2xl overflow-hidden">
          <div className="grid grid-cols-4 border-b border-slate-200 bg-slate-50 text-xs font-semibold">
            {[
              { id: 'brand', label: 'Marca' },
              { id: 'colors', label: 'Cores' },
              { id: 'header_footer', label: 'Menu/Rodapé' },
              { id: 'sections', label: 'Seções' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id as any)}
                className={`py-3 px-2 text-center border-b-2 transition-colors ${
                  activeTab === tab.id
                    ? 'border-blue-600 text-blue-600 bg-white'
                    : 'border-transparent text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="p-5 space-y-5 max-h-[75vh] overflow-y-auto">
            {activeTab === 'brand' && (
              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Nome da Loja</label>
                  <input
                    type="text"
                    value={localVisual.store_name}
                    onChange={(e) => updateVisual((p) => ({ ...p, store_name: e.target.value }))}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Subtítulo / Slogan</label>
                  <input
                    type="text"
                    value={localVisual.store_tagline}
                    onChange={(e) => updateVisual((p) => ({ ...p, store_tagline: e.target.value }))}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                  />
                </div>

                <MediaUploader
                  label="Logotipo da Loja"
                  value={localVisual.logo_url}
                  accessToken={accessToken}
                  onError={(m) => toast(m, 'error')}
                  onSuccess={(m) => toast(m, 'success')}
                  onChange={(url) => updateVisual((p) => ({ ...p, logo_url: url }))}
                />

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Tamanho do Logo ({localVisual.logo_height}px)
                    </label>
                    <input
                      type="range"
                      min="24"
                      max="48"
                      value={localVisual.logo_height}
                      onChange={(e) => updateVisual((p) => ({ ...p, logo_height: Number(e.target.value) }))}
                      className="w-full"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Posição do Logo</label>
                    <select
                      value={localVisual.logo_position}
                      onChange={(e) => updateVisual((p) => ({ ...p, logo_position: e.target.value as any }))}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white"
                    >
                      <option value="left">Esquerda</option>
                      <option value="center">Centralizado</option>
                    </select>
                  </div>
                </div>

                <MediaUploader
                  label="Favicon do Site (Ícone da aba)"
                  value={localVisual.favicon_url}
                  accessToken={accessToken}
                  onError={(m) => toast(m, 'error')}
                  onSuccess={(m) => toast(m, 'success')}
                  onChange={(url) => updateVisual((p) => ({ ...p, favicon_url: url }))}
                />
              </div>
            )}

            {activeTab === 'colors' && (
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  {[
                    { key: 'primary_color', label: 'Cor Primária' },
                    { key: 'secondary_color', label: 'Cor Secundária' },
                    { key: 'background_color', label: 'Cor de Fundo' },
                    { key: 'text_color', label: 'Cor dos Textos' },
                    { key: 'button_color', label: 'Cor dos Botões' },
                  ].map((c) => (
                    <div key={c.key}>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">{c.label}</label>
                      <div className="flex items-center gap-2">
                        <input
                          type="color"
                          value={(localVisual as any)[c.key] || '#2563EB'}
                          onChange={(e) => updateVisual((p) => ({ ...p, [c.key]: e.target.value }))}
                          className="w-10 h-9 rounded-lg border border-slate-200 p-0.5 cursor-pointer"
                        />
                        <input
                          type="text"
                          value={(localVisual as any)[c.key] || ''}
                          onChange={(e) => updateVisual((p) => ({ ...p, [c.key]: e.target.value }))}
                          className="flex-1 px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-mono"
                        />
                      </div>
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-2 gap-3 pt-2 border-t border-slate-100">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Fonte dos Títulos</label>
                    <select
                      value={localVisual.font_display}
                      onChange={(e) => updateVisual((p) => ({ ...p, font_display: e.target.value as any }))}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white"
                    >
                      <option value="Outfit">Outfit (Moderna Tech)</option>
                      <option value="Plus Jakarta Sans">Plus Jakarta Sans</option>
                      <option value="Manrope">Manrope</option>
                      <option value="DM Sans">DM Sans</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Fonte dos Textos</label>
                    <select
                      value={localVisual.font_body}
                      onChange={(e) => updateVisual((p) => ({ ...p, font_body: e.target.value as any }))}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white"
                    >
                      <option value="Plus Jakarta Sans">Plus Jakarta Sans</option>
                      <option value="DM Sans">DM Sans</option>
                      <option value="Manrope">Manrope</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Arredondamento de Bordas e Cards
                  </label>
                  <select
                    value={localVisual.border_radius}
                    onChange={(e) => updateVisual((p) => ({ ...p, border_radius: e.target.value as any }))}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white"
                  >
                    <option value="sharp">Reto / Técnico (6px)</option>
                    <option value="medium">Moderado (12px)</option>
                    <option value="rounded">Arredondado Premium (18px)</option>
                    <option value="pill">Super Arredondado (24px)</option>
                  </select>
                </div>

                <div className="pt-3 border-t border-slate-100 space-y-2">
                  <p className="text-xs font-bold text-slate-800">Personalização dos Cards de Produto</p>
                  {[
                    { key: 'show_brand', label: 'Exibir marca e categoria no card' },
                    { key: 'show_rating', label: 'Exibir estrelas de avaliação' },
                    { key: 'show_discount_badge', label: 'Exibir selo automático de % OFF' },
                    { key: 'show_whatsapp_quick', label: 'Exibir atalho de WhatsApp no card' },
                  ].map((opt) => (
                    <label key={opt.key} className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={(localVisual.card_style as any)[opt.key]}
                        onChange={(e) =>
                          updateVisual((p) => ({
                            ...p,
                            card_style: { ...p.card_style, [opt.key]: e.target.checked },
                          }))
                        }
                      />
                      <span>{opt.label}</span>
                    </label>
                  ))}
                </div>
              </div>
            )}

            {activeTab === 'header_footer' && (
              <div className="space-y-4">
                <label className="flex items-center gap-2 text-xs font-semibold text-slate-800 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={localVisual.top_bar_enabled}
                    onChange={(e) => updateVisual((p) => ({ ...p, top_bar_enabled: e.target.checked }))}
                  />
                  <span>Exibir barra promocional no topo</span>
                </label>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Texto da Barra Promocional</label>
                  <input
                    type="text"
                    value={localVisual.top_bar_text}
                    onChange={(e) => updateVisual((p) => ({ ...p, top_bar_text: e.target.value }))}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                  />
                </div>

                <div className="space-y-2 pt-2 border-t border-slate-100">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-bold text-slate-800">Menu de Navegação</label>
                    <button
                      type="button"
                      onClick={() =>
                        updateVisual((p) => ({
                          ...p,
                          nav_menu: [...p.nav_menu, { id: `nav-${Date.now()}`, label: 'Novo Link', target: '#produtos' }],
                        }))
                      }
                      className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600"
                    >
                      <Plus className="w-3.5 h-3.5" /> Link
                    </button>
                  </div>
                  {localVisual.nav_menu.map((item, idx) => (
                    <div key={item.id} className="grid grid-cols-12 gap-2 items-center">
                      <input
                        type="text"
                        value={item.label}
                        onChange={(e) =>
                          updateVisual((p) => {
                            const nav = [...p.nav_menu];
                            nav[idx] = { ...nav[idx], label: e.target.value };
                            return { ...p, nav_menu: nav };
                          })
                        }
                        className="col-span-5 px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs"
                      />
                      <input
                        type="text"
                        value={item.target}
                        onChange={(e) =>
                          updateVisual((p) => {
                            const nav = [...p.nav_menu];
                            nav[idx] = { ...nav[idx], target: e.target.value };
                            return { ...p, nav_menu: nav };
                          })
                        }
                        className="col-span-6 px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          updateVisual((p) => ({
                            ...p,
                            nav_menu: p.nav_menu.filter((_, i) => i !== idx),
                          }))
                        }
                        className="col-span-1 text-red-500 p-1"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>

                <div className="pt-2 border-t border-slate-100 space-y-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Descrição do Rodapé</label>
                    <textarea
                      rows={3}
                      value={localVisual.footer_description}
                      onChange={(e) => updateVisual((p) => ({ ...p, footer_description: e.target.value }))}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Texto de Copyright</label>
                    <input
                      type="text"
                      value={localVisual.footer_copyright}
                      onChange={(e) => updateVisual((p) => ({ ...p, footer_copyright: e.target.value }))}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                    />
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'sections' && (
              <div className="space-y-4">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Ordem e Visibilidade das Seções
                </p>
                <div className="space-y-2">
                  {localVisual.sections.map((sec, idx) => (
                    <div
                      key={sec.id}
                      onClick={() => setSelectedSectionId(sec.id)}
                      className={`p-3 rounded-xl border flex items-center justify-between gap-2 cursor-pointer transition-all ${
                        selectedSectionId === sec.id
                          ? 'border-blue-600 bg-blue-50/70'
                          : 'border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      <span className="text-xs font-semibold text-slate-800 truncate">{sec.label}</span>
                      <div className="flex items-center gap-1 shrink-0" onClick={(e) => e.stopPropagation()}>
                        <button
                          type="button"
                          onClick={() => moveSection(idx, -1)}
                          className="p-1 rounded hover:bg-white text-slate-500"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => moveSection(idx, 1)}
                          className="p-1 rounded hover:bg-white text-slate-500"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => updateSection(sec.id, { enabled: !sec.enabled })}
                          className={`p-1 rounded ${sec.enabled ? 'text-emerald-600' : 'text-slate-400'}`}
                        >
                          {sec.enabled ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Selected Section Properties */}
                {selectedSection && (
                  <div className="pt-4 border-t border-slate-200 space-y-3">
                    <p className="text-xs font-bold text-blue-700">
                      Configurações: {selectedSection.label}
                    </p>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Título da Seção</label>
                      <input
                        type="text"
                        value={selectedSection.title}
                        onChange={(e) => updateSection(selectedSection.id, { title: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Subtítulo</label>
                      <textarea
                        rows={2}
                        value={selectedSection.subtitle}
                        onChange={(e) => updateSection(selectedSection.id, { subtitle: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">Espaçamento Vertical</label>
                        <select
                          value={selectedSection.padding_y}
                          onChange={(e) =>
                            updateSection(selectedSection.id, { padding_y: e.target.value as any })
                          }
                          className="w-full px-2.5 py-2 rounded-xl border border-slate-200 text-xs bg-white"
                        >
                          <option value="compact">Compacto</option>
                          <option value="normal">Normal</option>
                          <option value="spacious">Amplo</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">Cor de Fundo</label>
                        <input
                          type="color"
                          value={selectedSection.bg_color || '#FFFFFF'}
                          onChange={(e) => updateSection(selectedSection.id, { bg_color: e.target.value })}
                          className="w-full h-9 rounded-xl border border-slate-200 p-0.5 cursor-pointer"
                        />
                      </div>
                    </div>

                    {(selectedSection.type === 'promo_banner' || selectedSection.type === 'split_promos') && (
                      <MediaUploader
                        label="Imagem Principal da Seção"
                        value={selectedSection.extra_image_url || ''}
                        accessToken={accessToken}
                        onError={(m) => toast(m, 'error')}
                        onChange={(url) => updateSection(selectedSection.id, { extra_image_url: url })}
                      />
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Right Live Preview */}
        <div className="xl:col-span-7 bg-slate-100 border border-slate-200 rounded-2xl p-4 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-600">
              Prévia Interativa em Tempo Real
            </span>
            <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-white border border-slate-200">
              <button
                type="button"
                onClick={() => setPreviewDevice('desktop')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold ${
                  previewDevice === 'desktop' ? 'bg-slate-900 text-white' : 'text-slate-600'
                }`}
              >
                <Monitor className="w-3.5 h-3.5" />
                <span>Computador</span>
              </button>
              <button
                type="button"
                onClick={() => setPreviewDevice('mobile')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold ${
                  previewDevice === 'mobile' ? 'bg-slate-900 text-white' : 'text-slate-600'
                }`}
              >
                <Smartphone className="w-3.5 h-3.5" />
                <span>Celular</span>
              </button>
            </div>
          </div>

          <div
            className={`mx-auto bg-white rounded-2xl border border-slate-300 shadow-inner overflow-y-auto max-h-[75vh] transition-all ${
              previewDevice === 'mobile' ? 'max-w-[390px]' : 'w-full'
            }`}
            style={{ backgroundColor: localVisual.background_color, color: localVisual.text_color }}
          >
            <Header onOpenAdmin={() => {}} />
            <StoreSections
              selectedSectionId={selectedSectionId}
              onSelectSectionInEditor={(id) => {
                setSelectedSectionId(id);
                setActiveTab('sections');
              }}
            />
            <Footer onOpenAdmin={() => {}} />
          </div>
        </div>
      </div>
    </div>
  );
}
