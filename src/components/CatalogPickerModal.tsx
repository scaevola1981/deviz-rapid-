import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { Check, Package, Plus, Search, Wrench, X } from 'lucide-react';
import type { CatalogItem, ItemCategory } from '../types';
import { formatCurrency } from '../utils/calculations';
import { CATEGORY_LABELS, UNIT_LABELS, normalizeSearchText } from '../utils/labels';

type PickerFilter = 'toate' | ItemCategory;

interface CatalogPickerModalProps {
  isOpen: boolean;
  initialCategory?: PickerFilter;
  catalog: CatalogItem[];
  defaultMaterialMarkup: number;
  onClose: () => void;
  onAddFromCatalog: (item: CatalogItem) => void;
}

export function CatalogPickerModal({
  isOpen,
  initialCategory = 'toate',
  catalog,
  defaultMaterialMarkup,
  onClose,
  onAddFromCatalog,
}: CatalogPickerModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const searchId = useId();

  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<PickerFilter>('toate');
  const [addedCounts, setAddedCounts] = useState<Record<string, number>>({});

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (isOpen) {
      setQuery('');
      setFilter(initialCategory);
      setAddedCounts({});
      if (!dialog.open) {
        dialog.showModal();
      }
    } else if (dialog.open) {
      dialog.close();
    }
  }, [isOpen, initialCategory]);

  const totalAddedInSession = useMemo(
    () => Object.values(addedCounts).reduce((sum, count) => sum + count, 0),
    [addedCounts],
  );

  const filteredItems = useMemo(() => {
    const normalizedQuery = normalizeSearchText(query);
    return catalog.filter((item) => {
      if (filter !== 'toate' && item.category !== filter) {
        return false;
      }
      if (!normalizedQuery) {
        return true;
      }
      const haystack = normalizeSearchText(
        `${item.name} ${CATEGORY_LABELS[item.category]} ${UNIT_LABELS[item.unit]}`,
      );
      return haystack.includes(normalizedQuery);
    });
  }, [catalog, filter, query]);

  const handleClose = () => {
    if (dialogRef.current) {
      dialogRef.current.returnValue = '';
    }
    onClose();
  };

  const handleAdd = (item: CatalogItem) => {
    onAddFromCatalog(item);
    setAddedCounts((prev) => ({
      ...prev,
      [item.id]: (prev[item.id] ?? 0) + 1,
    }));
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onClose={handleClose}
      className="m-auto w-[calc(100%-1rem)] max-w-lg rounded-2xl border border-slate-200 bg-white p-0 text-slate-900 shadow-2xl"
    >
      <div className="flex max-h-[85dvh] flex-col">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div>
            <h1 id={titleId} className="text-lg font-bold text-slate-900">
              Adaugă din Catalog
            </h1>
            <p className="text-xs text-slate-600">
              Materialele primesc implicit +{defaultMaterialMarkup}% adaos; manopera 0%.
            </p>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Închide"
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <search className="space-y-3 border-b border-slate-100 px-5 py-3">
          <div className="relative">
            <label htmlFor={searchId} className="visually-hidden">
              Caută reper în catalog
            </label>
            <Search
              className="pointer-events-none absolute top-1/2 left-3.5 h-5 w-5 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              id={searchId}
              name="pickerSearch"
              type="search"
              autoFocus
              autoCorrect="off"
              autoCapitalize="none"
              spellCheck={false}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Caută (ex: cablu, priza, teava)..."
              className="min-h-12 w-full rounded-xl border border-slate-300 bg-slate-50 pr-12 pl-11 text-base text-slate-900 placeholder:text-slate-400 focus-visible:bg-white focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-blue-700"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Șterge căutarea"
                className="absolute top-1/2 right-1.5 inline-flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-200 hover:text-slate-900"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
          </div>

          <div className="grid grid-cols-3 gap-2">
            {(
              [
                { id: 'toate', label: 'Toate' },
                { id: 'material', label: 'Materiale' },
                { id: 'manopera', label: 'Manoperă' },
              ] as const
            ).map((option) => {
              const isActive = filter === option.id;
              return (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => setFilter(option.id)}
                  aria-pressed={isActive}
                  className={`min-h-10 rounded-xl border px-2 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 ${
                    isActive
                      ? 'border-slate-900 bg-slate-900 text-white'
                      : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  {option.label}
                </button>
              );
            })}
          </div>
        </search>

        <div className="flex-1 overflow-y-auto px-5 py-3">
          {filteredItems.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 p-6 text-center text-sm text-slate-600">
              Niciun reper găsit pentru căutarea curentă.
            </div>
          ) : (
            <ul className="space-y-2">
              {filteredItems.map((item) => {
                const isMaterial = item.category === 'material';
                const Icon = isMaterial ? Package : Wrench;
                const countAdded = addedCounts[item.id] ?? 0;

                return (
                  <li
                    key={item.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-3"
                  >
                    <div className="min-w-0 flex-1 space-y-1">
                      <p className="text-sm font-semibold leading-snug text-slate-900">
                        {item.name}
                      </p>
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold ${
                            isMaterial
                              ? 'border-blue-200 bg-blue-50 text-blue-800'
                              : 'border-amber-200 bg-amber-50 text-amber-800'
                          }`}
                        >
                          <Icon className="h-3 w-3" aria-hidden="true" />
                          {CATEGORY_LABELS[item.category]}
                        </span>
                        <span className="font-num text-xs font-semibold text-[#0F172A]">
                          {formatCurrency(item.basePrice)} / {UNIT_LABELS[item.unit]}
                        </span>
                        {countAdded > 0 && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-bold text-emerald-800">
                            <Check className="h-3 w-3" aria-hidden="true" />
                            Adăugat ×{countAdded}
                          </span>
                        )}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleAdd(item)}
                      className="inline-flex min-h-10 shrink-0 items-center justify-center gap-1 rounded-lg bg-[#2563EB] px-3 text-xs font-semibold text-white transition-colors hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB]"
                    >
                      <Plus className="h-4 w-4" aria-hidden="true" />
                      Adaugă
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <div className="flex items-center justify-between gap-3 border-t border-slate-200 bg-slate-50 px-5 py-3.5">
          <p className="text-sm font-medium text-slate-700" aria-live="polite">
            {totalAddedInSession === 0
              ? 'Selectează unul sau mai multe repere.'
              : `${totalAddedInSession} ${totalAddedInSession === 1 ? 'reper adăugat' : 'repere adăugate'} în ofertă.`}
          </p>
          <button
            type="button"
            onClick={handleClose}
            className="min-h-12 shrink-0 rounded-xl bg-slate-900 px-6 text-sm font-bold text-white transition-colors hover:bg-slate-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
          >
            Gata
          </button>
        </div>
      </div>
    </dialog>
  );
}
