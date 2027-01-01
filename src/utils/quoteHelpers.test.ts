import { describe, expect, it } from 'vitest';
import type { CatalogItem, Quote, QuoteLineItem } from '../types';
import {
  applyGlobalMaterialMarkup,
  createLineItemFromCatalog,
  filterQuotes,
} from './quoteHelpers';

describe('applyGlobalMaterialMarkup', () => {
  const lines: QuoteLineItem[] = [
    {
      id: 'l1',
      name: 'Cablu CYY-F 3x2.5',
      category: 'material',
      unit: 'ml',
      quantity: 10,
      baseUnitPrice: 6.5,
      markupPercent: 5,
    },
    {
      id: 'l2',
      name: 'Montaj priză',
      category: 'manopera',
      unit: 'buc',
      quantity: 4,
      baseUnitPrice: 45,
      markupPercent: 0,
    },
    {
      id: 'l3',
      name: 'Tablou electric',
      category: 'material',
      unit: 'buc',
      quantity: 1,
      baseUnitPrice: 145,
      markupPercent: 25,
    },
  ];

  it('aplică +15% exclusiv materialelor și lasă manopera nemodificată', () => {
    const updated = applyGlobalMaterialMarkup(lines, 15);

    expect(updated[0].markupPercent).toBe(15);
    expect(updated[1].markupPercent).toBe(0);
    expect(updated[2].markupPercent).toBe(15);
  });

  it('suportă 0% și limitează valorile negative sau invalide la 0', () => {
    expect(applyGlobalMaterialMarkup(lines, 0)[0].markupPercent).toBe(0);
    expect(applyGlobalMaterialMarkup(lines, -20)[0].markupPercent).toBe(0);
    expect(applyGlobalMaterialMarkup(lines, Number.NaN)[2].markupPercent).toBe(0);
  });
});

describe('createLineItemFromCatalog', () => {
  it('aplică adaosul implicit pe materiale și 0% pe manoperă', () => {
    const material: CatalogItem = {
      id: 'c1',
      name: 'Țeavă PPR 20mm',
      category: 'material',
      unit: 'ml',
      basePrice: 7.5,
    };
    const labor: CatalogItem = {
      id: 'c2',
      name: 'Montaj centrală termică',
      category: 'manopera',
      unit: 'buc',
      basePrice: 950,
    };

    const matLine = createLineItemFromCatalog(material, 20, 'line-m');
    expect(matLine).toEqual({
      id: 'line-m',
      name: 'Țeavă PPR 20mm',
      category: 'material',
      unit: 'ml',
      quantity: 1,
      baseUnitPrice: 7.5,
      markupPercent: 20,
    });

    const labLine = createLineItemFromCatalog(labor, 20, 'line-l');
    expect(labLine.markupPercent).toBe(0);
    expect(labLine.baseUnitPrice).toBe(950);
  });

  it('folosește defaultQuantity din catalog și revine la 1 pentru valori invalide sau lipsă', () => {
    const withQty: CatalogItem = {
      id: 'c3',
      name: 'Cablu CYY-F 3x2.5',
      category: 'material',
      unit: 'ml',
      basePrice: 10,
      defaultQuantity: 25,
    };

    expect(createLineItemFromCatalog(withQty, 15, 'line-q').quantity).toBe(25);
    expect(
      createLineItemFromCatalog({ ...withQty, defaultQuantity: undefined }, 15, 'line-u')
        .quantity,
    ).toBe(1);
    expect(
      createLineItemFromCatalog({ ...withQty, defaultQuantity: 0 }, 15, 'line-0')
        .quantity,
    ).toBe(1);
    expect(
      createLineItemFromCatalog({ ...withQty, defaultQuantity: -5 }, 15, 'line-n')
        .quantity,
    ).toBe(1);
    expect(
      createLineItemFromCatalog({ ...withQty, defaultQuantity: Number.NaN }, 15, 'line-nan')
        .quantity,
    ).toBe(1);
  });
});

describe('filterQuotes', () => {
  const quotes: Quote[] = [
    {
      id: 'q1',
      quoteNumber: 'OF-2027-001',
      createdAt: '2027-01-01T10:00:00.000Z',
      validityDays: 14,
      status: 'trimisa',
      clientName: 'Ștefan Popescu',
      clientPhone: '0722 987 654',
      clientAddress: 'Str. Lalelelor nr. 14, București',
      items: [],
      hideUnitPrices: false,
      notes: '',
      terms: '',
    },
    {
      id: 'q2',
      quoteNumber: 'OF-2027-002',
      createdAt: '2027-01-02T10:00:00.000Z',
      validityDays: 7,
      status: 'acceptata',
      clientName: 'Ioana Mărginean',
      clientPhone: '0744 111 222',
      clientAddress: 'Bd. Unirii, Brașov',
      items: [],
      hideUnitPrices: true,
      notes: '',
      terms: '',
    },
  ];

  it('filtrează după status', () => {
    expect(filterQuotes(quotes, '', 'toate')).toHaveLength(2);
    expect(filterQuotes(quotes, '', 'trimisa').map((q) => q.id)).toEqual(['q1']);
    expect(filterQuotes(quotes, '', 'acceptata').map((q) => q.id)).toEqual(['q2']);
    expect(filterQuotes(quotes, '', 'refuzata')).toHaveLength(0);
  });

  it('caută insensibil la diacritice după nume, adresă, număr și telefon', () => {
    expect(filterQuotes(quotes, 'stefan', 'toate').map((q) => q.id)).toEqual(['q1']);
    expect(filterQuotes(quotes, 'brasov', 'toate').map((q) => q.id)).toEqual(['q2']);
    expect(filterQuotes(quotes, 'bucuresti', 'toate').map((q) => q.id)).toEqual(['q1']);
    expect(filterQuotes(quotes, 'OF-2027-002', 'toate').map((q) => q.id)).toEqual(['q2']);
    expect(filterQuotes(quotes, '0744', 'toate').map((q) => q.id)).toEqual(['q2']);
  });
});
