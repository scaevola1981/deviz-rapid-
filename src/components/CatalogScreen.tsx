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
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 id={headingId} className="text-xl font-bold tracking-tight text-slate-900">
            Catalog Materiale & Manoperă
          </h1>
          <p className="text-sm text-slate-600">
            {catalog.length} {catalog.length === 1 ? 'reper salvat' : 'repere salvate'} offline.
          </p>
        </div>

        <button
          type="button"
          onClick={handleOpenAdd}
          className="inline-flex min-h-12 shrink-0 items-center justify-center gap-2 rounded-xl bg-blue-700 px-4 text-sm font-bold text-white shadow-sm transition-colors hover:bg-blue-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
        >
          <Plus className="h-5 w-5" aria-hidden="true" />
          Adaugă reper
        </button>
      </div>

      <search className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="space-y-1.5">
          <label htmlFor={searchId} className="visually-hidden">
            Caută în catalog
          </label>
          <div className="relative">
            <Search
              className="pointer-events-none absolute top-1/2 left-3.5 h-5 w-5 -translate-y-1/2 text-slate-400"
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
              className="min-h-12 w-full rounded-xl border border-slate-300 bg-slate-50 pr-12 pl-11 text-base text-slate-900 placeholder:text-slate-400 focus-visible:bg-white focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-blue-700"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Șterge căutarea"
                className="absolute top-1/2 right-1.5 inline-flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-200 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-blue-700"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2">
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
                className={`flex min-h-11 items-center justify-center gap-1.5 rounded-xl border px-2 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 ${
                  isActive
                    ? 'border-slate-900 bg-slate-900 text-white'
                    : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                }`}
              >
                <span>{option.label}</span>
                <span
                  className={`rounded-full px-1.5 py-0.5 text-xs font-bold leading-none ${
                    isActive
                      ? 'bg-white/20 text-white'
                      : 'bg-slate-200 text-slate-700'
                  }`}
                >
                  {option.count}
                </span>
              </button>
            );
          })}
        </div>
      </search>

      {filteredItems.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center shadow-sm">
          <Package className="mx-auto h-10 w-10 text-slate-400" aria-hidden="true" />
          <p className="mt-3 text-base font-bold text-slate-900">
            Niciun reper găsit
          </p>
          <p className="mt-1 text-sm text-slate-600">
            {query || filter !== 'toate'
              ? 'Încearcă un alt termen de căutare sau schimbă filtrul de categorie.'
              : 'Catalogul este gol. Adaugă primul material sau serviciu de manoperă.'}
          </p>
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            {(query || filter !== 'toate') && (
              <button
                type="button"
                onClick={handleResetFilters}
                className="min-h-11 rounded-xl border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                Resetează căutarea
              </button>
            )}
            <button
              type="button"
              onClick={handleOpenAdd}
              className="min-h-11 rounded-xl bg-blue-700 px-4 text-sm font-bold text-white hover:bg-blue-800"
            >
              + Adaugă reper
            </button>
          </div>
        </div>
      ) : (
        <ul className="space-y-2.5" aria-label="Lista de repere din catalog">
          {filteredItems.map((item) => {
            const isMaterial = item.category === 'material';
            const Icon = isMaterial ? Package : Wrench;

            return (
              <li
                key={item.id}
                className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm"
              >
                <div className="min-w-0 flex-1 space-y-1.5">
                  <p className="text-base font-semibold leading-snug text-slate-900">
                    {item.name}
                  </p>
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                        isMaterial
                          ? 'border-blue-200 bg-blue-50 text-blue-800'
                          : 'border-amber-200 bg-amber-50 text-amber-800'
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                      {CATEGORY_LABELS[item.category]}
                    </span>
                    <span className="text-sm font-bold text-slate-900">
                      {formatCurrency(item.basePrice)}
                      <span className="font-normal text-slate-500">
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
                    className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-700 transition-colors hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
                  >
                    <Pencil className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setItemToDelete(item)}
                    aria-label={`Șterge ${item.name}`}
                    className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-rose-200 bg-rose-50 text-rose-700 transition-colors hover:bg-rose-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-700"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}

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
        className="m-auto w-[calc(100%-2rem)] max-w-sm rounded-2xl border border-slate-200 bg-white p-5 text-slate-900 shadow-2xl"
      >
        <h1 id={deleteTitleId} className="text-lg font-bold text-slate-900">
          Ștergi reperul?
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          Reperul{' '}
          <strong className="font-semibold text-slate-900">
            {itemToDelete?.name}
          </strong>{' '}
          va fi eliminat din catalog. Ofertele existente rămân neschimbate.
        </p>
        <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button
            type="button"
            autoFocus
            onClick={() => setItemToDelete(null)}
            className="min-h-12 rounded-xl border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
          >
            Anulează
          </button>
          <button
            type="button"
            onClick={handleConfirmDelete}
            className="min-h-12 rounded-xl bg-rose-600 px-4 text-sm font-bold text-white hover:bg-rose-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-700"
          >
            Șterge reperul
          </button>
        </div>
      </dialog>
    </section>
  );
}
