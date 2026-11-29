import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Check,
  MessageCircle,
  Minus,
  Plus,
  Share2,
  ShieldCheck,
  ShoppingCart,
  Star,
  Truck,
} from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { calculateDiscountPercent, formatBRL, getEffectivePrice, sanitizeMediaUrl } from '../../lib/format';
import { buildSingleProductWhatsAppUrl } from '../../lib/whatsapp';
import { ProductCard } from './ProductCard';

export function ProductDetailModal() {
  const {
    products,
    reviews,
    activeProductSlug,
    closeProduct,
    openProduct,
    addToCart,
    whatsappSettings,
    visualSettings,
    generalSettings,
    trackEvent,
    toast,
    reloadStore,
  } = useStore();

  const product = useMemo(
    () => products.find((p) => p.slug === activeProductSlug),
    [products, activeProductSlug]
  );

  const [selectedImageIdx, setSelectedImageIdx] = useState(0);
  const [selectedColor, setSelectedColor] = useState('');
  const [selectedModel, setSelectedModel] = useState('');
  const [quantity, setQuantity] = useState(1);

  const [reviewName, setReviewName] = useState('');
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  useEffect(() => {
    if (product) {
      setSelectedImageIdx(0);
      setSelectedColor(product.color_variations?.[0]?.name || '');
      setSelectedModel(product.model_variations?.[0] || '');
      setQuantity(1);
    }
  }, [product?.id]);

  if (!activeProductSlug || !product) return null;

  const effectivePrice = getEffectivePrice(product.original_price, product.promo_price);
  const discount = calculateDiscountPercent(product.original_price, product.promo_price);
  const isAvailable = product.in_stock && product.stock_quantity > 0;
  const primaryColor = visualSettings.primary_color || '#2563EB';
  const productImages = (product.images || []).map((u) => sanitizeMediaUrl(u)).filter(Boolean);

  const productReviews = reviews.filter((r) => r.product_id === product.id && r.status === 'approved');
  const avgRating =
    productReviews.length > 0
      ? productReviews.reduce((s, r) => s + r.rating, 0) / productReviews.length
      : 4.9;

  const relatedProducts = products
    .filter((p) => p.id !== product.id && p.is_published && (p.category_id === product.category_id || p.brand === product.brand))
    .slice(0, 4);

  const handleShare = async () => {
    const shareUrl = `${window.location.origin}/produto/${product.slug}`;
    try {
      if (navigator.share) {
        await navigator.share({
          title: product.name,
          text: `${product.name} por ${formatBRL(effectivePrice)} na ${visualSettings.store_name}`,
          url: shareUrl,
        });
      } else {
        await navigator.clipboard.writeText(shareUrl);
        toast('Link do produto copiado!', 'success');
      }
    } catch {
      try {
        await navigator.clipboard.writeText(shareUrl);
        toast('Link do produto copiado!', 'success');
      } catch {
        toast('Compartilhe a URL da página.', 'info');
      }
    }
  };

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewName.trim() || !reviewComment.trim()) {
      toast('Preencha seu nome e comentário.', 'error');
      return;
    }
    setSubmittingReview(true);
    try {
      const res = await fetch('/api/reviews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          product_id: product.id,
          customer_name: reviewName.trim(),
          rating: reviewRating,
          comment: reviewComment.trim(),
        }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        toast(err.error || 'Erro ao enviar avaliação.', 'error');
      } else {
        toast('Avaliação enviada! Ela será exibida após aprovação da loja.', 'success');
        setReviewName('');
        setReviewComment('');
        setReviewRating(5);
        await reloadStore();
      }
    } catch {
      toast('Erro de conexão ao enviar avaliação.', 'error');
    } finally {
      setSubmittingReview(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-white overflow-y-auto">
      {/* Top Sticky Bar */}
      <div className="sticky top-0 z-20 bg-white/95 backdrop-blur-md border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-14 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={closeProduct}
            className="inline-flex items-center gap-2 text-sm font-semibold text-slate-700 hover:text-slate-950"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Voltar para a Loja</span>
          </button>

          <button
            type="button"
            onClick={handleShare}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <Share2 className="w-4 h-4" />
            <span>Compartilhar</span>
          </button>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10 space-y-12 pb-28 sm:pb-16">
        {/* Main Contiguous Purchase Module */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
          {/* Left Gallery */}
          <div className="lg:col-span-6 space-y-3 lg:sticky lg:top-20">
            <div className="aspect-4/3 bg-slate-50 border border-slate-200/80 rounded-2xl overflow-hidden flex items-center justify-center p-6">
              {productImages[selectedImageIdx] ? (
                <img
                  src={productImages[selectedImageIdx]}
                  alt={product.name}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-contain"
                />
              ) : (
                <span className="text-slate-400 text-sm">{product.name}</span>
              )}
            </div>

            {productImages.length > 1 && (
              <div className="flex items-center gap-3 overflow-x-auto pb-1">
                {productImages.map((img, idx) => (
                  <button
                    key={`${img}-${idx}`}
                    type="button"
                    onClick={() => setSelectedImageIdx(idx)}
                    className={`w-20 h-20 rounded-xl border p-1.5 bg-slate-50 shrink-0 transition-all ${
                      idx === selectedImageIdx ? 'border-blue-600 ring-2 ring-blue-600/20' : 'border-slate-200 opacity-75 hover:opacity-100'
                    }`}
                  >
                    <img src={img} alt="" referrerPolicy="no-referrer" className="w-full h-full object-contain" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Right Purchase Details */}
          <div className="lg:col-span-6 space-y-5">
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <span>{product.brand}</span>
                <span>·</span>
                <span>{product.category_name}</span>
                <span>·</span>
                <span className={isAvailable ? 'text-emerald-600' : 'text-red-600'}>
                  {isAvailable ? `Em estoque (${product.stock_quantity} un.)` : 'Esgotado'}
                </span>
              </div>

              <h1 className="font-display font-bold text-2xl sm:text-3xl lg:text-4xl text-slate-950 leading-tight">
                {product.name}
              </h1>

              <div className="flex items-center gap-2 pt-1">
                <div className="flex items-center gap-0.5">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <Star
                      key={star}
                      className={`w-4 h-4 ${
                        star <= Math.round(avgRating) ? 'fill-amber-400 text-amber-400' : 'text-slate-200'
                      }`}
                    />
                  ))}
                </div>
                <span className="text-sm font-semibold text-slate-800 tabular-nums">{avgRating.toFixed(1)}</span>
                <span className="text-xs text-slate-500">
                  ({productReviews.length} {productReviews.length === 1 ? 'avaliação' : 'avaliações'})
                </span>
              </div>
            </div>

            {/* Pricing */}
            <div className="p-4 sm:p-5 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-1">
              {discount > 0 && (
                <div className="flex items-center gap-2">
                  <span className="text-sm text-slate-400 line-through tabular-nums">
                    {formatBRL(product.original_price)}
                  </span>
                  <span
                    className="px-2 py-0.5 rounded-md text-xs font-bold text-white"
                    style={{ backgroundColor: primaryColor }}
                  >
                    -{discount}% OFF
                  </span>
                </div>
              )}
              <p className="font-display font-extrabold text-3xl sm:text-4xl text-slate-950 tabular-nums">
                {formatBRL(effectivePrice)}
              </p>
              <p className="text-xs text-slate-500">
                Consulte condições de parcelamento e frete diretamente ao finalizar no WhatsApp.
              </p>
            </div>

            {/* Color Variations */}
            {product.color_variations?.length > 0 && (
              <div className="space-y-2">
                <p className="text-sm font-semibold text-slate-800">
                  Cor: <span className="font-normal text-slate-600">{selectedColor}</span>
                </p>
                <div className="flex flex-wrap gap-2">
                  {product.color_variations.map((c) => {
                    const active = selectedColor === c.name;
                    return (
                      <button
                        key={c.name}
                        type="button"
                        onClick={() => setSelectedColor(c.name)}
                        className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border text-xs font-semibold transition-all ${
                          active
                            ? 'border-blue-600 bg-blue-50/70 text-blue-900 ring-1 ring-blue-600'
                            : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        <span className="w-4 h-4 rounded-full border border-slate-300" style={{ backgroundColor: c.hex }} />
                        <span>{c.name}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Model Variations */}
            {product.model_variations?.length > 0 && (
              <div className="space-y-2">
                <p className="text-sm font-semibold text-slate-800">Modelo / Capacidade:</p>
                <div className="flex flex-wrap gap-2">
                  {product.model_variations.map((model) => {
                    const active = selectedModel === model;
                    return (
                      <button
                        key={model}
                        type="button"
                        onClick={() => setSelectedModel(model)}
                        className={`px-4 py-2 rounded-xl border text-xs sm:text-sm font-semibold transition-all ${
                          active
                            ? 'border-blue-600 bg-blue-600 text-white'
                            : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        {model}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Quantity & Main CTAs */}
            <div className="space-y-3 pt-2">
              <div className="flex items-center gap-3">
                <div className="inline-flex items-center border border-slate-200 rounded-xl bg-white">
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    className="p-3 text-slate-600 hover:text-slate-950"
                    aria-label="Diminuir quantidade"
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <span className="w-10 text-center font-semibold text-sm tabular-nums">{quantity}</span>
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.min(product.stock_quantity || 99, q + 1))}
                    className="p-3 text-slate-600 hover:text-slate-950"
                    aria-label="Aumentar quantidade"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>

                <button
                  type="button"
                  disabled={!isAvailable}
                  onClick={() => addToCart(product, selectedColor, selectedModel, quantity)}
                  className="flex-1 inline-flex items-center justify-center gap-2 py-3.5 px-6 rounded-xl text-sm font-bold text-white shadow-md active:scale-95 transition-all disabled:opacity-50"
                  style={{ backgroundColor: visualSettings.button_color || primaryColor }}
                >
                  <ShoppingCart className="w-4 h-4" />
                  <span>{isAvailable ? 'Adicionar ao Carrinho' : 'Produto Esgotado'}</span>
                </button>
              </div>

              {isAvailable && (
                <a
                  href={buildSingleProductWhatsAppUrl(
                    product,
                    whatsappSettings,
                    visualSettings.store_name,
                    selectedColor,
                    selectedModel,
                    quantity
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => trackEvent('whatsapp_click', product.id, 'product_detail')}
                  className="w-full inline-flex items-center justify-center gap-2.5 py-3.5 px-6 rounded-xl text-sm font-bold text-white shadow-md hover:brightness-110 transition-all"
                  style={{ backgroundColor: whatsappSettings.product_button_color || '#16A34A' }}
                >
                  <MessageCircle className="w-5 h-5" />
                  <span>{whatsappSettings.product_button_text || 'Comprar pelo WhatsApp'}</span>
                </a>
              )}
            </div>

            {/* Trust Guarantees */}
            <div className="grid grid-cols-2 gap-3 pt-2 text-xs text-slate-600">
              <div className="flex items-center gap-2 p-3 rounded-xl border border-slate-100 bg-slate-50/60">
                <ShieldCheck className="w-4 h-4 text-blue-600 shrink-0" />
                <span>Produto Original c/ Nota Fiscal</span>
              </div>
              <div className="flex items-center gap-2 p-3 rounded-xl border border-slate-100 bg-slate-50/60">
                <Truck className="w-4 h-4 text-blue-600 shrink-0" />
                <span>Envio Rápido com Rastreio</span>
              </div>
            </div>

            {/* Description & Technical Specs */}
            <div className="pt-4 border-t border-slate-200 space-y-5">
              <div>
                <h2 className="font-display font-bold text-lg text-slate-900 mb-2">Descrição Completa</h2>
                <p className="text-sm text-slate-600 leading-relaxed whitespace-pre-line">{product.description}</p>
              </div>

              {product.specs?.length > 0 && (
                <div>
                  <h2 className="font-display font-bold text-lg text-slate-900 mb-3">Especificações Técnicas</h2>
                  <div className="border border-slate-200 rounded-xl overflow-hidden divide-y divide-slate-200">
                    {product.specs.map((spec, idx) => (
                      <div key={idx} className="grid grid-cols-3 text-xs sm:text-sm">
                        <div className="bg-slate-50 px-4 py-2.5 font-semibold text-slate-700">{spec.label}</div>
                        <div className="col-span-2 px-4 py-2.5 text-slate-600 bg-white">{spec.value}</div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Customer Reviews Section */}
        {generalSettings.reviews_enabled && (
          <section className="pt-8 border-t border-slate-200 grid grid-cols-1 lg:grid-cols-12 gap-8">
            <div className="lg:col-span-5 space-y-4">
              <h2 className="font-display font-bold text-xl sm:text-2xl text-slate-950">Avaliações de Clientes</h2>
              <form
                onSubmit={handleSubmitReview}
                className="p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-3"
              >
                <p className="font-display font-semibold text-sm text-slate-900">Deixe sua avaliação</p>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Sua nota</label>
                  <div className="flex items-center gap-1.5">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setReviewRating(star)}
                        className="p-1"
                        aria-label={`Nota ${star} estrelas`}
                      >
                        <Star
                          className={`w-5 h-5 ${
                            star <= reviewRating ? 'fill-amber-400 text-amber-400' : 'text-slate-300'
                          }`}
                        />
                      </button>
                    ))}
                  </div>
                </div>
                <input
                  type="text"
                  value={reviewName}
                  onChange={(e) => setReviewName(e.target.value)}
                  placeholder="Seu nome completo"
                  required
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm outline-none focus:border-blue-500"
                />
                <textarea
                  value={reviewComment}
                  onChange={(e) => setReviewComment(e.target.value)}
                  placeholder="Conte como foi sua experiência com o produto..."
                  rows={3}
                  required
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm outline-none focus:border-blue-500"
                />
                <button
                  type="submit"
                  disabled={submittingReview}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold text-white disabled:opacity-50"
                  style={{ backgroundColor: primaryColor }}
                >
                  <Check className="w-4 h-4" />
                  <span>{submittingReview ? 'Enviando...' : 'Enviar Avaliação'}</span>
                </button>
              </form>
            </div>

            <div className="lg:col-span-7 space-y-3">
              {productReviews.length === 0 ? (
                <div className="p-6 rounded-2xl border border-slate-200 text-sm text-slate-500">
                  Seja o primeiro a avaliar este produto!
                </div>
              ) : (
                productReviews.map((rev) => (
                  <div key={rev.id} className="p-5 rounded-2xl border border-slate-200 bg-white space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-display font-semibold text-sm text-slate-900">{rev.customer_name}</span>
                      <div className="flex items-center gap-0.5">
                        {[1, 2, 3, 4, 5].map((s) => (
                          <Star
                            key={s}
                            className={`w-3.5 h-3.5 ${
                              s <= rev.rating ? 'fill-amber-400 text-amber-400' : 'text-slate-200'
                            }`}
                          />
                        ))}
                      </div>
                    </div>
                    <p className="text-sm text-slate-600 leading-relaxed">{rev.comment}</p>
                    {rev.admin_reply && (
                      <div className="mt-2 p-3 rounded-xl bg-blue-50/70 text-xs text-slate-700">
                        <span className="font-bold text-blue-700">Resposta da loja: </span>
                        {rev.admin_reply}
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          </section>
        )}

        {/* Related Products */}
        {relatedProducts.length > 0 && (
          <section className="pt-8 border-t border-slate-200">
            <h2 className="font-display font-bold text-xl sm:text-2xl text-slate-950 mb-6">Produtos Relacionados</h2>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 sm:gap-6">
              {relatedProducts.map((rel) => (
                <div key={rel.id} onClick={() => openProduct(rel.slug)}>
                  <ProductCard product={rel} />
                </div>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
