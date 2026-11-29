import React from 'react';
import { MessageCircle } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { buildWhatsAppUrl, resolveButtonWhatsAppNumber } from '../../lib/whatsapp';

export function FloatingWhatsApp() {
  const { whatsappSettings, trackEvent } = useStore();

  if (!whatsappSettings.floating_enabled) return null;

  const targetNumber = resolveButtonWhatsAppNumber(whatsappSettings, 'btn-floating');
  const overrideMsg =
    !whatsappSettings.auto_sync_buttons &&
    whatsappSettings.button_overrides?.find((b) => b.id === 'btn-floating')?.custom_message;
  const message = overrideMsg || whatsappSettings.greeting_message;

  const positionClass =
    whatsappSettings.floating_position === 'bottom-left'
      ? 'left-4 sm:left-6'
      : 'right-4 sm:right-6';

  return (
    <a
      href={buildWhatsAppUrl(targetNumber, message)}
      target="_blank"
      rel="noopener noreferrer"
      onClick={() => trackEvent('whatsapp_click', undefined, 'floating_button')}
      aria-label={whatsappSettings.floating_text || 'Atendimento WhatsApp'}
      className={`fixed bottom-20 lg:bottom-6 ${positionClass} z-40 inline-flex items-center gap-2.5 px-4 py-3 rounded-full text-white font-semibold text-sm shadow-xl hover:scale-105 active:scale-95 transition-transform`}
      style={{ backgroundColor: whatsappSettings.floating_color || '#16A34A' }}
    >
      <MessageCircle className="w-5 h-5 shrink-0" />
      <span className="hidden sm:inline whitespace-nowrap">
        {whatsappSettings.floating_text || 'Atendimento WhatsApp'}
      </span>
    </a>
  );
}
