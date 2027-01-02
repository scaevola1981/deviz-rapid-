import { beforeEach, describe, expect, it } from 'vitest';
import {
  DEFAULT_COMPANY_PROFILE,
  DEMO_CATALOG_ITEMS,
  DEMO_QUOTES,
} from '../data/demoData';
import { APP_RELEASES, LATEST_RELEASE_VERSION } from '../data/releases';
import { normalizeSearchText, parseDecimalInput } from '../utils/labels';
import {
  getNextQuoteNumber,
  migratePersistedState,
  useAppStore,
} from './useAppStore';

describe('demoData', () => {
  it('pornește complet curată fără date demo la prima deschidere', () => {
    expect(DEFAULT_COMPANY_PROFILE).toEqual({
      name: '',
      phone: '',
      email: '',
      cui: '',
      isVatPayer: false,
      vatRate: 19,
      defaultTerms: '',
      defaultValidityDays: 14,
    });
    expect(DEMO_CATALOG_ITEMS).toEqual([]);
    expect(DEMO_QUOTES).toEqual([]);
  });

  it('migrează v1 la v2 eliminând doar datele demo și păstrând datele utilizatorului', () => {
    const v1State = {
      company: {
        name: 'ElectroTerm Instal SRL',
        phone: '0740 123 456',
        email: 'contact@electroterminstal.ro',
        cui: '41234567',
        isVatPayer: false,
        vatRate: 19,
        defaultTerms: '50% avans',
        defaultValidityDays: 14,
      },
      catalog: [
        {
          id: 'cat-1',
          name: 'Cablu CYY-F 3x2.5',
          category: 'material',
          unit: 'ml',
          basePrice: 6.5,
        },
        {
          id: 'cat-user-1',
          name: 'Priză personalizată',
          category: 'material',
          unit: 'buc',
          basePrice: 40,
          defaultQuantity: 3,
        },
      ],
      quotes: [
        {
          id: 'quote-demo-1',
          quoteNumber: 'OF-2027-001',
          createdAt: '2027-01-01T10:00:00.000Z',
          validityDays: 14,
          status: 'trimisa',
          clientName: 'Andrei Popescu',
          clientPhone: '0722 987 654',
          items: [],
          hideUnitPrices: false,
          notes: '',
          terms: '',
        },
        {
          id: 'quote-user-1',
          quoteNumber: 'OF-2027-002',
          createdAt: '2027-01-02T10:00:00.000Z',
          validityDays: 14,
          status: 'ciorna',
          clientName: 'Client Real',
          clientPhone: '0711 222 333',
          items: [],
          hideUnitPrices: false,
          notes: '',
          terms: '',
        },
      ],
    };

    const migrated = migratePersistedState(v1State, 1) as typeof v1State;
    expect(migrated.company).toEqual(DEFAULT_COMPANY_PROFILE);
    expect(migrated.catalog.map((i) => i.id)).toEqual(['cat-user-1']);
    expect(migrated.quotes.map((q) => q.id)).toEqual(['quote-user-1']);

    const customCompanyState = {
      ...v1State,
      company: {
        ...v1State.company,
        name: 'Firma Mea SRL',
      },
    };
    const migratedCustom = migratePersistedState(
      customCompanyState,
      1,
    ) as typeof v1State;
    expect(migratedCustom.company.name).toBe('Firma Mea SRL');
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
      lastSeenVersion: null,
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

    expect(useAppStore.getState().catalog).toHaveLength(1);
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
    expect(useAppStore.getState().catalog).toHaveLength(0);
    expect(useAppStore.getState().catalog.find((i) => i.id === created.id)).toBeUndefined();
  });

  it('adaugă oferte cu numerotare secvențială, schimbă statusul, duplică și șterge', () => {
    expect(getNextQuoteNumber(useAppStore.getState().quotes, 2027)).toBe('OF-2027-001');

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

    expect(added.quoteNumber).toBe('OF-2027-001');
    expect(useAppStore.getState().quotes).toHaveLength(1);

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

  it('urmărește versiunea citită din jurnalul de actualizări', () => {
    expect(APP_RELEASES.length).toBeGreaterThan(0);
    expect(LATEST_RELEASE_VERSION).toBe(APP_RELEASES[0].version);
    expect(useAppStore.getState().lastSeenVersion).toBeNull();

    useAppStore.getState().markUpdatesSeen(LATEST_RELEASE_VERSION);
    expect(useAppStore.getState().lastSeenVersion).toBe(LATEST_RELEASE_VERSION);
  });
});
