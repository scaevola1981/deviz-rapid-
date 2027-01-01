import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { Check, Package, Plus, Search, Wrench, X } from 'lucide-react';
import type { CatalogItem, ItemCategory } from '../types';
import { formatCurrency } from '../utils/calculations';
import { CATEGORY_LABELS, UNIT_LABELS, normalizeSearchText } from '../utils/labels';

type PickerFilter = 'toate' | ItemCategory;

interface CatalogPickerModalProps {
  isOpen: boolean;
  catalog: CatalogItem[];
  defaultMaterialMarkup: number;
  onClose: () => void;
  onAddFromCatalog: (item: CatalogItem) => void;
}

export function CatalogPickerModal({
  isOpen,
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
      setFilter('toate');
      setAddedCounts({});
      if (!dialog.open) {
        dialog.showModal();
      }
    } else if (dialog.open) {
      dialog.close();
    }
  }, [isOpen]);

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
      className="math-paper m-auto w-[calc(100%-1rem)] max-w-lg rounded-xl border-2 border-[#00246D] bg-[#FDFEFF] p-0 text-[#0F214D] shadow-none"
    >
      <div className="flex max-h-[85dvh] flex-col">
        <div className="flex items-center justify-between border-b-2 border-dashed border-[#B8CAE6] bg-white/85 px-5 py-3.5">
          <div>
            <h1 id={titleId} className="font-display text-[28px] leading-none font-bold text-[#00246D]">
              Adaugă din Catalog
            </h1>
            <p className="mt-1 text-xs text-[#4A5D8A]">
              Materialele primesc implicit +{defaultMaterialMarkup}% adaos; manopera 0%.
            </p>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Închide"
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border-2 border-transparent text-[#4A5D8A] transition-colors hover:border-[#B8CAE6] hover:bg-[#E4EBFA] hover:text-[#00246D] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00246D]"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <search className="space-y-3 border-b-2 border-dashed border-[#B8CAE6] bg-white/80 px-5 py-3">
          <div className="relative">
            <label htmlFor={searchId} className="visually-hidden">
              Caută reper în catalog
            </label>
            <Search
              className="pointer-events-none absolute top-1/2 left-3.5 h-5 w-5 -translate-y-1/2 text-[#4A5D8A]"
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
              className="min-h-12 w-full rounded-xl border-2 border-[#B8CAE6] bg-white pr-12 pl-11 text-base text-[#0F214D] placeholder:text-[#4A5D8A]/65 focus-visible:border-[#00246D] focus-visible:outline-none"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Șterge căutarea"
                className="absolute top-1/2 right-1.5 inline-flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-lg text-[#4A5D8A] hover:bg-[#E4EBFA] hover:text-[#00246D]"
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
                  className={`min-h-10 rounded-xl border-2 px-2 text-xs transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00246D] ${
                    isActive
                      ? 'border-[#00246D] bg-[#E4EBFA] text-[#00246D]'
                      : 'border-[#B8CAE6] bg-white text-[#4A5D8A] hover:bg-[#F6F9FE]'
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
            <div className="rounded-xl border-2 border-dashed border-[#B8CAE6] bg-white/80 p-6 text-center text-sm text-[#4A5D8A]">
              Niciun reper găsit pentru căutarea curentă.
            </div>
          ) : (
            <ul className="space-y-2.5">
              {filteredItems.map((item) => {
                const isMaterial = item.category === 'material';
                const Icon = isMaterial ? Package : Wrench;
                const countAdded = addedCounts[item.id] ?? 0;
                const qty =
                  item.defaultQuantity && item.defaultQuantity > 0
                    ? item.defaultQuantity
                    : 1;

                return (
                  <li
                    key={item.id}
                    className="flex items-center justify-between gap-3 rounded-xl border-2 border-[#B8CAE6] bg-white/95 p-3"
                  >
                    <div className="min-w-0 flex-1 space-y-1">
                      <p className="text-sm leading-snug text-[#0F214D]">
                        {item.name}
                      </p>
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`inline-flex items-center gap-1 rounded-lg border px-2 py-0.5 text-[11px] ${
                            isMaterial
                              ? 'border-[#3B5598]/40 bg-[#E4EBFA] text-[#00246D]'
                              : 'border-[#B8CAE6] bg-[#F6F9FE] text-[#4A5D8A]'
                          }`}
                        >
                          <Icon className="h-3 w-3" aria-hidden="true" />
                          {CATEGORY_LABELS[item.category]}
                        </span>
                        <span className="font-label font-num inline-flex items-center rounded-full border border-[#B8CAE6] bg-[#F6F9FE] px-2 py-0.5 text-[12px] text-[#00246D]">
                          {qty} {UNIT_LABELS[item.unit]}
                        </span>
                        <span className="font-num text-xs text-[#00246D]">
                          {formatCurrency(item.basePrice)} / {UNIT_LABELS[item.unit]}
                        </span>
                        {countAdded > 0 && (
                          <span className="inline-flex items-center gap-1 rounded-lg border border-[#1E6B43]/40 bg-[#F6F9FE] px-2 py-0.5 text-[11px] text-[#1E6B43]">
                            <Check className="h-3 w-3" aria-hidden="true" />
                            Adăugat ×{countAdded}
                          </span>
                        )}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleAdd(item)}
                      className="inline-flex min-h-10 shrink-0 items-center justify-center gap-1 rounded-xl border-2 border-[#00246D] bg-[#00246D] px-3.5 text-sm text-white transition-colors hover:bg-[#1B3B8B] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00246D]"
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

        <div className="flex items-center justify-between gap-3 border-t-2 border-dashed border-[#B8CAE6] bg-white/90 px-5 py-3.5">
          <p className="text-sm text-[#4A5D8A]" aria-live="polite">
            {totalAddedInSession === 0
              ? 'Selectează unul sau mai multe repere.'
              : `${totalAddedInSession} ${totalAddedInSession === 1 ? 'reper adăugat' : 'repere adăugate'} în ofertă.`}
          </p>
          <button
            type="button"
            onClick={handleClose}
            className="min-h-11 shrink-0 rounded-xl border-2 border-[#00246D] bg-[#00246D] px-6 text-sm text-white transition-colors hover:bg-[#1B3B8B] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00246D]"
          >
            Gata
          </button>
        </div>
      </div>
    </dialog>
  );
}
