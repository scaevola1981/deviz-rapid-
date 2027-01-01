import { useEffect, useId, useMemo, useRef, useState } from 'react';
import {
  Package,
  Pencil,
  Plus,
  Search,
  Trash2,
  Wrench,
  X,
} from 'lucide-react';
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

  const handleResetFilters = () => {
    setQuery('');
    setFilter('toate');
  };

  return (
    <section aria-labelledby={headingId} className="space-y-4">
      <div className="rounded-lg border border-[#E2E8F0] bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
        <div className="flex flex-col gap-3 border-b border-[#E2E8F0] p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
          <div>
            <h1 id={headingId} className="text-lg font-bold tracking-tight text-[#0F172A]">
              Catalog Materiale & Manoperă
            </h1>
            <p className="text-sm text-[#64748B]">
              <span className="font-num">{catalog.length}</span>{' '}
              {catalog.length === 1 ? 'reper salvat' : 'repere salvate'} offline.
            </p>
          </div>

          <button
            type="button"
            onClick={handleOpenAdd}
            className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-md bg-[#2563EB] px-4 text-sm font-semibold text-white transition-colors hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB]"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Adaugă reper
          </button>
        </div>

        <search className="space-y-3 border-b border-[#E2E8F0] p-4 sm:px-5">
          <div className="space-y-1.5">
            <label htmlFor={searchId} className="visually-hidden">
              Caută în catalog
            </label>
            <div className="relative">
              <Search
                className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#64748B]"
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
                placeholder="Caută (ex: teava, priza, cablu, centrala)..."
                className="min-h-11 w-full rounded-[6px] border border-[#CBD5E1] bg-white pr-10 pl-10 text-base text-[#0F172A] placeholder:text-[#94A3B8] focus-visible:border-[#2563EB] focus-visible:outline-none sm:text-sm"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  aria-label="Șterge căutarea"
                  className="absolute top-1/2 right-1 inline-flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-md text-[#64748B] hover:bg-[#F1F5F9] hover:text-[#0F172A] focus-visible:outline-2 focus-visible:outline-[#2563EB]"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              )}
            </div>
          </div>

          <div className="flex gap-5 pt-1">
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
                  className={`inline-flex items-center gap-1.5 border-b-2 pb-1.5 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB] ${
                    isActive
                      ? 'border-[#2563EB] font-semibold text-[#0F172A]'
                      : 'border-transparent font-medium text-[#64748B] hover:text-[#0F172A]'
                  }`}
                >
                  <span>{option.label}</span>
                  <span className="font-num text-xs text-[#64748B]">
                    {option.count}
                  </span>
                </button>
              );
            })}
          </div>
        </search>

        {filteredItems.length === 0 ? (
          <div className="p-8 text-center">
            <Package className="mx-auto h-9 w-9 text-[#94A3B8]" aria-hidden="true" />
            <p className="mt-3 text-base font-semibold text-[#0F172A]">
              Niciun reper găsit
            </p>
            <p className="mt-1 text-sm text-[#64748B]">
              {query || filter !== 'toate'
                ? 'Încearcă un alt termen de căutare sau schimbă filtrul de categorie.'
                : 'Catalogul este gol. Adaugă primul material sau serviciu de manoperă.'}
            </p>
            <div className="mt-4 flex flex-wrap justify-center gap-2">
              {(query || filter !== 'toate') && (
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="min-h-10 rounded-md border border-[#E2E8F0] bg-white px-4 text-sm font-medium text-[#0F172A] hover:bg-[#F8FAFC]"
                >
                  Resetează căutarea
                </button>
              )}
              <button
                type="button"
                onClick={handleOpenAdd}
                className="min-h-10 rounded-md bg-[#2563EB] px-4 text-sm font-semibold text-white hover:bg-blue-700"
              >
                + Adaugă reper
              </button>
            </div>
          </div>
        ) : (
          <ul className="divide-y divide-[#E2E8F0]" aria-label="Lista de repere din catalog">
            {filteredItems.map((item) => {
              const isMaterial = item.category === 'material';
              const Icon = isMaterial ? Package : Wrench;

              return (
                <li
                  key={item.id}
                  className="flex items-center justify-between gap-3 px-4 py-3.5 sm:px-5"
                >
                  <div className="min-w-0 flex-1 space-y-1">
                    <p className="text-sm font-semibold leading-snug text-[#0F172A]">
                      {item.name}
                    </p>
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="inline-flex items-center gap-1 rounded-full border border-[#E2E8F0] bg-[#F1F5F9] px-2 py-0.5 text-[11px] font-medium text-[#475569]">
                        <Icon className="h-3 w-3" aria-hidden="true" />
                        {CATEGORY_LABELS[item.category]}
                      </span>
                      <span className="font-num text-sm font-semibold text-[#0F172A]">
                        {formatCurrency(item.basePrice)}
                        <span className="font-sans text-xs font-normal text-[#64748B]">
                          {' '}
                          / {UNIT_LABELS[item.unit]}
                        </span>
                      </span>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleOpenEdit(item)}
                      aria-label={`Editează ${item.name}`}
                      className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-[#E2E8F0] bg-white text-[#64748B] transition-colors hover:bg-[#F8FAFC] hover:text-[#0F172A] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB]"
                    >
                      <Pencil className="h-4 w-4" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setItemToDelete(item)}
                      aria-label={`Șterge ${item.name}`}
                      className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-[#E2E8F0] bg-white text-[#64748B] transition-colors hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-700"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </li>
              );
            })}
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
        className="m-auto w-[calc(100%-2rem)] max-w-sm rounded-lg border border-[#E2E8F0] bg-white p-5 text-[#0F172A] shadow-lg"
      >
        <h1 id={deleteTitleId} className="text-base font-bold text-[#0F172A]">
          Ștergi reperul?
        </h1>
        <p className="mt-2 text-sm text-[#64748B]">
          Reperul{' '}
          <strong className="font-semibold text-[#0F172A]">
            {itemToDelete?.name}
          </strong>{' '}
          va fi eliminat din catalog. Ofertele existente rămân neschimbate.
        </p>
        <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button
            type="button"
            autoFocus
            onClick={() => setItemToDelete(null)}
            className="min-h-10 rounded-md border border-[#E2E8F0] bg-white px-4 text-sm font-medium text-[#0F172A] hover:bg-[#F8FAFC] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB]"
          >
            Anulează
          </button>
          <button
            type="button"
            onClick={handleConfirmDelete}
            className="min-h-10 rounded-md bg-rose-600 px-4 text-sm font-semibold text-white hover:bg-rose-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-700"
          >
            Șterge reperul
          </button>
        </div>
      </dialog>
    </section>
  );
}
