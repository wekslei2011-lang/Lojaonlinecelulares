import React, { useState } from 'react';
import { MessageCircle, Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { formatBRL, sanitizeMediaUrl } from '../../lib/format';
import { buildCartCheckoutWhatsAppUrl } from '../../lib/whatsapp';

export function CartDrawer() {
  const {
    cart,
    cartTotal,
    isCartOpen,
    setIsCartOpen,
    updateCartQuantity,
    removeFromCart,
    clearCart,
    whatsappSettings,
    visualSettings,
    trackEvent,
  } = useStore();

  const [customerName, setCustomerName] = useState('');
  const [customerNote, setCustomerNote] = useState('');

  if (!isCartOpen) return null;

  const checkoutUrl = buildCartCheckoutWhatsAppUrl(
    cart,
    whatsappSettings,
    visualSettings.store_name,
    customerName,
    customerNote
  );

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        className="fixed inset-0 bg-slate-950/50 backdrop-blur-xs"
        onClick={() => setIsCartOpen(false)}
      />

      <aside className="relative w-full max-w-md bg-white h-full shadow-2xl flex flex-col z-10">
        {/* Drawer Header */}
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="w-5 h-5 text-blue-600" />
            <h2 className="font-display font-bold text-lg text-slate-900">Seu Carrinho</h2>
          </div>
          <button
            type="button"
            onClick={() => setIsCartOpen(false)}
            className="p-2 rounded-lg text-slate-500 hover:bg-slate-100"
            aria-label="Fechar carrinho"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Cart Items */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {cart.length === 0 ? (
            <div className="text-center py-16 space-y-3">
              <ShoppingBag className="w-12 h-12 text-slate-300 mx-auto" />
              <p className="font-display font-semibold text-slate-800">Seu carrinho está vazio</p>
              <p className="text-sm text-slate-500">
                Adicione celulares, fones ou acessórios e finalize seu pedido diretamente pelo WhatsApp.
              </p>
            </div>
          ) : (
            <>
              {cart.map((item) => {
                const imgSrc = sanitizeMediaUrl(item.image);
                return (
                  <div
                    key={item.key}
                    className="flex gap-3.5 p-3.5 rounded-2xl border border-slate-200/90 bg-slate-50/50"
                  >
                    <div className="w-20 h-20 rounded-xl bg-white border border-slate-200/70 p-1.5 shrink-0 flex items-center justify-center">
                      {imgSrc ? (
                        <img
                          src={imgSrc}
                          alt={item.name}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-contain"
                        />
                      ) : null}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="font-display font-semibold text-sm text-slate-900 leading-snug line-clamp-2">
                          {item.name}
                        </h3>
                        <button
                          type="button"
                          onClick={() => removeFromCart(item.key)}
                          className="text-slate-400 hover:text-red-600 p-1 shrink-0"
                          aria-label="Remover produto"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>

                      <p className="text-xs text-slate-500 mt-0.5">
                        {item.selected_model} · {item.selected_color}
                      </p>

                      <div className="flex items-center justify-between gap-2 mt-3">
                        <div className="inline-flex items-center border border-slate-200 rounded-lg bg-white">
                          <button
                            type="button"
                            onClick={() => updateCartQuantity(item.key, item.quantity - 1)}
                            className="p-1.5 text-slate-600 hover:text-slate-950"
                            aria-label="Diminuir"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="w-7 text-center text-xs font-bold tabular-nums">{item.quantity}</span>
                          <button
                            type="button"
                            onClick={() => updateCartQuantity(item.key, item.quantity + 1)}
                            className="p-1.5 text-slate-600 hover:text-slate-950"
                            aria-label="Aumentar"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        <p className="font-display font-bold text-sm text-slate-950 tabular-nums">
                          {formatBRL(item.unit_price * item.quantity)}
                        </p>
                      </div>
                    </div>
                  </div>
                );
              })}

              {/* Optional Customer Info for WhatsApp Message */}
              <div className="pt-3 border-t border-slate-200 space-y-2.5">
                <p className="text-xs font-semibold text-slate-700 uppercase tracking-wider">
                  Dados para agilizar seu atendimento (opcional)
                </p>
                <input
                  type="text"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Seu nome"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm outline-none focus:border-blue-500"
                />
                <input
                  type="text"
                  value={customerNote}
                  onChange={(e) => setCustomerNote(e.target.value)}
                  placeholder="CEP / Bairro ou forma de pagamento preferida"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm outline-none focus:border-blue-500"
                />
              </div>
            </>
          )}
        </div>

        {/* Footer Totals & WhatsApp Checkout CTA */}
        {cart.length > 0 && (
          <div className="p-5 border-t border-slate-200 bg-slate-50 space-y-3">
            <div className="flex items-center justify-between text-sm text-slate-600">
              <span>Total do Pedido</span>
              <span className="font-display font-extrabold text-xl text-slate-950 tabular-nums">
                {formatBRL(cartTotal)}
              </span>
            </div>

            <a
              href={checkoutUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => {
                cart.forEach((item) => trackEvent('whatsapp_click', item.product_id, 'cart_checkout'));
              }}
              className="w-full inline-flex items-center justify-center gap-2.5 py-3.5 px-5 rounded-xl text-sm font-bold text-white shadow-lg hover:brightness-110 active:scale-95 transition-all"
              style={{ backgroundColor: whatsappSettings.floating_color || '#16A34A' }}
            >
              <MessageCircle className="w-5 h-5" />
              <span>Finalizar Pedido pelo WhatsApp</span>
            </a>

            <button
              type="button"
              onClick={clearCart}
              className="w-full text-center text-xs font-medium text-slate-500 hover:text-slate-800 py-1"
            >
              Limpar carrinho
            </button>
          </div>
        )}
      </aside>
    </div>
  );
}
