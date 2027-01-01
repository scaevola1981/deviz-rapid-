import type {
  CalculatedLineItem,
  QuoteCalculationOptions,
  QuoteLineItem,
  QuoteTotals,
} from '../types';

export const DEFAULT_VAT_RATE = 19;

/**
 * Rotunjește o valoare monetară la 2 zecimale, evitând erorile IEEE-754
 * (ex: 1.005 -> 1.01, 2.675 -> 2.68, 1000.005 -> 1000.01).
 */
export function roundCurrency(value: number): number {
  if (!Number.isFinite(value)) {
    return 0;
  }

  const sign = value < 0 ? -1 : 1;
  const abs = Math.abs(value);
  const rounded = Math.round(abs * 100 * (1 + Number.EPSILON * 4)) / 100;
  const result = sign * rounded;

  return Object.is(result, -0) ? 0 : result;
}

function sanitizeNonNegative(value: number): number {
  if (!Number.isFinite(value) || value < 0) {
    return 0;
  }

  return value;
}

/**
 * Calculează prețul unitar afișat clientului, incluzând adaosul ascuns.
 */
export function calculateClientUnitPrice(
  baseUnitPrice: number,
  markupPercent: number,
): number {
  const safeBase = sanitizeNonNegative(baseUnitPrice);
  const safeMarkup = sanitizeNonNegative(markupPercent);

  return roundCurrency(safeBase * (1 + safeMarkup / 100));
}

/**
 * Calculează totalurile unei singure linii de deviz.
 * clientTotal este derivat din quantity * clientUnitPrice pentru consistență cu PDF-ul.
 */
export function calculateLineItem(item: QuoteLineItem): CalculatedLineItem {
  const quantity = sanitizeNonNegative(item.quantity);
  const baseUnitPrice = sanitizeNonNegative(item.baseUnitPrice);
  const markupPercent = sanitizeNonNegative(item.markupPercent);
  const clientUnitPrice = calculateClientUnitPrice(baseUnitPrice, markupPercent);
  const baseTotal = roundCurrency(quantity * baseUnitPrice);
  const clientTotal = roundCurrency(quantity * clientUnitPrice);
  const markupProfit = roundCurrency(clientTotal - baseTotal);

  return {
    ...item,
    quantity,
    baseUnitPrice,
    markupPercent,
    clientUnitPrice,
    baseTotal,
    clientTotal,
    markupProfit,
  };
}

/**
 * Calculează subtotalurile separate (materiale vs. manoperă), profitul intern din adaos,
 * TVA (doar pentru plătitorii de TVA) și totalul general al devizului.
 */
export function calculateQuoteTotals(
  items: QuoteLineItem[],
  options: QuoteCalculationOptions,
): QuoteTotals {
  const calculatedItems = items.map(calculateLineItem);

  let materialsSum = 0;
  let laborSum = 0;
  let baseCostSum = 0;
  let markupProfitSum = 0;

  for (const line of calculatedItems) {
    if (line.category === 'material') {
      materialsSum += line.clientTotal;
    } else {
      laborSum += line.clientTotal;
    }
    baseCostSum += line.baseTotal;
    markupProfitSum += line.markupProfit;
  }

  const materialsSubtotal = roundCurrency(materialsSum);
  const laborSubtotal = roundCurrency(laborSum);
  const subtotal = roundCurrency(materialsSubtotal + laborSubtotal);
  const vatRate = options.isVatPayer
    ? sanitizeNonNegative(options.vatRate ?? DEFAULT_VAT_RATE)
    : 0;
  const vatAmount = options.isVatPayer
    ? roundCurrency(subtotal * (vatRate / 100))
    : 0;
  const total = roundCurrency(subtotal + vatAmount);
  const baseCostTotal = roundCurrency(baseCostSum);
  const estimatedMarkupProfit = roundCurrency(markupProfitSum);

  return {
    items: calculatedItems,
    materialsSubtotal,
    laborSubtotal,
    subtotal,
    isVatPayer: options.isVatPayer,
    vatRate,
    vatAmount,
    total,
    baseCostTotal,
    estimatedMarkupProfit,
  };
}

const currencyFormatter = new Intl.NumberFormat('ro-RO', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export function formatCurrency(value: number): string {
  return `${currencyFormatter.format(roundCurrency(value))} RON`;
}

export function generateQuoteNumber(
  sequenceNumber: number,
  year: number = new Date().getFullYear(),
): string {
  const safeSequence = Math.max(1, Math.floor(sanitizeNonNegative(sequenceNumber)));
  const padded = String(safeSequence).padStart(3, '0');

  return `OF-${year}-${padded}`;
}
