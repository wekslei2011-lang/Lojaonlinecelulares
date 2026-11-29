import type { CartItem, Product, WhatsAppSettings } from '../types/store';
import { formatBRL, getEffectivePrice } from './format';

export function cleanWhatsAppNumber(raw?: string | null): string {
  const digits = String(raw || '').replace(/\D/g, '');
  if (!digits) return '5511999999999';
  return digits.startsWith('55') || digits.length >= 12 ? digits : `55${digits}`;
}

export function resolveButtonWhatsAppNumber(
  settings: WhatsAppSettings,
  buttonId?: string,
  productCustomNumber?: string
): string {
  if (!settings.auto_sync_buttons && productCustomNumber) {
    return cleanWhatsAppNumber(productCustomNumber);
  }
  if (!settings.auto_sync_buttons && buttonId) {
    const override = settings.button_overrides?.find((b) => b.id === buttonId);
    if (override?.custom_number) {
      return cleanWhatsAppNumber(override.custom_number);
    }
  }
  if (productCustomNumber && productCustomNumber.trim().length > 5 && !settings.auto_sync_buttons) {
    return cleanWhatsAppNumber(productCustomNumber);
  }
  return cleanWhatsAppNumber(settings.main_number);
}

export function buildWhatsAppUrl(number: string, message: string): string {
  const clean = cleanWhatsAppNumber(number);
  const encoded = encodeURIComponent(message);
  return `https://wa.me/${clean}?text=${encoded}`;
}

export function buildSingleProductWhatsAppUrl(
  product: Product,
  settings: WhatsAppSettings,
  storeName: string,
  selectedColor: string,
  selectedModel: string,
  quantity = 1,
  originUrl?: string
): string {
  const targetNumber =
    product.whatsapp_custom_number && !settings.auto_sync_buttons
      ? cleanWhatsAppNumber(product.whatsapp_custom_number)
      : cleanWhatsAppNumber(settings.main_number);

  const unitPrice = getEffectivePrice(product.original_price, product.promo_price);
  const total = unitPrice * quantity;
  const baseOrigin = originUrl || (typeof window !== 'undefined' ? window.location.origin : '');
  const productUrl = `${baseOrigin}/produto/${product.slug}`;

  if (product.whatsapp_custom_message?.trim()) {
    const msg = product.whatsapp_custom_message
      .replace(/\{produto\}/gi, product.name)
      .replace(/\{preco\}/gi, formatBRL(unitPrice))
      .replace(/\{cor\}/gi, selectedColor || 'Padrão')
      .replace(/\{modelo\}/gi, selectedModel || 'Padrão')
      .replace(/\{quantidade\}/gi, String(quantity))
      .replace(/\{link\}/gi, productUrl);
    return buildWhatsAppUrl(targetNumber, msg);
  }

  const variationLine = [
    selectedModel ? `Modelo: ${selectedModel}` : null,
    selectedColor ? `Cor: ${selectedColor}` : null,
  ]
    .filter(Boolean)
    .join(' · ');

  const message = [
    `Olá! Gostaria de comprar este produto na *${storeName}*:`,
    '',
    `• *Produto:* ${product.name}`,
    variationLine ? `• *Variação:* ${variationLine}` : null,
    `• *Quantidade:* ${quantity}`,
    `• *Preço unitário:* ${formatBRL(unitPrice)}`,
    `• *Total:* ${formatBRL(total)}`,
    `• *Link:* ${productUrl}`,
  ]
    .filter((line) => line !== null)
    .join('\n');

  return buildWhatsAppUrl(targetNumber, message);
}

export function buildCartCheckoutWhatsAppUrl(
  items: CartItem[],
  settings: WhatsAppSettings,
  storeName: string,
  customerName?: string,
  customerNote?: string,
  originUrl?: string
): string {
  const baseOrigin = originUrl || (typeof window !== 'undefined' ? window.location.origin : '');
  const totalValue = items.reduce((sum, item) => sum + item.unit_price * item.quantity, 0);

  const itemsText = items
    .map((item, idx) => {
      const variation = [
        item.selected_model ? `Modelo: ${item.selected_model}` : null,
        item.selected_color ? `Cor: ${item.selected_color}` : null,
      ]
        .filter(Boolean)
        .join(' | ');
      const productUrl = `${baseOrigin}/produto/${item.slug}`;
      return [
        `${idx + 1}. *${item.name}*`,
        `   Qtd: ${item.quantity}x · Unitário: ${formatBRL(item.unit_price)} · Subtotal: ${formatBRL(item.unit_price * item.quantity)}`,
        variation ? `   ${variation}` : null,
        `   Link: ${productUrl}`,
      ]
        .filter(Boolean)
        .join('\n');
    })
    .join('\n\n');

  let message = (settings.checkout_template || 'Olá! Meu pedido na *{loja}*:\n\n{itens}\n\n*Total:* {total}')
    .replace(/\{loja\}/gi, storeName)
    .replace(/\{itens\}/gi, itemsText)
    .replace(/\{total\}/gi, formatBRL(totalValue));

  if (customerName?.trim()) {
    message += `\n\n*Cliente:* ${customerName.trim()}`;
  }
  if (customerNote?.trim()) {
    message += `\n*Observações / Endereço:* ${customerNote.trim()}`;
  }

  return buildWhatsAppUrl(settings.main_number, message);
}
