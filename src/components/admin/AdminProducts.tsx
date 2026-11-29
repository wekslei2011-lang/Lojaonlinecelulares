import React, { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Copy,
  Edit3,
  Eye,
  EyeOff,
  Loader2,
  Plus,
  Search,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import { calculateDiscountPercent, formatBRL, getEffectivePrice, sanitizeMediaUrl, slugify } from '../../lib/format';
import type { Category, Product } from '../../types/store';
import { MediaUploader } from './MediaUploader';

interface AdminProductsProps {
  accessToken: string;
  products: Product[];
  categories: Category[];
  onRefresh: () => Promise<void>;
  toast: (msg: string, type?: 'success' | 'error' | 'info') => void;
}

const EMPTY_PRODUCT: Omit<Product, 'id' | 'views_count' | 'whatsapp_clicks_count'> = {
  name: '',
  slug: '',
  brand: '',
  category_id: null,
  category_name: 'Smartphones',
  short_description: '',
  description: '',
  specs: [{ label: 'Garantia', value: '12 meses oficial' }],
  images: [],
  original_price: 0,
  promo_price: null,
  stock_quantity: 10,
  in_stock: true,
  color_variations: [{ name: 'Preto', hex: '#18181B' }],
  model_variations: ['Padrão'],
  is_featured: true,
  is_published: true,
  promo_badge: '',
  whatsapp_custom_number: '',
  whatsapp_custom_message: '',
  display_order: 1,
};

export function AdminProducts({
  accessToken,
  products,
  categories,
  onRefresh,
  toast,
}: AdminProductsProps) {
  const [search, setSearch] = useState('');
  const [editing, setEditing] = useState<Partial<Product> | null>(null);
  const [saving, setSaving] = useState(false);
  const [newModelText, setNewModelText] = useState('');

  const filtered = products.filter((p) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return `${p.name} ${p.brand} ${p.category_name}`.toLowerCase().includes(q);
  });

  const handleOpenNew = () => {
    const firstCat = categories[0];
    setEditing({
      ...EMPTY_PRODUCT,
      category_id: firstCat?.id || null,
      category_name: firstCat?.name || 'Smartphones',
      display_order: products.length + 1,
    });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing?.name?.trim()) {
      toast('Informe o nome do produto.', 'error');
      return;
    }
    setSaving(true);
    try {
      const isUpdate = Boolean(editing.id);
      const url = isUpdate ? `/api/admin/products/${editing.id}` : '/api/admin/products';
      const method = isUpdate ? 'PUT' : 'POST';

      const selectedCat = categories.find((c) => c.id === editing.category_id);
      const payload = {
        ...editing,
        slug: editing.slug?.trim() || slugify(editing.name),
        category_name: selectedCat?.name || editing.category_name || 'Eletrônicos',
      };

      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Erro ao salvar produto.');

      toast(isUpdate ? 'Produto atualizado no Supabase!' : 'Produto cadastrado no Supabase!', 'success');
      setEditing(null);
      await onRefresh();
    } catch (err: any) {
      toast(err.message || 'Falha ao salvar produto.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleQuickPatch = async (prod: Product, patch: Partial<Product>) => {
    try {
      const res = await fetch(`/api/admin/products/${prod.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({ ...prod, ...patch }),
      });
      if (!res.ok) {
        const j = await res.json().catch(() => ({}));
        throw new Error(j.error || 'Erro ao atualizar');
      }
      toast('Alteração salva!', 'success');
      await onRefresh();
    } catch (err: any) {
      toast(err.message, 'error');
    }
  };

  const handleDuplicate = async (id: string) => {
    try {
      const res = await fetch(`/api/admin/products/${id}/duplicate`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      if (!res.ok) throw new Error('Falha ao duplicar produto');
      toast('Produto duplicado como rascunho oculto!', 'success');
      await onRefresh();
    } catch (err: any) {
      toast(err.message, 'error');
    }
  };

  const handleDelete = async (prod: Product) => {
    try {
      const res = await fetch(`/api/admin/products/${prod.id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      if (!res.ok) throw new Error('Falha ao excluir');
      toast(`Produto "${prod.name}" excluído.`, 'success');
      await onRefresh();
    } catch (err: any) {
      toast(err.message, 'error');
    }
  };

  const handleMoveOrder = async (index: number, dir: -1 | 1) => {
    const targetIdx = index + dir;
    if (targetIdx < 0 || targetIdx >= products.length) return;
    const copy = [...products];
    const [moved] = copy.splice(index, 1);
    copy.splice(targetIdx, 0, moved);
    const items = copy.map((p, idx) => ({ id: p.id, display_order: idx + 1 }));
    try {
      const res = await fetch('/api/admin/products/reorder', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({ items }),
      });
      if (!res.ok) throw new Error('Erro ao reordenar');
      await onRefresh();
    } catch (err: any) {
      toast(err.message, 'error');
    }
  };

  const liveDiscount = editing
    ? calculateDiscountPercent(Number(editing.original_price) || 0, editing.promo_price ? Number(editing.promo_price) : null)
    : 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display font-bold text-2xl text-slate-950">Gerenciamento de Produtos</h2>
          <p className="text-sm text-slate-500">Cadastre, edite, duplique, organize e controle o estoque em tempo real.</p>
        </div>

        <button
          type="button"
          onClick={handleOpenNew}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold shadow-sm shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Adicionar Produto</span>
        </button>
      </div>

      {/* Search */}
      <div className="relative max-w-md">
        <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Buscar produto por nome, marca ou categoria..."
          className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 bg-white text-sm outline-none focus:border-blue-500"
        />
      </div>

      {/* Products Table */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-500 uppercase">
              <tr>
                <th className="py-3 px-4">Ordem</th>
                <th className="py-3 px-4">Produto</th>
                <th className="py-3 px-4">Preço</th>
                <th className="py-3 px-4">Estoque</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((prod, idx) => {
                const eff = getEffectivePrice(prod.original_price, prod.promo_price);
                const disc = calculateDiscountPercent(prod.original_price, prod.promo_price);
                const thumb = sanitizeMediaUrl(prod.images?.[0]);
                return (
                  <tr key={prod.id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-4 whitespace-nowrap">
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => handleMoveOrder(idx, -1)}
                          className="p-1 rounded hover:bg-slate-200 text-slate-500"
                          title="Subir"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleMoveOrder(idx, 1)}
                          className="p-1 rounded hover:bg-slate-200 text-slate-500"
                          title="Descer"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-3">
                        <div className="w-12 h-12 rounded-xl border border-slate-200 bg-slate-50 p-1 shrink-0 flex items-center justify-center">
                          {thumb && <img src={thumb} alt="" className="w-full h-full object-contain" />}
                        </div>
                        <div className="min-w-0">
                          <p className="font-semibold text-slate-900 truncate max-w-[240px]">{prod.name}</p>
                          <p className="text-xs text-slate-500">
                            {prod.brand} · {prod.category_name}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-4 tabular-nums whitespace-nowrap">
                      <p className="font-bold text-slate-900">{formatBRL(eff)}</p>
                      {disc > 0 && (
                        <p className="text-xs text-emerald-600 font-semibold">
                          -{disc}% (de {formatBRL(prod.original_price)})
                        </p>
                      )}
                    </td>
                    <td className="py-3 px-4 tabular-nums whitespace-nowrap">
                      <span
                        className={`text-xs font-semibold ${
                          prod.in_stock && prod.stock_quantity > 0 ? 'text-emerald-600' : 'text-red-600'
                        }`}
                      >
                        {prod.in_stock && prod.stock_quantity > 0 ? `${prod.stock_quantity} un.` : 'Esgotado'}
                      </span>
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleQuickPatch(prod, { is_published: !prod.is_published })}
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold ${
                            prod.is_published
                              ? 'bg-emerald-50 text-emerald-700'
                              : 'bg-slate-100 text-slate-600'
                          }`}
                        >
                          {prod.is_published ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                          <span>{prod.is_published ? 'Publicado' : 'Oculto'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleQuickPatch(prod, { is_featured: !prod.is_featured })}
                          title="Destacar na página inicial"
                          className={`p-1.5 rounded-lg border ${
                            prod.is_featured
                              ? 'border-amber-200 bg-amber-50 text-amber-600'
                              : 'border-slate-200 text-slate-400'
                          }`}
                        >
                          <Star className={`w-3.5 h-3.5 ${prod.is_featured ? 'fill-current' : ''}`} />
                        </button>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => setEditing(prod)}
                          className="p-2 rounded-lg text-slate-600 hover:bg-blue-50 hover:text-blue-600"
                          title="Editar"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDuplicate(prod.id)}
                          className="p-2 rounded-lg text-slate-600 hover:bg-slate-100"
                          title="Duplicar"
                        >
                          <Copy className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(prod)}
                          className="p-2 rounded-lg text-slate-600 hover:bg-red-50 hover:text-red-600"
                          title="Excluir"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Product Form Modal */}
      {editing && (
        <div className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl max-h-[92vh] flex flex-col overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <h3 className="font-display font-bold text-lg text-slate-950">
                {editing.id ? 'Editar Produto' : 'Novo Produto'}
              </h3>
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="p-2 rounded-lg text-slate-500 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="flex-1 overflow-y-auto p-6 space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Nome do Produto *</label>
                  <input
                    type="text"
                    required
                    value={editing.name || ''}
                    onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Slug URL amigável</label>
                  <input
                    type="text"
                    value={editing.slug || ''}
                    onChange={(e) => setEditing({ ...editing, slug: e.target.value })}
                    placeholder="gerado automaticamente"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Marca</label>
                  <input
                    type="text"
                    value={editing.brand || ''}
                    onChange={(e) => setEditing({ ...editing, brand: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Categoria</label>
                  <select
                    value={editing.category_id || ''}
                    onChange={(e) => {
                      const cat = categories.find((c) => c.id === e.target.value);
                      setEditing({
                        ...editing,
                        category_id: e.target.value || null,
                        category_name: cat?.name || editing.category_name,
                      });
                    }}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm outline-none focus:border-blue-500 bg-white"
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Pricing & Stock */}
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 grid grid-cols-1 sm:grid-cols-4 gap-4 items-end">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Preço Original (R$)</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    required
                    value={editing.original_price ?? 0}
                    onChange={(e) => setEditing({ ...editing, original_price: Number(e.target.value) })}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Preço Promocional (R$) {liveDiscount > 0 && <span className="text-emerald-600">(-{liveDiscount}%)</span>}
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={editing.promo_price ?? ''}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        promo_price: e.target.value === '' ? null : Number(e.target.value),
                      })
                    }
                    placeholder="Opcional"
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Estoque (Qtd)</label>
                  <input
                    type="number"
                    min="0"
                    value={editing.stock_quantity ?? 0}
                    onChange={(e) => {
                      const qty = Number(e.target.value);
                      setEditing({ ...editing, stock_quantity: qty, in_stock: qty > 0 });
                    }}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Selo Promocional</label>
                  <input
                    type="text"
                    value={editing.promo_badge || ''}
                    onChange={(e) => setEditing({ ...editing, promo_badge: e.target.value })}
                    placeholder="Ex: NOVO, MAIS VENDIDO"
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-sm"
                  />
                </div>
              </div>

              {/* Descriptions */}
              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Resumo curto</label>
                  <input
                    type="text"
                    value={editing.short_description || ''}
                    onChange={(e) => setEditing({ ...editing, short_description: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Descrição completa</label>
                  <textarea
                    rows={4}
                    value={editing.description || ''}
                    onChange={(e) => setEditing({ ...editing, description: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                  />
                </div>
              </div>

              {/* Multiple Images */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-slate-700">Múltiplas Imagens do Produto</label>
                  <button
                    type="button"
                    onClick={() => setEditing({ ...editing, images: [...(editing.images || []), ''] })}
                    className="text-xs font-semibold text-blue-600 hover:underline"
                  >
                    + Adicionar Imagem
                  </button>
                </div>
                {(editing.images || []).map((imgUrl, idx) => (
                  <div key={idx} className="p-3 rounded-xl border border-slate-200 bg-slate-50/50 space-y-2">
                    <MediaUploader
                      label={`Imagem ${idx + 1}`}
                      value={imgUrl}
                      accessToken={accessToken}
                      onError={(m) => toast(m, 'error')}
                      onSuccess={(m) => toast(m, 'success')}
                      onChange={(newUrl) => {
                        const imgs = [...(editing.images || [])];
                        imgs[idx] = newUrl;
                        setEditing({ ...editing, images: imgs });
                      }}
                    />
                  </div>
                ))}
                {(editing.images || []).length === 0 && (
                  <button
                    type="button"
                    onClick={() => setEditing({ ...editing, images: [''] })}
                    className="w-full py-3 rounded-xl border border-dashed border-slate-300 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                  >
                    + Adicionar primeira imagem do produto
                  </button>
                )}
              </div>

              {/* Color & Model Variations */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-semibold text-slate-700">Variações de Cores</label>
                    <button
                      type="button"
                      onClick={() =>
                        setEditing({
                          ...editing,
                          color_variations: [...(editing.color_variations || []), { name: 'Nova Cor', hex: '#2563EB' }],
                        })
                      }
                      className="text-xs font-semibold text-blue-600 hover:underline"
                    >
                      + Cor
                    </button>
                  </div>
                  {(editing.color_variations || []).map((c, idx) => (
                    <div key={idx} className="flex items-center gap-2">
                      <input
                        type="color"
                        value={c.hex}
                        onChange={(e) => {
                          const list = [...(editing.color_variations || [])];
                          list[idx] = { ...list[idx], hex: e.target.value };
                          setEditing({ ...editing, color_variations: list });
                        }}
                        className="w-9 h-9 rounded-lg border border-slate-200 p-0.5 cursor-pointer"
                      />
                      <input
                        type="text"
                        value={c.name}
                        onChange={(e) => {
                          const list = [...(editing.color_variations || [])];
                          list[idx] = { ...list[idx], name: e.target.value };
                          setEditing({ ...editing, color_variations: list });
                        }}
                        className="flex-1 px-3 py-2 rounded-xl border border-slate-200 text-xs"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setEditing({
                            ...editing,
                            color_variations: (editing.color_variations || []).filter((_, i) => i !== idx),
                          })
                        }
                        className="p-2 text-red-500 hover:bg-red-50 rounded-lg"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>

                <div className="space-y-2.5">
                  <label className="block text-xs font-semibold text-slate-700">Variações de Modelos / Capacidade</label>
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={newModelText}
                      onChange={(e) => setNewModelText(e.target.value)}
                      placeholder="Ex: 256GB ou 45mm"
                      className="flex-1 px-3 py-2 rounded-xl border border-slate-200 text-xs"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        if (!newModelText.trim()) return;
                        setEditing({
                          ...editing,
                          model_variations: [...(editing.model_variations || []), newModelText.trim()],
                        });
                        setNewModelText('');
                      }}
                      className="px-3 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold"
                    >
                      Adicionar
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {(editing.model_variations || []).map((m, idx) => (
                      <span
                        key={idx}
                        className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-slate-100 text-xs font-medium text-slate-800"
                      >
                        {m}
                        <button
                          type="button"
                          onClick={() =>
                            setEditing({
                              ...editing,
                              model_variations: (editing.model_variations || []).filter((_, i) => i !== idx),
                            })
                          }
                          className="text-slate-400 hover:text-red-600"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              {/* Technical Specs */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-slate-700">Especificações Técnicas</label>
                  <button
                    type="button"
                    onClick={() =>
                      setEditing({
                        ...editing,
                        specs: [...(editing.specs || []), { label: '', value: '' }],
                      })
                    }
                    className="text-xs font-semibold text-blue-600 hover:underline"
                  >
                    + Especificação
                  </button>
                </div>
                {(editing.specs || []).map((sp, idx) => (
                  <div key={idx} className="grid grid-cols-12 gap-2 items-center">
                    <input
                      type="text"
                      value={sp.label}
                      placeholder="Ex: Tela"
                      onChange={(e) => {
                        const list = [...(editing.specs || [])];
                        list[idx] = { ...list[idx], label: e.target.value };
                        setEditing({ ...editing, specs: list });
                      }}
                      className="col-span-4 px-3 py-2 rounded-xl border border-slate-200 text-xs"
                    />
                    <input
                      type="text"
                      value={sp.value}
                      placeholder="Ex: 6,3 OLED 120Hz"
                      onChange={(e) => {
                        const list = [...(editing.specs || [])];
                        list[idx] = { ...list[idx], value: e.target.value };
                        setEditing({ ...editing, specs: list });
                      }}
                      className="col-span-7 px-3 py-2 rounded-xl border border-slate-200 text-xs"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setEditing({
                          ...editing,
                          specs: (editing.specs || []).filter((_, i) => i !== idx),
                        })
                      }
                      className="col-span-1 p-2 text-red-500 hover:bg-red-50 rounded-lg justify-self-center"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>

              {/* Custom Product WhatsApp + Visibility */}
              <div className="p-4 rounded-2xl bg-emerald-50/50 border border-emerald-200/80 space-y-3">
                <p className="text-xs font-bold text-emerald-900">Configuração WhatsApp Específica deste Produto</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="text"
                    value={editing.whatsapp_custom_number || ''}
                    onChange={(e) => setEditing({ ...editing, whatsapp_custom_number: e.target.value })}
                    placeholder="Número específico (opcional, ex: 5511988887777)"
                    className="px-3 py-2 rounded-xl border border-emerald-200 bg-white text-xs"
                  />
                  <input
                    type="text"
                    value={editing.whatsapp_custom_message || ''}
                    onChange={(e) => setEditing({ ...editing, whatsapp_custom_message: e.target.value })}
                    placeholder="Mensagem específica (use {produto}, {preco}, {link})"
                    className="px-3 py-2 rounded-xl border border-emerald-200 bg-white text-xs"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-6">
                <label className="inline-flex items-center gap-2 text-sm font-medium text-slate-800 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editing.is_published !== false}
                    onChange={(e) => setEditing({ ...editing, is_published: e.target.checked })}
                    className="rounded border-slate-300 text-blue-600"
                  />
                  <span>Publicar na loja</span>
                </label>

                <label className="inline-flex items-center gap-2 text-sm font-medium text-slate-800 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(editing.is_featured)}
                    onChange={(e) => setEditing({ ...editing, is_featured: e.target.checked })}
                    className="rounded border-slate-300 text-blue-600"
                  />
                  <span>Destacar na página inicial</span>
                </label>
              </div>

              <div className="pt-4 border-t border-slate-200 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setEditing(null)}
                  className="px-4 py-2.5 rounded-xl border border-slate-200 text-sm font-semibold text-slate-700"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold disabled:opacity-50"
                >
                  {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>{saving ? 'Salvando...' : 'Salvar Produto'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
