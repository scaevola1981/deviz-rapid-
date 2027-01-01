import type { ItemCategory, MeasurementUnit, QuoteStatus } from '../types';

export const CATEGORY_LABELS: Record<ItemCategory, string> = {
  material: 'Material',
  manopera: 'Manoperă',
};

export const UNIT_LABELS: Record<MeasurementUnit, string> = {
  buc: 'buc',
  ml: 'ml',
  mp: 'mp',
  ora: 'oră',
  set: 'set',
  lucrare: 'lucrare',
};

export const MEASUREMENT_UNITS: MeasurementUnit[] = [
  'buc',
  'ml',
  'mp',
  'ora',
  'set',
  'lucrare',
];

export const STATUS_LABELS: Record<QuoteStatus, string> = {
  ciorna: 'Ciornă',
  trimisa: 'Trimisă',
  acceptata: 'Acceptată',
  refuzata: 'Refuzată',
};

export const STATUS_BADGE_CLASSES: Record<QuoteStatus, string> = {
  ciorna: 'bg-slate-100 text-slate-700 border-slate-200',
  trimisa: 'bg-blue-50 text-blue-700 border-blue-200',
  acceptata: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  refuzata: 'bg-rose-50 text-rose-700 border-rose-200',
};

/**
 * Normalizează textul pentru căutare insensibilă la diacritice și majuscule
 * (ex: "teava" potrivește "Țeavă PPR 20mm", "priza" potrivește "Montaj priză/întrerupător").
 */
export function normalizeSearchText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

/**
 * Parsează un număr introdus pe mobil acceptând atât virgula, cât și punctul zecimal.
 */
export function parseDecimalInput(raw: string): number {
  const normalized = raw.replace(/\s+/g, '').replace(',', '.');
  if (!normalized) {
    return Number.NaN;
  }
  return Number(normalized);
}
