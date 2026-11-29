import React from 'react';
import { MessageCircle, ShoppingCart, Star } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { calculateDiscountPercent, formatBRL, getEffectivePrice, sanitizeMediaUrl } from '../../lib/format';
import { buildSingleProductWhatsAppUrl } from '../../lib/whatsapp';
import type { Product } from '../../types/store';

export function ProductCard({ product }: { product: Product }) {
  const {
    visualSettings,
    whatsappSettings,
    reviews,
    openProduct,
    addToCart,
    trackEvent,
  } = useStore();

  const effectivePrice = getEffectivePrice(product.original_price, product.promo_price);
  const discount = calculateDiscountPercent(product.original_price, product.promo_price);
  const primaryColor = visualSettings.primary_color || '#2563EB';
  const buttonColor = visualSettings.button_color || primaryColor;

  const productReviews = reviews.filter((r) => r.product_id === product.id && r.status === 'approved');
  const avgRating =
    productReviews.length > 0
      ? productReviews.reduce((acc, r) => acc + r.rating, 0) / productReviews.length
      : 4.9;

  const imgSrc = sanitizeMediaUrl(product.images?.[0]);
  const isAvailable = product.in_stock && product.stock_quantity > 0;

  return (
    <article
      className="group bg-white border border-slate-200/85 hover:border-blue-200 hover:shadow-lg transition-all duration-200 flex flex-col overflow-hidden"
      style={{ borderRadius: 'var(--store-radius, 14px)' }}
    >
      {/* Studio Image Container */}
      <div
        onClick={() => openProduct(product.slug)}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => e.key === 'Enter' && openProduct(product.slug)}
        className="relative aspect-4/3 overflow-hidden cursor-pointer flex items-center justify-center p-4"
        style={{ backgroundColor: visualSettings.card_style?.image_bg || '#F8FAFC' }}
      >
        {imgSrc ? (
          <img
            src={imgSrc}
            alt={product.name}
            loading="lazy"
            referrerPolicy="no-referrer"
            className="w-full h-full object-contain group-hover:scale-105 transition-transform duration-300"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-slate-400 text-xs font-medium">
            {product.name}
          </div>
        )}

        {/* Single Clean Corner Tag */}
        {!isAvailable ? (
          <span className="absolute top-3 left-3 px-2.5 py-1 rounded-md bg-slate-900 text-white text-[10px] font-bold tracking-wider uppercase">
            Esgotado
          </span>
        ) : visualSettings.card_style?.show_discount_badge && discount > 0 ? (
          <span
            className="absolute top-3 left-3 px-2.5 py-1 rounded-md text-white text-[10px] font-bold tracking-wider uppercase shadow-xs"
            style={{ backgroundColor: primaryColor }}
          >
            -{discount}% OFF
          </span>
        ) : product.promo_badge ? (
          <span className="absolute top-3 left-3 px-2.5 py-1 rounded-md bg-slate-900 text-white text-[10px] font-bold tracking-wider uppercase">
            {product.promo_badge}
          </span>
        ) : null}
      </div>

      {/* Product Body */}
      <div className="p-4 flex flex-col flex-1 gap-2.5">
        {visualSettings.card_style?.show_brand && (
          <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            <span>{product.brand}</span>
            <span aria-hidden="true">·</span>
            <span className="truncate">{product.category_name}</span>
          </div>
        )}

        <h3
          onClick={() => openProduct(product.slug)}
          className="font-display font-semibold text-sm sm:text-base text-slate-900 leading-snug line-clamp-2 cursor-pointer group-hover:text-blue-600 transition-colors"
        >
          {product.name}
        </h3>

        {/* Color Swatches Preview */}
        {product.color_variations?.length > 0 && (
          <div className="flex items-center gap-1.5">
            {product.color_variations.slice(0, 4).map((color) => (
              <span
                key={color.name}
                title={color.name}
                className="w-3.5 h-3.5 rounded-full border border-slate-300 shrink-0"
                style={{ backgroundColor: color.hex }}
              />
            ))}
            {product.color_variations.length > 4 && (
              <span className="text-[11px] text-slate-400">+{product.color_variations.length - 4}</span>
            )}
          </div>
        )}

        {/* Rating */}
        {visualSettings.card_style?.show_rating && (
          <div className="flex items-center gap-1 text-xs text-slate-500 tabular-nums">
            <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400 shrink-0" />
            <span className="font-semibold text-slate-800">{avgRating.toFixed(1)}</span>
            <span>({productReviews.length > 0 ? productReviews.length : 12})</span>
          </div>
        )}

        {/* Price Block */}
        <div className="mt-auto pt-2">
          {discount > 0 && (
            <p className="text-xs text-slate-400 line-through tabular-nums">
              {formatBRL(product.original_price)}
            </p>
          )}
          <div className="flex items-baseline justify-between gap-2">
            <p className="font-display font-bold text-lg sm:text-xl text-slate-950 tabular-nums">
              {formatBRL(effectivePrice)}
            </p>
            <span className="text-[11px] text-slate-500 hidden sm:inline">à vista / Pix</span>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-2 pt-2">
          <button
            type="button"
            disabled={!isAvailable}
            onClick={() => addToCart(product)}
            className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl text-xs sm:text-sm font-semibold text-white transition-all active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap"
            style={{ backgroundColor: buttonColor }}
          >
            <ShoppingCart className="w-4 h-4 shrink-0" />
            <span>{isAvailable ? 'Adicionar' : 'Indisponível'}</span>
          </button>

          {visualSettings.card_style?.show_whatsapp_quick && isAvailable && (
            <a
              href={buildSingleProductWhatsAppUrl(
                product,
                whatsappSettings,
                visualSettings.store_name,
                product.color_variations?.[0]?.name || '',
                product.model_variations?.[0] || '',
                1
              )}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => trackEvent('whatsapp_click', product.id, 'product_card')}
              aria-label={`Comprar ${product.name} pelo WhatsApp`}
              title="Comprar pelo WhatsApp"
              className="w-10 h-10 rounded-xl border border-emerald-200 bg-emerald-50 text-emerald-600 hover:bg-emerald-600 hover:text-white flex items-center justify-center transition-colors shrink-0"
            >
              <MessageCircle className="w-4 h-4" />
            </a>
          )}
        </div>
      </div>
    </article>
  );
}
