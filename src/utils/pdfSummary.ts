import type { CompanyProfile, Quote } from '../types';
import { calculateQuoteTotals } from './calculations';
import { UNIT_LABELS, normalizeSearchText } from './labels';

export interface ClientSafePdfLine {
  index: number;
  name: string;
  unitLabel: string;
  quantity: number;
  clientUnitPrice: number;
  clientTotal: number;
}

export interface ClientSafePdfTotals {
  materialsSubtotal: number;
  laborSubtotal: number;
  subtotal: number;
  isVatPayer: boolean;
  vatRate: number;
  vatAmount: number;
  total: number;
}

export interface QuotePdfDataSummary {
  materials: ClientSafePdfLine[];
  labor: ClientSafePdfLine[];
  totals: ClientSafePdfTotals;
  issuedDateFormatted: string;
  validUntilFormatted: string;
}

export function formatDateRo(date: Date): string {
  const day = String(date.getDate()).padStart(2, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const year = date.getFullYear();
  return `${day}.${month}.${year}`;
}

export function formatQuantity(value: number): string {
  if (Number.isInteger(value)) {
    return String(value);
  }
  return new Intl.NumberFormat('ro-RO', {
    minimumFractionDigits: 1,
    maximumFractionDigits: 2,
  }).format(value);
}

/**
 * Construiește datele strict destinate clientului pentru previzualizare și PDF.
 * NU include niciodată prețurile de achiziție sau procentele de adaos.
 */
export function buildQuotePdfDataSummary(
  quote: Quote,
  company: CompanyProfile,
): QuotePdfDataSummary {
  const calculated = calculateQuoteTotals(quote.items, {
    isVatPayer: company.isVatPayer,
    vatRate: company.vatRate,
  });

  const materials: ClientSafePdfLine[] = [];
  const labor: ClientSafePdfLine[] = [];

  for (const item of calculated.items) {
    const entry: ClientSafePdfLine = {
      index: 0,
      name: item.name,
      unitLabel: UNIT_LABELS[item.unit],
      quantity: item.quantity,
      clientUnitPrice: item.clientUnitPrice,
      clientTotal: item.clientTotal,
    };

    if (item.category === 'material') {
      entry.index = materials.length + 1;
      materials.push(entry);
    } else {
      entry.index = labor.length + 1;
      labor.push(entry);
    }
  }

  const parsedCreated = new Date(quote.createdAt);
  const issuedDate = Number.isNaN(parsedCreated.getTime()) ? new Date() : parsedCreated;
  const validUntilDate = new Date(issuedDate.getTime());
  validUntilDate.setDate(validUntilDate.getDate() + Math.max(0, quote.validityDays));

  return {
    materials,
    labor,
    totals: {
      materialsSubtotal: calculated.materialsSubtotal,
      laborSubtotal: calculated.laborSubtotal,
      subtotal: calculated.subtotal,
      isVatPayer: calculated.isVatPayer,
      vatRate: calculated.vatRate,
      vatAmount: calculated.vatAmount,
      total: calculated.total,
    },
    issuedDateFormatted: formatDateRo(issuedDate),
    validUntilFormatted: formatDateRo(validUntilDate),
  };
}

/**
 * Generează un nume de fișier sigur pentru descărcare și partajare pe WhatsApp.
 */
export function buildQuotePdfFilename(quote: Quote): string {
  const safeClient = normalizeSearchText(quote.clientName)
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40);

  const safeNumber = quote.quoteNumber.replace(/[^A-Za-z0-9-]+/g, '-');
  return safeClient ? `Deviz-${safeNumber}-${safeClient}.pdf` : `Deviz-${safeNumber}.pdf`;
}
