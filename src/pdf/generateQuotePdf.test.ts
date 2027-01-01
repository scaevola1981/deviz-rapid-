import { describe, expect, it } from 'vitest';
import type { CompanyProfile, Quote } from '../types';
import {
  buildQuotePdfDataSummary,
  buildQuotePdfFilename,
  createQuotePdfDocument,
  generateQuotePdfBlob,
} from './generateQuotePdf';
import { ROBOTO_BOLD_BASE64, ROBOTO_REGULAR_BASE64 } from './robotoFonts';

const ROMANIAN_DIACRITICS = [
  0x0102, // Ă
  0x0103, // ă
  0x00c2, // Â
  0x00e2, // â
  0x00ce, // Î
  0x00ee, // î
  0x0218, // Ș
  0x0219, // ș
  0x021a, // Ț
  0x021b, // ț
];

function getMissingDiacriticsFromTtfBase64(base64: string): number[] {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  const view = new DataView(bytes.buffer);
  if (view.getUint32(0, false) !== 0x00010000) {
    throw new Error('Header TrueType invalid.');
  }

  const numTables = view.getUint16(4, false);
  let cmapOffset = -1;
  for (let i = 0; i < numTables; i += 1) {
    const tagOffset = 12 + i * 16;
    const tag = String.fromCharCode(
      bytes[tagOffset],
      bytes[tagOffset + 1],
      bytes[tagOffset + 2],
      bytes[tagOffset + 3],
    );
    if (tag === 'cmap') {
      cmapOffset = view.getUint32(tagOffset + 8, false);
      break;
    }
  }
  if (cmapOffset < 0) {
    throw new Error('Tabela cmap lipsește din font.');
  }

  const numSub = view.getUint16(cmapOffset + 2, false);
  let fmt4 = -1;
  for (let i = 0; i < numSub; i += 1) {
    const subOffset = cmapOffset + 4 + i * 8;
    const platform = view.getUint16(subOffset, false);
    const encoding = view.getUint16(subOffset + 2, false);
    const offset = cmapOffset + view.getUint32(subOffset + 4, false);
    if (platform === 3 && (encoding === 1 || encoding === 10) && view.getUint16(offset, false) === 4) {
      fmt4 = offset;
      break;
    }
  }
  if (fmt4 < 0) {
    throw new Error('Subtabela Unicode format 4 lipsește.');
  }

  const segCount = view.getUint16(fmt4 + 6, false) / 2;
  const endCodes = fmt4 + 14;
  const startCodes = endCodes + segCount * 2 + 2;
  const idDeltas = startCodes + segCount * 2;
  const idRangeOffsets = idDeltas + segCount * 2;

  const hasCodepoint = (cp: number): boolean => {
    for (let i = 0; i < segCount; i += 1) {
      const end = view.getUint16(endCodes + i * 2, false);
      const start = view.getUint16(startCodes + i * 2, false);
      if (cp < start || cp > end) continue;
      const delta = view.getInt16(idDeltas + i * 2, false);
      const rangeOffset = view.getUint16(idRangeOffsets + i * 2, false);
      if (rangeOffset === 0) {
        return ((cp + delta) & 0xffff) !== 0;
      }
      const glyphOffset = idRangeOffsets + i * 2 + rangeOffset + (cp - start) * 2;
      const glyphId = view.getUint16(glyphOffset, false);
      return glyphId !== 0 && ((glyphId + delta) & 0xffff) !== 0;
    }
    return false;
  };

  return ROMANIAN_DIACRITICS.filter((cp) => !hasCodepoint(cp));
}

const sampleCompanyNoVat: CompanyProfile = {
  name: 'Ștefan Instalații & Termice SRL',
  phone: '0740 123 456',
  email: 'contact@stefaninstal.ro',
  cui: 'RO41234567',
  isVatPayer: false,
  vatRate: 19,
  defaultTerms: '50% avans materiale, 50% la finalizarea lucrării.',
  defaultValidityDays: 14,
};

const sampleQuote: Quote = {
  id: 'q-test-1',
  quoteNumber: 'OF-2027-042',
  createdAt: '2027-01-01T10:00:00.000Z',
  validityDays: 14,
  status: 'ciorna',
  clientName: 'Ștefan Mărginean',
  clientPhone: '0722 111 222',
  clientAddress: 'Str. Țeșătorilor nr. 8, Brașov',
  hideUnitPrices: false,
  notes: 'Lucrarea include probe de funcționare și garanție 24 de luni.',
  terms: '50% avans materiale, 50% la recepție.',
  items: [
    {
      id: 'i1',
      name: 'Țeavă PPR 20mm',
      category: 'material',
      unit: 'ml',
      quantity: 10,
      baseUnitPrice: 100,
      markupPercent: 20,
    },
    {
      id: 'i2',
      name: 'Siguranță automată 16A',
      category: 'material',
      unit: 'buc',
      quantity: 2,
      baseUnitPrice: 25,
      markupPercent: 20,
    },
    {
      id: 'i3',
      name: 'Montaj priză/întrerupător',
      category: 'manopera',
      unit: 'buc',
      quantity: 5,
      baseUnitPrice: 45,
      markupPercent: 0,
    },
  ],
};

describe('Roboto fonts diacritics', () => {
  it('include toate cele 10 diacritice românești în Roboto-Regular și Roboto-Bold', () => {
    expect(getMissingDiacriticsFromTtfBase64(ROBOTO_REGULAR_BASE64)).toEqual([]);
    expect(getMissingDiacriticsFromTtfBase64(ROBOTO_BOLD_BASE64)).toEqual([]);
  });
});

describe('buildQuotePdfDataSummary', () => {
  it('ascunde complet prețul de achiziție, adaosul și profitul din structura clientului', () => {
    const summary = buildQuotePdfDataSummary(sampleQuote, sampleCompanyNoVat);

    expect(summary.materials).toHaveLength(2);
    expect(summary.labor).toHaveLength(1);
    expect(summary.materials[0].clientUnitPrice).toBe(120);
    expect(summary.materials[0].clientTotal).toBe(1200);
    expect(summary.totals.materialsSubtotal).toBe(1260);
    expect(summary.totals.laborSubtotal).toBe(225);
    expect(summary.totals.total).toBe(1485);

    const serialized = JSON.stringify(summary);
    expect(serialized).not.toContain('baseUnitPrice');
    expect(serialized).not.toContain('baseTotal');
    expect(serialized).not.toContain('markupPercent');
    expect(serialized).not.toContain('markupProfit');
    expect(serialized).not.toContain('baseCostTotal');
    expect(serialized).not.toContain('estimatedMarkupProfit');
  });
});

describe('buildQuotePdfFilename', () => {
  it('elimină diacriticele și spațiile pentru un nume de fișier PDF sigur', () => {
    expect(buildQuotePdfFilename(sampleQuote)).toBe(
      'Deviz-OF-2027-042-stefan-marginean.pdf',
    );
  });
});

describe('createQuotePdfDocument & generateQuotePdfBlob', () => {
  it('generează PDF valid cu font Roboto înregistrat (fără TVA și cu prețuri vizibile)', () => {
    const doc = createQuotePdfDocument(sampleQuote, sampleCompanyNoVat);
    const fontList = doc.getFontList();
    expect(fontList).toHaveProperty('Roboto');

    const output = doc.output();
    expect(output.startsWith('%PDF-1.')).toBe(true);
    expect(output.length).toBeGreaterThan(5000);
  });

  it('calculează data emiterii, expirării și suportă unitatea lucrare', () => {
    const quoteWithLucrare: Quote = {
      ...sampleQuote,
      items: [
        ...sampleQuote.items,
        {
          id: 'i4',
          name: 'Punere în funcțiune instalație',
          category: 'manopera',
          unit: 'lucrare',
          quantity: 1,
          baseUnitPrice: 300,
          markupPercent: 0,
        },
      ],
    };

    const summary = buildQuotePdfDataSummary(quoteWithLucrare, sampleCompanyNoVat);
    expect(summary.issuedDateFormatted).toBe('01.01.2027');
    expect(summary.validUntilFormatted).toBe('15.01.2027');
    expect(summary.labor.some((row) => row.unitLabel === 'lucrare')).toBe(true);
    expect(summary.totals.laborSubtotal).toBe(525);
  });

  it('generează PDF valid cu TVA activ și opțiunea hideUnitPrices = true', () => {
    const vatCompany: CompanyProfile = {
      ...sampleCompanyNoVat,
      isVatPayer: true,
      vatRate: 19,
    };
    const hiddenQuote: Quote = {
      ...sampleQuote,
      hideUnitPrices: true,
    };

    const { blob, filename } = generateQuotePdfBlob(hiddenQuote, vatCompany);
    expect(filename).toBe('Deviz-OF-2027-042-stefan-marginean.pdf');
    expect(blob.type).toBe('application/pdf');
    expect(blob.size).toBeGreaterThan(5000);
  });
});
