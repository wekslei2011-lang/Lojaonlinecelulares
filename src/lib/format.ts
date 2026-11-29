export function formatBRL(value: number): string {
  const safe = Number.isFinite(value) ? value : 0;
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(safe);
}

export function getEffectivePrice(originalPrice: number, promoPrice?: number | null): number {
  if (typeof promoPrice === 'number' && promoPrice > 0 && promoPrice < originalPrice) {
    return promoPrice;
  }
  return originalPrice;
}

export function calculateDiscountPercent(originalPrice: number, promoPrice?: number | null): number {
  if (typeof promoPrice !== 'number' || promoPrice <= 0 || originalPrice <= 0 || promoPrice >= originalPrice) {
    return 0;
  }
  return Math.round(((originalPrice - promoPrice) / originalPrice) * 100);
}

export function slugify(text: string): string {
  return text
    .toString()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function sanitizeLinkUrl(url?: string | null): string {
  if (!url) return '#';
  const trimmed = url.trim();
  if (trimmed.startsWith('#') || trimmed.startsWith('/')) return trimmed;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return trimmed;
    }
  } catch {
    return '#';
  }
  return '#';
}

export function sanitizeMediaUrl(url?: string | null): string {
  if (!url) return '';
  const trimmed = url.trim();
  if (trimmed.startsWith('/')) return trimmed;
  if (/^data:image\/(png|jpeg|jpg|webp|gif);base64,[a-zA-Z0-9+/=]+$/i.test(trimmed)) {
    return trimmed;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return trimmed;
    }
  } catch {
    return '';
  }
  return '';
}

export function getRadiusValue(radius: 'sharp' | 'medium' | 'rounded' | 'pill'): string {
  switch (radius) {
    case 'sharp':
      return '6px';
    case 'medium':
      return '12px';
    case 'rounded':
      return '18px';
    case 'pill':
      return '24px';
    default:
      return '14px';
  }
}
