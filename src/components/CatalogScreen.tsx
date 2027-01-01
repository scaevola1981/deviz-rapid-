import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { Pencil, Plus, Search, Trash2, X } from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import type { CatalogItem, ItemCategory } from '../types';
import { formatCurrency } from '../utils/calculations';
import {
  CATEGORY_LABELS,
  UNIT_LABELS,
  normalizeSearchText,
} from '../utils/labels';
import { CatalogItemModal } from './CatalogItemModal';

type CategoryFilter = 'toate' | ItemCategory;

export function CatalogScreen() {
  const catalog = useAppStore((state) => state.catalog);
  const addCatalogItem = useAppStore((state) => state.addCatalogItem);
  const updateCatalogItem = useAppStore((state) => state.updateCatalogItem);
  const deleteCatalogItem = useAppStore((state) => state.deleteCatalogItem);

  const headingId = useId();
  const searchId = useId();
  const deleteTitleId = useId();
  const deleteDialogRef = useRef<HTMLDialogElement>(null);

  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<CategoryFilter>('toate');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<CatalogItem | null>(null);
  const [itemToDelete, setItemToDelete] = useState<CatalogItem | null>(null);

  useEffect(() => {
    const dialog = deleteDialogRef.current;
    if (!dialog) return;
    if (itemToDelete && !dialog.open) {
      dialog.showModal();
    } else if (!itemToDelete && dialog.open) {
      dialog.close();
    }
  }, [itemToDelete]);

  const counts = useMemo(() => {
    let material = 0;
    let manopera = 0;
    for (const item of catalog) {
      if (item.category === 'material') material += 1;
      else manopera += 1;
    }
    return { toate: catalog.length, material, manopera };
  }, [catalog]);

  const filteredItems = useMemo(() => {
    const normalizedQuery = normalizeSearchText(query);
    return catalog.filter((item) => {
      if (filter !== 'toate' && item.category !== filter) return false;
      if (!normalizedQuery) return true;
      const haystack = normalizeSearchText(
        `${item.name} ${CATEGORY_LABELS[item.category]} ${UNIT_LABELS[item.unit]}`,
      );
      return haystack.includes(normalizedQuery);
    });
  }, [catalog, filter, query]);

  const handleOpenAdd = () => {
    setEditingItem(null);
    setIsModalOpen(true);
  };

  const handleOpenEdit = (item: CatalogItem) => {
    setEditingItem(item);
    setIsModalOpen(true);
  };

  const handleSave = (itemData: Omit<CatalogItem, 'id'>, existingId?: string) => {
    if (existingId) {
      updateCatalogItem(existingId, itemData);
    } else {
      addCatalogItem(itemData);
    }
  };

  const handleConfirmDelete = () => {
    if (itemToDelete) {
      deleteCatalogItem(itemToDelete.id);
      setItemToDelete(null);
    }
  };

  return (
    <section aria-labelledby={headingId}>
      <div className="paper-sheet rounded-lg px-5 py-6 sm:px-8 sm:py-8">
        <div className="flex items-baseline justify-between gap-4 border-b border-[#E2E8F0] pb-4">
          <div>
            <h1 id={headingId} className="text-lg font-semibold tracking-tight text-[#0F172A]">
              Catalog prețuri
            </h1>
            <p className="mt-0.5 text-xs text-[#64748B]">
              <span className="font-num">{catalog.length}</span>{' '}
              {catalog.length === 1 ? 'reper salvat' : 'repere salvate'} offline
            </p>
          </div>
          <button
            type="button"
            onClick={handleOpenAdd}
            className="inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-md bg-[#2563EB] px-3 text-xs font-semibold text-white transition-colors hover:bg-blue-700"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            Adaugă reper
          </button>
        </div>

        <search className="space-y-3 border-b border-[#E2E8F0] py-4">
          <div className="relative">
            <label htmlFor={searchId} className="visually-hidden">
              Caută în catalog
            </label>
            <Search
              className="pointer-events-none absolute top-1/2 left-0 h-4 w-4 -translate-y-1/2 text-[#94A3B8]"
              aria-hidden="true"
            />
            <input
              id={searchId}
              name="catalogSearch"
              type="search"
              autoCorrect="off"
              autoCapitalize="none"
              spellCheck={false}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Caută material sau lucrare..."
              className="min-h-10 w-full border-b border-[#E2E8F0] bg-transparent pr-8 pl-6 text-base text-[#0F172A] placeholder:text-slate-400 focus-visible:border-[#2563EB] focus-visible:outline-none sm:text-sm"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Șterge căutarea"
                className="absolute top-1/2 right-0 -translate-y-1/2 p-1.5 text-[#64748B] hover:text-[#0F172A]"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            )}
          </div>

          <div className="flex gap-4 text-xs">
            {(
              [
                { id: 'toate', label: 'Toate', count: counts.toate },
                { id: 'material', label: 'Materiale', count: counts.material },
                { id: 'manopera', label: 'Manoperă', count: counts.manopera },
              ] as const
            ).map((option) => {
              const isActive = filter === option.id;
              return (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => setFilter(option.id)}
                  aria-pressed={isActive}
                  className={`pb-1 transition-colors ${
                    isActive
                      ? 'border-b-2 border-[#0F172A] font-semibold text-[#0F172A]'
                      : 'text-[#64748B] hover:text-[#0F172A]'
                  }`}
                >
                  {option.label}{' '}
                  <span className="font-num text-[11px] text-[#94A3B8]">
                    {option.count}
                  </span>
                </button>
              );
            })}
          </div>
        </search>

        {filteredItems.length === 0 ? (
          <div className="py-12 text-center text-sm text-[#64748B]">
            <p>Niciun reper găsit.</p>
            {(query || filter !== 'toate') && (
              <button
                type="button"
                onClick={() => {
                  setQuery('');
                  setFilter('toate');
                }}
                className="mt-2 text-xs font-medium text-[#2563EB] hover:underline"
              >
                Resetează căutarea
              </button>
            )}
          </div>
        ) : (
          <ul className="divide-y divide-[#E2E8F0]" aria-label="Lista de repere din catalog">
            {filteredItems.map((item) => (
              <li
                key={item.id}
                className="flex items-center justify-between gap-3 py-3"
              >
                <div className="min-w-0 flex-1">
                  <p className="text-[14px] font-medium text-[#0F172A]">{item.name}</p>
                  <p className="text-[11px] text-[#64748B]">
                    {CATEGORY_LABELS[item.category]}
                  </p>
                </div>

                <div className="flex shrink-0 items-center gap-3">
                  <span className="font-num text-[13.5px] font-medium text-[#0F172A]">
                    {formatCurrency(item.basePrice)}
                    <span className="font-sans text-xs font-normal text-[#64748B]">
                      /{UNIT_LABELS[item.unit]}
                    </span>
                  </span>
                  <button
                    type="button"
                    onClick={() => handleOpenEdit(item)}
                    aria-label={`Editează ${item.name}`}
                    className="p-1.5 text-[#94A3B8] hover:text-[#0F172A]"
                  >
                    <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setItemToDelete(item)}
                    aria-label={`Șterge ${item.name}`}
                    className="p-1.5 text-[#94A3B8] hover:text-rose-600"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      <CatalogItemModal
        isOpen={isModalOpen}
        editingItem={editingItem}
        onClose={() => setIsModalOpen(false)}
        onSave={handleSave}
      />

      <dialog
        ref={deleteDialogRef}
        aria-labelledby={deleteTitleId}
        onClose={() => {
          if (deleteDialogRef.current) {
            deleteDialogRef.current.returnValue = '';
          }
          setItemToDelete(null);
        }}
        className="m-auto w-[calc(100%-2rem)] max-w-sm rounded-lg border border-[#E2E8F0] bg-white p-5 text-[#0F172A] shadow-xl"
      >
        <h1 id={deleteTitleId} className="text-base font-semibold text-[#0F172A]">
          Ștergi reperul?
        </h1>
        <p className="mt-2 text-sm text-[#64748B]">
          Reperul <strong className="font-semibold text-[#0F172A]">{itemToDelete?.name}</strong> va fi eliminat din catalog.
        </p>
        <div className="mt-5 flex justify-end gap-2">
          <button
            type="button"
            autoFocus
            onClick={() => setItemToDelete(null)}
            className="min-h-10 rounded-md border border-[#E2E8F0] bg-white px-4 text-xs font-medium text-[#0F172A] hover:bg-[#F8FAFC]"
          >
            Anulează
          </button>
          <button
            type="button"
            onClick={handleConfirmDelete}
            className="min-h-10 rounded-md bg-rose-600 px-4 text-xs font-semibold text-white hover:bg-rose-700"
          >
            Șterge
          </button>
        </div>
      </dialog>
    </section>
  );
}
