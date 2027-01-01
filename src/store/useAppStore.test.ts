import { beforeEach, describe, expect, it } from 'vitest';
import {
  DEFAULT_COMPANY_PROFILE,
  DEMO_CATALOG_ITEMS,
  DEMO_QUOTES,
} from '../data/demoData';
import { calculateQuoteTotals } from '../utils/calculations';
import { normalizeSearchText, parseDecimalInput } from '../utils/labels';
import { getNextQuoteNumber, useAppStore } from './useAppStore';

describe('demoData', () => {
  it('conține exact 15 repere realiste din materiale și manoperă', () => {
    expect(DEMO_CATALOG_ITEMS).toHaveLength(15);

    const materials = DEMO_CATALOG_ITEMS.filter((i) => i.category === 'material');
    const labor = DEMO_CATALOG_ITEMS.filter((i) => i.category === 'manopera');

    expect(materials.length).toBeGreaterThan(0);
    expect(labor.length).toBeGreaterThan(0);
    expect(materials.length + labor.length).toBe(15);

    for (const item of DEMO_CATALOG_ITEMS) {
      expect(item.id.length).toBeGreaterThan(0);
      expect(item.name.trim().length).toBeGreaterThan(0);
      expect(item.basePrice).toBeGreaterThan(0);
    }

    const units = new Set(DEMO_CATALOG_ITEMS.map((item) => item.unit));
    expect(units).toEqual(new Set(['buc', 'ml', 'mp', 'ora', 'set']));
  });

  it('conține 1 ofertă demo validă cu calcule corecte', () => {
    expect(DEMO_QUOTES).toHaveLength(1);
    const demo = DEMO_QUOTES[0];
    expect(demo.quoteNumber).toBe('OF-2027-001');

    const totals = calculateQuoteTotals(demo.items, {
      isVatPayer: DEFAULT_COMPANY_PROFILE.isVatPayer,
      vatRate: DEFAULT_COMPANY_PROFILE.vatRate,
    });

    // Materiale: 25 * (6.5 * 1.2 = 7.8) = 195 + 1 * (145 * 1.2 = 174) = 369
    // Manoperă: 350 + 6 * 45 = 620
    expect(totals.materialsSubtotal).toBe(369);
    expect(totals.laborSubtotal).toBe(620);
    expect(totals.subtotal).toBe(989);
    expect(totals.vatAmount).toBe(0);
    expect(totals.total).toBe(989);
    expect(totals.estimatedMarkupProfit).toBe(61.5);
  });
});

describe('labels helpers', () => {
  it('găsește termeni cu diacritice românești căutați fără diacritice', () => {
    expect(normalizeSearchText('Țeavă PPR 20mm')).toContain(
      normalizeSearchText('teava'),
    );
    expect(normalizeSearchText('Montaj priză/întrerupător')).toContain(
      normalizeSearchText('priza'),
    );
    expect(normalizeSearchText('Siguranță automată 16A')).toContain(
      normalizeSearchText('siguranta automata'),
    );
  });

  it('parsează numere cu virgulă sau punct zecimal', () => {
    expect(parseDecimalInput('12,5')).toBe(12.5);
    expect(parseDecimalInput('12.50')).toBe(12.5);
    expect(parseDecimalInput(' 1 000,25 ')).toBe(1000.25);
    expect(Number.isNaN(parseDecimalInput(''))).toBe(true);
  });
});

describe('useAppStore', () => {
  beforeEach(() => {
    useAppStore.setState({
      company: DEFAULT_COMPANY_PROFILE,
      catalog: DEMO_CATALOG_ITEMS,
      quotes: DEMO_QUOTES,
      activeTab: 'oferte',
      editingQuoteId: null,
    });
  });

  it('actualizează profilul firmei inclusiv regimul TVA și logo-ul', () => {
    useAppStore.getState().updateCompany({
      name: 'VoltPro Instal SRL',
      isVatPayer: true,
      vatRate: 21,
      logoDataUrl: 'data:image/png;base64,abc123',
    });

    const { company } = useAppStore.getState();
    expect(company.name).toBe('VoltPro Instal SRL');
    expect(company.isVatPayer).toBe(true);
    expect(company.vatRate).toBe(21);
    expect(company.logoDataUrl).toBe('data:image/png;base64,abc123');
    expect(company.phone).toBe(DEFAULT_COMPANY_PROFILE.phone);
  });

  it('adaugă, editează și șterge repere din catalog', () => {
    const created = useAppStore.getState().addCatalogItem({
      name: 'Tub copex 16mm',
      category: 'material',
      unit: 'ml',
      basePrice: 2.5,
      defaultQuantity: 25,
    });

    expect(useAppStore.getState().catalog).toHaveLength(16);
    expect(useAppStore.getState().catalog[0].name).toBe('Tub copex 16mm');
    expect(useAppStore.getState().catalog[0].defaultQuantity).toBe(25);

    useAppStore.getState().updateCatalogItem(created.id, {
      name: 'Tub copex 20mm',
      basePrice: 3.2,
      defaultQuantity: 50,
    });

    const updated = useAppStore.getState().catalog.find((i) => i.id === created.id);
    expect(updated?.name).toBe('Tub copex 20mm');
    expect(updated?.basePrice).toBe(3.2);
    expect(updated?.defaultQuantity).toBe(50);

    useAppStore.getState().deleteCatalogItem(created.id);
    expect(useAppStore.getState().catalog).toHaveLength(15);
    expect(useAppStore.getState().catalog.find((i) => i.id === created.id)).toBeUndefined();
  });

  it('adaugă oferte cu numerotare secvențială, schimbă statusul, duplică și șterge', () => {
    expect(getNextQuoteNumber(useAppStore.getState().quotes, 2027)).toBe('OF-2027-002');

    const added = useAppStore.getState().addQuote({
      createdAt: '2027-01-02T09:00:00.000Z',
      validityDays: 14,
      status: 'ciorna',
      clientName: 'Maria Ionescu',
      clientPhone: '0733 111 222',
      items: [],
      hideUnitPrices: false,
      notes: '',
      terms: '50% avans',
    });

    expect(added.quoteNumber).toBe('OF-2027-002');
    expect(useAppStore.getState().quotes).toHaveLength(2);

    useAppStore.getState().updateQuoteStatus(added.id, 'acceptata');
    expect(
      useAppStore.getState().quotes.find((q) => q.id === added.id)?.status,
    ).toBe('acceptata');

    const duplicated = useAppStore.getState().duplicateQuote(added.id);
    expect(duplicated).not.toBeNull();
    expect(duplicated?.id).not.toBe(added.id);
    expect(duplicated?.status).toBe('ciorna');
    expect(duplicated?.clientName).toBe('Maria Ionescu');

    useAppStore.getState().deleteQuote(added.id);
    expect(useAppStore.getState().quotes.find((q) => q.id === added.id)).toBeUndefined();
  });
});
