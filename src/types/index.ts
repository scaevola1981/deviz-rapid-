export type ItemCategory = 'material' | 'manopera';

export type MeasurementUnit = 'buc' | 'ml' | 'mp' | 'ora' | 'set';

export type QuoteStatus = 'ciorna' | 'trimisa' | 'acceptata' | 'refuzata';

export interface CompanyProfile {
  name: string;
  phone: string;
  email?: string;
  cui?: string;
  isVatPayer: boolean;
  vatRate: number;
  logoDataUrl?: string;
  defaultTerms: string;
  defaultValidityDays: number;
}

export interface CatalogItem {
  id: string;
  name: string;
  category: ItemCategory;
  unit: MeasurementUnit;
  basePrice: number;
  defaultQuantity?: number;
}

export interface QuoteLineItem {
  id: string;
  name: string;
  category: ItemCategory;
  unit: MeasurementUnit;
  quantity: number;
  baseUnitPrice: number;
  markupPercent: number;
}

export interface Quote {
  id: string;
  quoteNumber: string;
  createdAt: string;
  validityDays: number;
  status: QuoteStatus;
  clientName: string;
  clientPhone: string;
  clientAddress?: string;
  items: QuoteLineItem[];
  hideUnitPrices: boolean;
  notes: string;
  terms: string;
}

export interface CalculatedLineItem extends QuoteLineItem {
  clientUnitPrice: number;
  baseTotal: number;
  clientTotal: number;
  markupProfit: number;
}

export interface QuoteCalculationOptions {
  isVatPayer: boolean;
  vatRate?: number;
}

export interface QuoteTotals {
  items: CalculatedLineItem[];
  materialsSubtotal: number;
  laborSubtotal: number;
  subtotal: number;
  isVatPayer: boolean;
  vatRate: number;
  vatAmount: number;
  total: number;
  baseCostTotal: number;
  estimatedMarkupProfit: number;
}
