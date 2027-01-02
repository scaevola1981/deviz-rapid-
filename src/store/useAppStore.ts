import { create } from 'zustand';
import { createJSONStorage, persist, type StateStorage } from 'zustand/middleware';
import {
  DEFAULT_COMPANY_PROFILE,
  DEMO_CATALOG_ITEMS,
  DEMO_QUOTES,
  LEGACY_DEMO_CATALOG_IDS,
  LEGACY_DEMO_QUOTE_IDS,
  isLegacyDemoCompany,
} from '../data/demoData';
import type { CatalogItem, CompanyProfile, Quote, QuoteStatus } from '../types';
import { generateQuoteNumber } from '../utils/calculations';
import type { TestAreaId } from '../utils/feedback';

export type AppTab = 'oferte' | 'oferta-noua' | 'catalog' | 'firma';

export interface NewQuoteInput
  extends Omit<Quote, 'id' | 'quoteNumber' | 'createdAt'> {
  quoteNumber?: string;
  createdAt?: string;
}

export interface AppState {
  company: CompanyProfile;
  catalog: CatalogItem[];
  quotes: Quote[];
  activeTab: AppTab;
  editingQuoteId: string | null;
  lastSeenVersion: string | null;
  testedAreas: TestAreaId[];
  feedbackSubmissionsCount: number;

  setActiveTab: (tab: AppTab) => void;
  startNewQuote: () => void;
  openQuoteForEdit: (quoteId: string) => void;
  markUpdatesSeen: (version: string) => void;
  recordFeedbackSubmission: (areas: TestAreaId[]) => void;
  setTestedAreas: (areas: TestAreaId[]) => void;

  updateCompany: (updates: Partial<CompanyProfile>) => void;

  addCatalogItem: (item: Omit<CatalogItem, 'id'>) => CatalogItem;
  updateCatalogItem: (id: string, updates: Partial<Omit<CatalogItem, 'id'>>) => void;
  deleteCatalogItem: (id: string) => void;

  addQuote: (input: NewQuoteInput) => Quote;
  updateQuote: (id: string, updates: Partial<Omit<Quote, 'id'>>) => void;
  updateQuoteStatus: (id: string, status: QuoteStatus) => void;
  duplicateQuote: (id: string) => Quote | null;
  deleteQuote: (id: string) => void;
}

function createMemoryStorage(): StateStorage {
  const store = new Map<string, string>();
  return {
    getItem: (name) => store.get(name) ?? null,
    setItem: (name, value) => {
      store.set(name, value);
    },
    removeItem: (name) => {
      store.delete(name);
    },
  };
}

const memoryStorageFallback = createMemoryStorage();

function getSafeStorage(): StateStorage {
  if (typeof window !== 'undefined' && window.localStorage) {
    return window.localStorage;
  }
  return memoryStorageFallback;
}

function createId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export function getNextQuoteNumber(
  quotes: Quote[],
  year: number = new Date().getFullYear(),
): string {
  const prefix = `OF-${year}-`;
  let maxSequence = 0;

  for (const quote of quotes) {
    if (quote.quoteNumber.startsWith(prefix)) {
      const suffix = quote.quoteNumber.slice(prefix.length);
      const parsed = Number.parseInt(suffix, 10);
      if (Number.isFinite(parsed) && parsed > maxSequence) {
        maxSequence = parsed;
      }
    }
  }

  return generateQuoteNumber(maxSequence + 1, year);
}

export function migratePersistedState(
  persistedState: unknown,
  version: number,
): unknown {
  if (!persistedState || typeof persistedState !== 'object') {
    return persistedState;
  }

  if (version < 2) {
    const state = persistedState as Partial<
      Pick<AppState, 'company' | 'catalog' | 'quotes'>
    >;

    return {
      ...state,
      company: isLegacyDemoCompany(state.company)
        ? DEFAULT_COMPANY_PROFILE
        : state.company ?? DEFAULT_COMPANY_PROFILE,
      catalog: Array.isArray(state.catalog)
        ? state.catalog.filter((item) => !LEGACY_DEMO_CATALOG_IDS.has(item.id))
        : [],
      quotes: Array.isArray(state.quotes)
        ? state.quotes.filter((quote) => !LEGACY_DEMO_QUOTE_IDS.has(quote.id))
        : [],
    };
  }

  return persistedState;
}

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      company: DEFAULT_COMPANY_PROFILE,
      catalog: DEMO_CATALOG_ITEMS,
      quotes: DEMO_QUOTES,
      activeTab: 'oferte',
      editingQuoteId: null,
      lastSeenVersion: null,
      testedAreas: [],
      feedbackSubmissionsCount: 0,

      setActiveTab: (tab) => set({ activeTab: tab }),

      startNewQuote: () => set({ editingQuoteId: null, activeTab: 'oferta-noua' }),

      openQuoteForEdit: (quoteId) =>
        set({ editingQuoteId: quoteId, activeTab: 'oferta-noua' }),

      markUpdatesSeen: (version) => set({ lastSeenVersion: version }),

      recordFeedbackSubmission: (areas) =>
        set((state) => ({
          testedAreas: Array.from(new Set([...state.testedAreas, ...areas])),
          feedbackSubmissionsCount: state.feedbackSubmissionsCount + 1,
        })),

      setTestedAreas: (areas) =>
        set({ testedAreas: Array.from(new Set(areas)) }),

      updateCompany: (updates) =>
        set((state) => ({
          company: { ...state.company, ...updates },
        })),

      addCatalogItem: (item) => {
        const created: CatalogItem = {
          ...item,
          id: createId('cat'),
        };
        set((state) => ({
          catalog: [created, ...state.catalog],
        }));
        return created;
      },

      updateCatalogItem: (id, updates) =>
        set((state) => ({
          catalog: state.catalog.map((item) =>
            item.id === id ? { ...item, ...updates, id } : item,
          ),
        })),

      deleteCatalogItem: (id) =>
        set((state) => ({
          catalog: state.catalog.filter((item) => item.id !== id),
        })),

      addQuote: (input) => {
        const existingQuotes = get().quotes;
        const createdAt = input.createdAt ?? new Date().toISOString();
        const year = new Date(createdAt).getFullYear();
        const quoteNumber =
          input.quoteNumber ?? getNextQuoteNumber(existingQuotes, year);

        const created: Quote = {
          ...input,
          id: createId('quote'),
          quoteNumber,
          createdAt,
          items: input.items.map((line) => ({
            ...line,
            id: line.id || createId('line'),
          })),
        };

        set((state) => ({
          quotes: [created, ...state.quotes],
        }));

        return created;
      },

      updateQuote: (id, updates) =>
        set((state) => ({
          quotes: state.quotes.map((quote) =>
            quote.id === id ? { ...quote, ...updates, id } : quote,
          ),
        })),

      updateQuoteStatus: (id, status) =>
        set((state) => ({
          quotes: state.quotes.map((quote) =>
            quote.id === id ? { ...quote, status } : quote,
          ),
        })),

      duplicateQuote: (id) => {
        const state = get();
        const source = state.quotes.find((quote) => quote.id === id);
        if (!source) {
          return null;
        }

        const now = new Date();
        const duplicated: Quote = {
          ...source,
          id: createId('quote'),
          quoteNumber: getNextQuoteNumber(state.quotes, now.getFullYear()),
          createdAt: now.toISOString(),
          status: 'ciorna',
          items: source.items.map((line) => ({
            ...line,
            id: createId('line'),
          })),
        };

        set((current) => ({
          quotes: [duplicated, ...current.quotes],
        }));

        return duplicated;
      },

      deleteQuote: (id) =>
        set((state) => ({
          quotes: state.quotes.filter((quote) => quote.id !== id),
          editingQuoteId: state.editingQuoteId === id ? null : state.editingQuoteId,
        })),
    }),
    {
      name: 'deviz-rapid-storage-v1',
      version: 2,
      migrate: migratePersistedState,
      storage: createJSONStorage(getSafeStorage),
      partialize: (state) => ({
        company: state.company,
        catalog: state.catalog,
        quotes: state.quotes,
        lastSeenVersion: state.lastSeenVersion,
        testedAreas: state.testedAreas,
        feedbackSubmissionsCount: state.feedbackSubmissionsCount,
      }),
    },
  ),
);
