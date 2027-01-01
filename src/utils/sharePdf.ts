import type { CompanyProfile, Quote } from '../types';

export type SharePdfResult = 'shared' | 'downloaded' | 'cancelled';

export function downloadPdfBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.rel = 'noopener';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);

  // Eliberăm URL-ul după un scurt delay pentru compatibilitate mobilă (iOS Safari).
  window.setTimeout(() => {
    URL.revokeObjectURL(url);
  }, 1500);
}

export interface ShareQuotePdfOptions {
  blob: Blob;
  filename: string;
  quote: Quote;
  company: CompanyProfile;
  totalFormatted: string;
}

export function buildShareMessageText(
  quote: Quote,
  company: CompanyProfile,
  totalFormatted: string,
): string {
  const sender = company.name.trim() || 'DevizRapid';
  return `Bună ziua! Vă transmit oferta ${quote.quoteNumber} pentru ${quote.clientName} (Total: ${totalFormatted}). Oferta este valabilă ${quote.validityDays} zile. Cu stimă, ${sender}.`;
}

export async function shareQuotePdf({
  blob,
  filename,
  quote,
  company,
  totalFormatted,
}: ShareQuotePdfOptions): Promise<SharePdfResult> {
  const title = `Ofertă ${quote.quoteNumber} — ${company.name}`;
  const text = buildShareMessageText(quote, company, totalFormatted);

  const canTryWebShare =
    typeof navigator !== 'undefined' &&
    typeof navigator.share === 'function' &&
    typeof File !== 'undefined';

  if (canTryWebShare) {
    const file = new File([blob], filename, { type: 'application/pdf' });
    const canShareFiles =
      typeof navigator.canShare === 'function' && navigator.canShare({ files: [file] });

    if (canShareFiles) {
      try {
        await navigator.share({
          files: [file],
          title,
          text,
        });
        return 'shared';
      } catch (error) {
        if (error instanceof DOMException && error.name === 'AbortError') {
          return 'cancelled';
        }
        // Dacă partajarea nativă eșuează neașteptat, coborâm pe descărcare locală.
      }
    }
  }

  downloadPdfBlob(blob, filename);
  return 'downloaded';
}

/**
 * Formatează telefonul din România pentru link WhatsApp wa.me (ex: 0740 123 456 -> 40740123456).
 */
export function buildWhatsAppMessageUrl(phone: string, text: string): string {
  const digits = phone.replace(/\D/g, '');
  const normalizedPhone = digits.startsWith('00')
    ? digits.slice(2)
    : digits.startsWith('0') && digits.length === 10
      ? `4${digits}`
      : digits;
  const encodedText = encodeURIComponent(text);

  if (normalizedPhone.length >= 9) {
    return `https://wa.me/${normalizedPhone}?text=${encodedText}`;
  }
  return `https://wa.me/?text=${encodedText}`;
}
