import React, { useState } from 'react';
import { Check, ExternalLink, Loader2, MessageCircle, Plus, Star, Trash2 } from 'lucide-react';
import { buildWhatsAppUrl } from '../../lib/whatsapp';
import type { GeneralSettings, Product, Review, WhatsAppSettings } from '../../types/store';
import { MediaUploader } from './MediaUploader';

export function AdminWhatsApp({
  accessToken,
  whatsappSettings,
  storeName,
  onRefresh,
  onReloadStore,
  toast,
}: {
  accessToken: string;
  whatsappSettings: WhatsAppSettings;
  storeName: string;
  onRefresh: () => Promise<void>;
  onReloadStore: () => Promise<void>;
  toast: (msg: string, type?: 'success' | 'error' | 'info') => void;
}) {
  const [form, setForm] = useState<WhatsAppSettings>(whatsappSettings);
  const [saving, setSaving] = useState(false);

  React.useEffect(() => {
    setForm(whatsappSettings);
  }, [whatsappSettings]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch('/api/admin/whatsapp-settings', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({ whatsappSettings: form }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Erro ao salvar WhatsApp.');
      toast('Configurações de WhatsApp atualizadas em toda a loja!', 'success');
      await Promise.all([onRefresh(), onReloadStore()]);
    } catch (err: any) {
      toast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSave} className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display font-bold text-2xl text-slate-950">Configurações do WhatsApp</h2>
          <p className="text-sm text-slate-500">
            Configure o número principal, mensagens automáticas, botão flutuante e teste os links.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <a
            href={buildWhatsAppUrl(form.main_number, form.greeting_message)}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-emerald-200 bg-emerald-50 text-emerald-700 text-xs font-semibold hover:bg-emerald-100"
          >
            <ExternalLink className="w-4 h-4" />
            <span>Testar Link de Atendimento</span>
          </a>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 text-white text-sm font-semibold"
          >
            {saving && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>Salvar WhatsApp</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
          <h3 className="font-display font-bold text-base text-slate-900">Número Principal e Mensagens</h3>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Número Principal do WhatsApp (DDI + DDD + Número)
            </label>
            <input
              type="text"
              required
              value={form.main_number}
              onChange={(e) => setForm({ ...form, main_number: e.target.value.replace(/\D/g, '') })}
              placeholder="5511999999999"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-mono tabular-nums"
            />
          </div>

          <label className="flex items-center gap-2 text-xs font-semibold text-slate-800 cursor-pointer">
            <input
              type="checkbox"
              checked={form.auto_sync_buttons}
              onChange={(e) => setForm({ ...form, auto_sync_buttons: e.target.checked })}
            />
            <span>Atualizar automaticamente todos os botões para o número principal</span>
          </label>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Mensagem de Saudação Automática</label>
            <textarea
              rows={2}
              value={form.greeting_message}
              onChange={(e) => setForm({ ...form, greeting_message: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Modelo da Mensagem de Finalização do Pedido (use {'{loja}'}, {'{itens}'}, {'{total}'})
            </label>
            <textarea
              rows={5}
              value={form.checkout_template}
              onChange={(e) => setForm({ ...form, checkout_template: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-mono"
            />
            <p className="text-[11px] text-slate-400 mt-1">
              Prévia do título: Olá! Gostaria de finalizar meu pedido na *{storeName}*
            </p>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
          <h3 className="font-display font-bold text-base text-slate-900">Botão Flutuante & Botões dos Produtos</h3>

          <label className="flex items-center gap-2 text-sm font-semibold text-slate-800 cursor-pointer">
            <input
              type="checkbox"
              checked={form.floating_enabled}
              onChange={(e) => setForm({ ...form, floating_enabled: e.target.checked })}
            />
            <span>Ativar botão flutuante de WhatsApp na loja</span>
          </label>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Texto do Botão Flutuante</label>
              <input
                type="text"
                value={form.floating_text}
                onChange={(e) => setForm({ ...form, floating_text: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Cor do Botão</label>
              <input
                type="color"
                value={form.floating_color}
                onChange={(e) => setForm({ ...form, floating_color: e.target.value })}
                className="w-full h-10 rounded-xl border border-slate-200 p-1 cursor-pointer"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Posição na Tela</label>
              <select
                value={form.floating_position}
                onChange={(e) => setForm({ ...form, floating_position: e.target.value as any })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white"
              >
                <option value="bottom-right">Inferior Direito</option>
                <option value="bottom-left">Inferior Esquerdo</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 pt-3 border-t border-slate-100">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Texto Botão Comprar Produto</label>
              <input
                type="text"
                value={form.product_button_text}
                onChange={(e) => setForm({ ...form, product_button_text: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Cor Botão Comprar Produto</label>
              <input
                type="color"
                value={form.product_button_color}
                onChange={(e) => setForm({ ...form, product_button_color: e.target.value })}
                className="w-full h-10 rounded-xl border border-slate-200 p-1 cursor-pointer"
              />
            </div>
          </div>

          {!form.auto_sync_buttons && (
            <div className="pt-3 border-t border-slate-100 space-y-3">
              <p className="text-xs font-bold text-slate-800">Números Específicos por Botão</p>
              {form.button_overrides.map((ov, idx) => (
                <div key={ov.id} className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                  <p className="text-xs font-semibold text-slate-700">{ov.label}</p>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      value={ov.custom_number}
                      onChange={(e) => {
                        const list = [...form.button_overrides];
                        list[idx] = { ...list[idx], custom_number: e.target.value.replace(/\D/g, '') };
                        setForm({ ...form, button_overrides: list });
                      }}
                      placeholder="Número (vazio = principal)"
                      className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-xs"
                    />
                    <input
                      type="text"
                      value={ov.custom_message}
                      onChange={(e) => {
                        const list = [...form.button_overrides];
                        list[idx] = { ...list[idx], custom_message: e.target.value };
                        setForm({ ...form, button_overrides: list });
                      }}
                      placeholder="Mensagem personalizada"
                      className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-xs"
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </form>
  );
}

export function AdminReviews({
  accessToken,
  reviews,
  products,
  generalSettings,
  onRefresh,
  onReloadStore,
  toast,
}: {
  accessToken: string;
  reviews: Review[];
  products: Product[];
  generalSettings: GeneralSettings;
  onRefresh: () => Promise<void>;
  onReloadStore: () => Promise<void>;
  toast: (msg: string, type?: 'success' | 'error' | 'info') => void;
}) {
  const [filterProductId, setFilterProductId] = useState('all');
  const [filterStars, setFilterStars] = useState('all');
  const [replyMap, setReplyMap] = useState<Record<string, string>>({});

  const filtered = reviews.filter((r) => {
    if (filterProductId !== 'all' && r.product_id !== filterProductId) return false;
    if (filterStars !== 'all' && r.rating !== Number(filterStars)) return false;
    return true;
  });

  const handleModerate = async (rev: Review, status: 'approved' | 'rejected') => {
    try {
      const res = await fetch(`/api/admin/reviews/${rev.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({
          status,
          admin_reply: replyMap[rev.id] ?? rev.admin_reply,
        }),
      });
      if (!res.ok) throw new Error('Erro ao moderar avaliação');
      toast(`Avaliação ${status === 'approved' ? 'aprovada' : 'rejeitada'}!`, 'success');
      await Promise.all([onRefresh(), onReloadStore()]);
    } catch (err: any) {
      toast(err.message, 'error');
    }
  };

  const handleDelete = async (id: string) => {
    try {
      const res = await fetch(`/api/admin/reviews/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      if (!res.ok) throw new Error('Erro ao excluir');
      toast('Avaliação excluída.', 'success');
      await Promise.all([onRefresh(), onReloadStore()]);
    } catch (err: any) {
      toast(err.message, 'error');
    }
  };

  const toggleReviewsEnabled = async () => {
    try {
      const res = await fetch('/api/admin/general-settings', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({
          generalSettings: { ...generalSettings, reviews_enabled: !generalSettings.reviews_enabled },
        }),
      });
      if (!res.ok) throw new Error('Erro ao atualizar configuração');
      toast('Preferência de avaliações atualizada!', 'success');
      await Promise.all([onRefresh(), onReloadStore()]);
    } catch (err: any) {
      toast(err.message, 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display font-bold text-2xl text-slate-950">Gerenciamento de Avaliações</h2>
          <p className="text-sm text-slate-500">Aprove, responda ou remova comentários enviados pelos clientes.</p>
        </div>
        <label className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-slate-800 cursor-pointer">
          <input
            type="checkbox"
            checked={generalSettings.reviews_enabled}
            onChange={toggleReviewsEnabled}
          />
          <span>Avaliações Ativadas na Loja</span>
        </label>
      </div>

      <div className="flex flex-wrap gap-3">
        <select
          value={filterProductId}
          onChange={(e) => setFilterProductId(e.target.value)}
          className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-sm"
        >
          <option value="all">Todos os Produtos</option>
          {products.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>

        <select
          value={filterStars}
          onChange={(e) => setFilterStars(e.target.value)}
          className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-sm"
        >
          <option value="all">Todas as Estrelas</option>
          {[5, 4, 3, 2, 1].map((s) => (
            <option key={s} value={String(s)}>
              {s} estrelas
            </option>
          ))}
        </select>
      </div>

      <div className="space-y-4">
        {filtered.map((rev) => {
          const prod = products.find((p) => p.id === rev.product_id);
          return (
            <div key={rev.id} className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="font-display font-bold text-sm text-slate-900">{rev.customer_name}</span>
                  <span className="text-xs text-slate-400 mx-2">·</span>
                  <span className="text-xs font-medium text-blue-600">{prod?.name || 'Produto'}</span>
                </div>
                <div className="flex items-center gap-3">
                  <div className="flex items-center gap-0.5">
                    {[1, 2, 3, 4, 5].map((s) => (
                      <Star
                        key={s}
                        className={`w-4 h-4 ${s <= rev.rating ? 'fill-amber-400 text-amber-400' : 'text-slate-200'}`}
                      />
                    ))}
                  </div>
                  <span
                    className={`px-2.5 py-0.5 rounded-md text-[11px] font-bold uppercase ${
                      rev.status === 'approved'
                        ? 'bg-emerald-50 text-emerald-700'
                        : rev.status === 'rejected'
                        ? 'bg-red-50 text-red-700'
                        : 'bg-amber-50 text-amber-700'
                    }`}
                  >
                    {rev.status === 'approved' ? 'Aprovada' : rev.status === 'rejected' ? 'Rejeitada' : 'Pendente'}
                  </span>
                </div>
              </div>

              <p className="text-sm text-slate-700">{rev.comment}</p>

              <div className="flex flex-col sm:flex-row gap-2 pt-2">
                <input
                  type="text"
                  value={replyMap[rev.id] ?? rev.admin_reply ?? ''}
                  onChange={(e) => setReplyMap({ ...replyMap, [rev.id]: e.target.value })}
                  placeholder="Escrever resposta oficial da loja..."
                  className="flex-1 px-3 py-2 rounded-xl border border-slate-200 text-xs"
                />
                <button
                  type="button"
                  onClick={() => handleModerate(rev, 'approved')}
                  className="inline-flex items-center justify-center gap-1 px-3.5 py-2 rounded-xl bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700"
                >
                  <Check className="w-3.5 h-3.5" /> Aprovar / Responder
                </button>
                <button
                  type="button"
                  onClick={() => handleModerate(rev, 'rejected')}
                  className="px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Rejeitar
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(rev.id)}
                  className="p-2 rounded-xl border border-red-200 text-red-600 hover:bg-red-50"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function AdminGeneral({
  accessToken,
  generalSettings,
  onRefresh,
  onReloadStore,
  toast,
}: {
  accessToken: string;
  generalSettings: GeneralSettings;
  onRefresh: () => Promise<void>;
  onReloadStore: () => Promise<void>;
  toast: (msg: string, type?: 'success' | 'error' | 'info') => void;
}) {
  const [form, setForm] = useState<GeneralSettings>(generalSettings);
  const [saving, setSaving] = useState(false);

  React.useEffect(() => {
    setForm(generalSettings);
  }, [generalSettings]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch('/api/admin/general-settings', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({ generalSettings: form }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Erro ao salvar configurações');
      toast('Configurações gerais salvas no Supabase!', 'success');
      await Promise.all([onRefresh(), onReloadStore()]);
    } catch (err: any) {
      toast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSave} className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display font-bold text-2xl text-slate-950">Configurações Gerais & SEO</h2>
          <p className="text-sm text-slate-500">Dados comerciais, redes sociais, entregas, políticas, FAQ e SEO.</p>
        </div>
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 text-white text-sm font-semibold"
        >
          {saving && <Loader2 className="w-4 h-4 animate-spin" />}
          <span>Salvar Configurações</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
          <h3 className="font-display font-bold text-base text-slate-900">Dados Comerciais & Contato</h3>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Nome Comercial / Razão Social</label>
            <input
              type="text"
              value={form.business_name}
              onChange={(e) => setForm({ ...form, business_name: e.target.value })}
              className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Endereço da Loja</label>
            <input
              type="text"
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Horário de Atendimento</label>
              <input
                type="text"
                value={form.service_hours}
                onChange={(e) => setForm({ ...form, service_hours: e.target.value })}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Telefone Exibido</label>
              <input
                type="text"
                value={form.phone_display}
                onChange={(e) => setForm({ ...form, phone_display: e.target.value })}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">E-mail de Contato</label>
            <input
              type="email"
              value={form.contact_email}
              onChange={(e) => setForm({ ...form, contact_email: e.target.value })}
              className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <input
              type="text"
              value={form.instagram_url}
              onChange={(e) => setForm({ ...form, instagram_url: e.target.value })}
              placeholder="Instagram URL"
              className="px-3 py-2 rounded-xl border border-slate-200 text-xs"
            />
            <input
              type="text"
              value={form.facebook_url}
              onChange={(e) => setForm({ ...form, facebook_url: e.target.value })}
              placeholder="Facebook URL"
              className="px-3 py-2 rounded-xl border border-slate-200 text-xs"
            />
            <input
              type="text"
              value={form.youtube_url}
              onChange={(e) => setForm({ ...form, youtube_url: e.target.value })}
              placeholder="YouTube URL"
              className="px-3 py-2 rounded-xl border border-slate-200 text-xs"
            />
            <input
              type="text"
              value={form.tiktok_url}
              onChange={(e) => setForm({ ...form, tiktok_url: e.target.value })}
              placeholder="TikTok URL"
              className="px-3 py-2 rounded-xl border border-slate-200 text-xs"
            />
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
          <h3 className="font-display font-bold text-base text-slate-900">SEO, Entregas e Políticas</h3>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Título para Google / SEO</label>
            <input
              type="text"
              value={form.seo_title}
              onChange={(e) => setForm({ ...form, seo_title: e.target.value })}
              className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Descrição para SEO</label>
            <textarea
              rows={2}
              value={form.seo_description}
              onChange={(e) => setForm({ ...form, seo_description: e.target.value })}
              className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
            />
          </div>
          <MediaUploader
            label="Imagem de Compartilhamento (OpenGraph)"
            value={form.og_image_url}
            accessToken={accessToken}
            onError={(m) => toast(m, 'error')}
            onChange={(url) => setForm({ ...form, og_image_url: url })}
          />
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Informações de Entrega</label>
            <textarea
              rows={2}
              value={form.delivery_info}
              onChange={(e) => setForm({ ...form, delivery_info: e.target.value })}
              className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Políticas da Loja</label>
            <textarea
              rows={2}
              value={form.store_policies}
              onChange={(e) => setForm({ ...form, store_policies: e.target.value })}
              className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs"
            />
          </div>
        </div>
      </div>

      {/* FAQ Editor */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-display font-bold text-base text-slate-900">Perguntas Frequentes (FAQ)</h3>
          <button
            type="button"
            onClick={() =>
              setForm({
                ...form,
                faqs: [...form.faqs, { id: `faq-${Date.now()}`, question: 'Nova pergunta', answer: '' }],
              })
            }
            className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600"
          >
            <Plus className="w-4 h-4" /> Adicionar Pergunta
          </button>
        </div>
        <div className="space-y-3">
          {form.faqs.map((faq, idx) => (
            <div key={faq.id} className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={faq.question}
                  onChange={(e) => {
                    const list = [...form.faqs];
                    list[idx] = { ...list[idx], question: e.target.value };
                    setForm({ ...form, faqs: list });
                  }}
                  className="flex-1 px-3 py-2 rounded-xl border border-slate-200 bg-white text-sm font-semibold"
                />
                <button
                  type="button"
                  onClick={() => setForm({ ...form, faqs: form.faqs.filter((_, i) => i !== idx) })}
                  className="p-2 text-red-500 hover:bg-red-50 rounded-lg"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
              <textarea
                rows={2}
                value={faq.answer}
                onChange={(e) => {
                  const list = [...form.faqs];
                  list[idx] = { ...list[idx], answer: e.target.value };
                  setForm({ ...form, faqs: list });
                }}
                placeholder="Resposta..."
                className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs"
              />
            </div>
          ))}
        </div>
      </div>
    </form>
  );
}
