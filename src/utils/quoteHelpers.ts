import type { CatalogItem, Quote, QuoteLineItem, QuoteStatus } from '../types';
import { normalizeSearchText } from './labels';

function sanitizeNonNegativePercent(value: number): number {
  if (!Number.isFinite(value) || value < 0) {
    return 0;
  }
  return value;
}

function generateLineId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `line-${crypto.randomUUID()}`;
  }
  return `line-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

/**
 * Aplică un procent global de adaos exclusiv liniilor din categoria Material.
 * Liniile de Manoperă rămân neschimbate.
 */
export function applyGlobalMaterialMarkup(
  items: QuoteLineItem[],
  markupPercent: number,
): QuoteLineItem[] {
  const safeMarkup = sanitizeNonNegativePercent(markupPercent);

  return items.map((item) =>
    item.category === 'material'
      ? { ...item, markupPercent: safeMarkup }
      : item,
  );
}

/**
 * Construiește o linie de deviz dintr-un reper din catalog.
 * Materialele primesc adaosul implicit curent; manopera primește 0%.
 */
export function createLineItemFromCatalog(
  catalogItem: CatalogItem,
  defaultMaterialMarkup: number,
  id?: string,
): QuoteLineItem {
  const safeMarkup = sanitizeNonNegativePercent(defaultMaterialMarkup);
  const safeQuantity =
    catalogItem.defaultQuantity !== undefined &&
    Number.isFinite(catalogItem.defaultQuantity) &&
    catalogItem.defaultQuantity > 0
      ? catalogItem.defaultQuantity
      : 1;

  return {
    id: id ?? generateLineId(),
    name: catalogItem.name,
    category: catalogItem.category,
    unit: catalogItem.unit,
    quantity: safeQuantity,
    baseUnitPrice: catalogItem.basePrice,
    markupPercent: catalogItem.category === 'material' ? safeMarkup : 0,
  };
}

/**
 * Filtrează ofertele după status și după un text de căutare insensibil la diacritice
 * (număr ofertă, nume client, telefon sau adresă lucrare).
 */
export function filterQuotes(
  quotes: Quote[],
  query: string,
  statusFilter: 'toate' | QuoteStatus,
): Quote[] {
  const normalizedQuery = normalizeSearchText(query);

  return quotes.filter((quote) => {
    if (statusFilter !== 'toate' && quote.status !== statusFilter) {
      return false;
    }

    if (!normalizedQuery) {
      return true;
    }

    const haystack = normalizeSearchText(
      [
        quote.quoteNumber,
        quote.clientName,
        quote.clientPhone,
        quote.clientAddress ?? '',
      ].join(' '),
    );

    return haystack.includes(normalizedQuery);
  });
}
