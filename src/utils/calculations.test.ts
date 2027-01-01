import { describe, expect, it } from 'vitest';
import type { QuoteLineItem } from '../types';
import {
  calculateClientUnitPrice,
  calculateLineItem,
  calculateQuoteTotals,
  formatCurrency,
  generateQuoteNumber,
  roundCurrency,
} from './calculations';

describe('roundCurrency', () => {
  it('rotunjește standard la 2 zecimale', () => {
    expect(roundCurrency(10.124)).toBe(10.12);
    expect(roundCurrency(10.125)).toBe(10.13);
    expect(roundCurrency(100)).toBe(100);
  });

  it('evită erorile clasice IEEE-754', () => {
    expect(roundCurrency(1.005)).toBe(1.01);
    expect(roundCurrency(1000.005)).toBe(1000.01);
    expect(roundCurrency(2.675)).toBe(2.68);
  });

  it('tratează -0, NaN și Infinity în siguranță', () => {
    expect(Object.is(roundCurrency(-0), 0)).toBe(true);
    expect(roundCurrency(Number.NaN)).toBe(0);
    expect(roundCurrency(Number.POSITIVE_INFINITY)).toBe(0);
    expect(roundCurrency(Number.NEGATIVE_INFINITY)).toBe(0);
  });
});

describe('calculateClientUnitPrice', () => {
  it('returnează prețul de bază când adaosul este 0%', () => {
    expect(calculateClientUnitPrice(100, 0)).toBe(100);
  });

  it('aplică corect adaosul de 20% (ex: 100 RON -> 120 RON)', () => {
    expect(calculateClientUnitPrice(100, 20)).toBe(120);
  });

  it('rotunjește prețul unitar cu adaos la 2 zecimale', () => {
    expect(calculateClientUnitPrice(33.33, 20)).toBe(40);
  });

  it('limitează valorile negative la 0', () => {
    expect(calculateClientUnitPrice(-50, 20)).toBe(0);
    expect(calculateClientUnitPrice(100, -10)).toBe(100);
  });
});

describe('calculateLineItem', () => {
  it('calculează linie material cu adaos 0%', () => {
    const item: QuoteLineItem = {
      id: 'm1',
      name: 'Tablou electric 12 module',
      category: 'material',
      unit: 'buc',
      quantity: 1,
      baseUnitPrice: 150,
      markupPercent: 0,
    };

    const result = calculateLineItem(item);
    expect(result.clientUnitPrice).toBe(150);
    expect(result.baseTotal).toBe(150);
    expect(result.clientTotal).toBe(150);
    expect(result.markupProfit).toBe(0);
  });

  it('calculează linie material cu adaos 20%', () => {
    const item: QuoteLineItem = {
      id: 'm2',
      name: 'Priză dublă Schuko',
      category: 'material',
      unit: 'buc',
      quantity: 1,
      baseUnitPrice: 100,
      markupPercent: 20,
    };

    const result = calculateLineItem(item);
    expect(result.clientUnitPrice).toBe(120);
    expect(result.baseTotal).toBe(100);
    expect(result.clientTotal).toBe(120);
    expect(result.markupProfit).toBe(20);
  });

  it('suportă cantități fracționare (ex: 12.5 ml)', () => {
    const item: QuoteLineItem = {
      id: 'm3',
      name: 'Cablu CYY-F 3x2.5',
      category: 'material',
      unit: 'ml',
      quantity: 12.5,
      baseUnitPrice: 6.4,
      markupPercent: 20,
    };

    const result = calculateLineItem(item);
    expect(result.clientUnitPrice).toBe(7.68);
    expect(result.baseTotal).toBe(80);
    expect(result.clientTotal).toBe(96);
    expect(result.markupProfit).toBe(16);
  });

  it('tratează consistent rotunjirea prețului unitar pentru 33.33 + 20%', () => {
    const item: QuoteLineItem = {
      id: 'm4',
      name: 'Siguranță automată',
      category: 'material',
      unit: 'buc',
      quantity: 3,
      baseUnitPrice: 33.33,
      markupPercent: 20,
    };

    const result = calculateLineItem(item);
    expect(result.clientUnitPrice).toBe(40);
    expect(result.baseTotal).toBe(99.99);
    expect(result.clientTotal).toBe(120);
    expect(result.markupProfit).toBe(20.01);
  });

  it('calculează manoperă cu adaos 0% fără profit ascuns', () => {
    const item: QuoteLineItem = {
      id: 'l1',
      name: 'Montaj priză/întrerupător',
      category: 'manopera',
      unit: 'buc',
      quantity: 4,
      baseUnitPrice: 45,
      markupPercent: 0,
    };

    const result = calculateLineItem(item);
    expect(result.clientUnitPrice).toBe(45);
    expect(result.baseTotal).toBe(180);
    expect(result.clientTotal).toBe(180);
    expect(result.markupProfit).toBe(0);
  });

  it('tratează defensiv cantități și prețuri negative sau zero', () => {
    const item: QuoteLineItem = {
      id: 'm5',
      name: 'Test defensiv',
      category: 'material',
      unit: 'buc',
      quantity: -5,
      baseUnitPrice: -10,
      markupPercent: -15,
    };

    const result = calculateLineItem(item);
    expect(result.quantity).toBe(0);
    expect(result.baseUnitPrice).toBe(0);
    expect(result.markupPercent).toBe(0);
    expect(result.clientUnitPrice).toBe(0);
    expect(result.baseTotal).toBe(0);
    expect(result.clientTotal).toBe(0);
    expect(result.markupProfit).toBe(0);
  });
});

describe('calculateQuoteTotals', () => {
  const sampleItems: QuoteLineItem[] = [
    {
      id: '1',
      name: 'Cablu CYY-F 3x2.5',
      category: 'material',
      unit: 'ml',
      quantity: 12.5,
      baseUnitPrice: 6.4,
      markupPercent: 20,
    },
    {
      id: '2',
      name: 'Material izolație / canal',
      category: 'material',
      unit: 'mp',
      quantity: 3.75,
      baseUnitPrice: 40,
      markupPercent: 20,
    },
    {
      id: '3',
      name: 'Manoperă montaj',
      category: 'manopera',
      unit: 'ora',
      quantity: 2.5,
      baseUnitPrice: 120,
      markupPercent: 0,
    },
  ];

  it('returnează 0 pentru deviz gol atât fără TVA cât și cu TVA', () => {
    const withoutVat = calculateQuoteTotals([], { isVatPayer: false });
    expect(withoutVat).toEqual({
      items: [],
      materialsSubtotal: 0,
      laborSubtotal: 0,
      subtotal: 0,
      isVatPayer: false,
      vatRate: 0,
      vatAmount: 0,
      total: 0,
      baseCostTotal: 0,
      estimatedMarkupProfit: 0,
    });

    const withVat = calculateQuoteTotals([], { isVatPayer: true, vatRate: 19 });
    expect(withVat).toEqual({
      items: [],
      materialsSubtotal: 0,
      laborSubtotal: 0,
      subtotal: 0,
      isVatPayer: true,
      vatRate: 19,
      vatAmount: 0,
      total: 0,
      baseCostTotal: 0,
      estimatedMarkupProfit: 0,
    });
  });

  it('calculează corect pentru neplătitor TVA cu separare materiale și manoperă', () => {
    const totals = calculateQuoteTotals(sampleItems, { isVatPayer: false });

    // Cablu: 12.5 * 7.68 = 96.00 (bază 80.00, profit 16.00)
    // Izolație: 3.75 * 48.00 = 180.00 (bază 150.00, profit 30.00)
    // Manoperă: 2.5 * 120.00 = 300.00 (bază 300.00, profit 0.00)
    expect(totals.materialsSubtotal).toBe(276);
    expect(totals.laborSubtotal).toBe(300);
    expect(totals.subtotal).toBe(576);
    expect(totals.vatRate).toBe(0);
    expect(totals.vatAmount).toBe(0);
    expect(totals.total).toBe(576);
    expect(totals.baseCostTotal).toBe(530);
    expect(totals.estimatedMarkupProfit).toBe(46);
  });

  it('calculează corect pentru plătitor TVA cu cota implicită de 19%', () => {
    const totals = calculateQuoteTotals(sampleItems, { isVatPayer: true });

    expect(totals.materialsSubtotal).toBe(276);
    expect(totals.laborSubtotal).toBe(300);
    expect(totals.subtotal).toBe(576);
    expect(totals.vatRate).toBe(19);
    expect(totals.vatAmount).toBe(109.44);
    expect(totals.total).toBe(685.44);
    expect(totals.estimatedMarkupProfit).toBe(46);
  });

  it('suportă o cotă TVA personalizată (ex: 9%)', () => {
    const totals = calculateQuoteTotals(sampleItems, {
      isVatPayer: true,
      vatRate: 9,
    });

    expect(totals.vatRate).toBe(9);
    expect(totals.vatAmount).toBe(51.84);
    expect(totals.total).toBe(627.84);
  });

  it('menține consistența între suma liniilor, subtotaluri, profit, TVA și total', () => {
    const mixedItems: QuoteLineItem[] = [
      {
        id: 'x1',
        name: 'Țeavă PPR 20mm',
        category: 'material',
        unit: 'ml',
        quantity: 12.5,
        baseUnitPrice: 11.35,
        markupPercent: 15,
      },
      {
        id: 'x2',
        name: 'Folie reflectorizantă',
        category: 'material',
        unit: 'mp',
        quantity: 3.75,
        baseUnitPrice: 18.2,
        markupPercent: 20,
      },
      {
        id: 'x3',
        name: 'Verificare și probe instalație',
        category: 'manopera',
        unit: 'ora',
        quantity: 2.5,
        baseUnitPrice: 95.5,
        markupPercent: 0,
      },
    ];

    const totals = calculateQuoteTotals(mixedItems, { isVatPayer: true, vatRate: 19 });
    const sumMaterials = roundCurrency(
      totals.items
        .filter((item) => item.category === 'material')
        .reduce((acc, item) => acc + item.clientTotal, 0),
    );
    const sumLabor = roundCurrency(
      totals.items
        .filter((item) => item.category === 'manopera')
        .reduce((acc, item) => acc + item.clientTotal, 0),
    );
    const sumBase = roundCurrency(
      totals.items.reduce((acc, item) => acc + item.baseTotal, 0),
    );
    const sumProfit = roundCurrency(
      totals.items.reduce((acc, item) => acc + item.markupProfit, 0),
    );

    expect(totals.materialsSubtotal).toBe(sumMaterials);
    expect(totals.laborSubtotal).toBe(sumLabor);
    expect(totals.subtotal).toBe(roundCurrency(sumMaterials + sumLabor));
    expect(totals.baseCostTotal).toBe(sumBase);
    expect(totals.estimatedMarkupProfit).toBe(sumProfit);
    expect(totals.vatAmount).toBe(roundCurrency(totals.subtotal * 0.19));
    expect(totals.total).toBe(roundCurrency(totals.subtotal + totals.vatAmount));
  });
});

describe('formatCurrency & generateQuoteNumber', () => {
  it('formatează sumele cu 2 zecimale și moneda RON', () => {
    const formatted = formatCurrency(1234.5);
    expect(formatted).toContain('RON');
    expect(formatted).toMatch(/1[.\s]?234,50/);
  });

  it('generează numere de ofertă cu padding minim de 3 cifre', () => {
    expect(generateQuoteNumber(1, 2027)).toBe('OF-2027-001');
    expect(generateQuoteNumber(15, 2027)).toBe('OF-2027-015');
    expect(generateQuoteNumber(1000, 2027)).toBe('OF-2027-1000');
  });
});
