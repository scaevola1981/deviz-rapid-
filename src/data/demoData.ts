import type { CatalogItem, CompanyProfile, Quote } from '../types';

export const DEFAULT_COMPANY_PROFILE: CompanyProfile = {
  name: '',
  phone: '',
  email: '',
  cui: '',
  isVatPayer: false,
  vatRate: 19,
  defaultTerms: '',
  defaultValidityDays: 14,
};

export const DEMO_CATALOG_ITEMS: CatalogItem[] = [];

export const DEMO_QUOTES: Quote[] = [];

export const LEGACY_DEMO_QUOTE_IDS = new Set(['quote-demo-1']);

export const LEGACY_DEMO_CATALOG_IDS = new Set([
  'cat-1',
  'cat-2',
  'cat-3',
  'cat-4',
  'cat-5',
  'cat-6',
  'cat-7',
  'cat-8',
  'cat-9',
  'cat-10',
  'cat-11',
  'cat-12',
  'cat-13',
  'cat-14',
  'cat-15',
]);

export function isLegacyDemoCompany(company?: Partial<CompanyProfile>): boolean {
  return (
    company?.name === 'ElectroTerm Instal SRL' &&
    company?.phone === '0740 123 456' &&
    company?.cui === '41234567'
  );
}
