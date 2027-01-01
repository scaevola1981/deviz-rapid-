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
      <div className="flex flex-col gap-3 rounded-xl border-2 border-[#B8CAE6] bg-white/90 p-4">
        <header className="flex flex-col gap-0.5">
          <h1 id={headingId} className="font-display text-[30px] leading-[34px] text-[#00246D]">
            Catalog Materiale & Manoperă
          </h1>
          <p className="font-body text-[15px] text-[#4A5D8A]">
            {catalog.length} {catalog.length === 1 ? 'reper salvat' : 'repere salvate'} offline.
          </p>
        </header>

        <button
          type="button"
          onClick={handleOpenAdd}
          className="font-label inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl border-2 border-[#00246D] bg-[#00246D] px-4 text-[16px] text-white transition-colors hover:bg-[#1B3B8B] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3B5598]"
        >
          <Plus className="h-5 w-5" aria-hidden="true" />
          Adaugă reper
        </button>

        <search className="flex flex-col gap-3 pt-1">
          <div className="relative">
            <label htmlFor={searchId} className="visually-hidden">
              Caută în catalog
            </label>
            <Search
              className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#4A5D8A]"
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
              placeholder="Caută (ex: țeavă, priză, cablu, centrală)..."
              className="font-body min-h-11 w-full rounded-xl border-2 border-[#B8CAE6] bg-white pr-10 pl-10 text-[16px] text-[#00246D] placeholder:text-[#4A5D8A]/70 focus-visible:border-[#00246D] focus-visible:outline-none"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Șterge căutarea"
                className="absolute top-1/2 right-1 inline-flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg text-[#4A5D8A] hover:text-[#00246D]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-4 border-b border-[#B8CAE6]">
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
                  className={`font-label whitespace-nowrap border-b-2 pb-2 text-[14px] transition-colors focus-visible:outline-2 focus-visible:outline-[#3B5598] ${
                    isActive
                      ? 'border-[#00246D] text-[#00246D]'
                      : 'border-transparent text-[#4A5D8A] hover:text-[#00246D]'
                  }`}
                >
                  {option.label} <span className="font-num">{option.count}</span>
                </button>
              );
            })}
          </div>
        </search>

        {filteredItems.length === 0 ? (
          <div className="flex flex-col items-center rounded-xl border-2 border-dashed border-[#B8CAE6] bg-[#F6F9FE]/60 px-4 py-6 text-center">
            <Package className="h-9 w-9 text-[#4A5D8A]" aria-hidden="true" />
            <p className="font-title mt-2 text-[20px] text-[#00246D]">
              Niciun reper găsit
            </p>
            <p className="font-body mt-1 text-[15px] text-[#4A5D8A]">
              {query || filter !== 'toate'
                ? 'Încearcă un alt termen de căutare sau schimbă filtrul de categorie.'
                : 'Catalogul este gol. Adaugă primul material sau serviciu de manoperă.'}
            </p>
            <div className="mt-4 flex flex-wrap justify-center gap-2">
              {(query || filter !== 'toate') && (
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="font-label min-h-10 rounded-xl border-2 border-[#3B5598] bg-white px-4 text-[15px] text-[#00246D] hover:bg-[#F6F9FE]"
                >
                  Resetează căutarea
                </button>
              )}
              <button
                type="button"
                onClick={handleOpenAdd}
                className="font-label min-h-10 rounded-xl border-2 border-[#00246D] bg-[#00246D] px-4 text-[15px] text-white hover:bg-[#1B3B8B]"
              >
                + Adaugă reper
              </button>
            </div>
          </div>
        ) : (
          <ul className="divide-y divide-dashed divide-[#B8CAE6]" aria-label="Lista de repere din catalog">
            {filteredItems.map((item) => {
              const isMaterial = item.category === 'material';
              const Icon = isMaterial ? Package : Wrench;
              const qty =
                item.defaultQuantity && item.defaultQuantity > 0
                  ? item.defaultQuantity
                  : 1;

              return (
                <li
                  key={item.id}
                  className="flex items-center justify-between gap-2 py-3"
                >
                  <div className="min-w-0 flex-1 space-y-1">
                    <p className="font-title text-[18px] leading-snug text-[#00246D]">
                      {item.name}
                    </p>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-label inline-flex items-center gap-1 rounded-full border border-[#B8CAE6] bg-[#E4EBFA] px-2 py-0.5 text-[12px] text-[#1B3B8B]">
                        <Icon className="h-3 w-3" aria-hidden="true" />
                        {CATEGORY_LABELS[item.category]}
                      </span>
                      <span className="font-label font-num inline-flex items-center rounded-full border border-[#B8CAE6] bg-[#F6F9FE] px-2 py-0.5 text-[12px] text-[#00246D]">
                        {qty} {UNIT_LABELS[item.unit]}
                      </span>
                      <span className="font-body font-num text-[16px] text-[#00246D]">
                        {formatCurrency(item.basePrice)}
                        <span className="text-[#4A5D8A]">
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
                      className="inline-flex h-10 w-10 items-center justify-center rounded-lg border-2 border-[#B8CAE6] bg-white text-[#00246D] transition-colors hover:border-[#00246D]"
                    >
                      <Pencil className="h-4 w-4" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setItemToDelete(item)}
                      aria-label={`Șterge ${item.name}`}
                      className="inline-flex h-10 w-10 items-center justify-center rounded-lg border-2 border-[#B8CAE6] bg-white text-[#BA1A1A] transition-colors hover:border-[#BA1A1A] hover:bg-[#FFDAD6]/40"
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
        className="math-paper m-auto w-[calc(100%-2rem)] max-w-sm rounded-xl border-2 border-[#00246D] bg-white p-5 text-[#0F214D]"
      >
        <h1 id={deleteTitleId} className="font-display text-[28px] leading-tight text-[#00246D]">
          Ștergi reperul?
        </h1>
        <p className="font-body mt-2 text-[16px] text-[#4A5D8A]">
          Reperul{' '}
          <strong className="text-[#00246D]">{itemToDelete?.name}</strong> va fi eliminat din catalog. Ofertele existente rămân neschimbate.
        </p>
        <div className="mt-5 flex gap-2 border-t border-dashed border-[#B8CAE6] pt-4">
          <button
            type="button"
            autoFocus
            onClick={() => setItemToDelete(null)}
            className="font-label min-h-11 flex-1 rounded-xl border-2 border-[#3B5598] bg-white px-4 text-[16px] text-[#00246D] hover:bg-[#F6F9FE]"
          >
            Anulează
          </button>
          <button
            type="button"
            onClick={handleConfirmDelete}
            className="font-label min-h-11 flex-1 rounded-xl border-2 border-[#BA1A1A] bg-[#BA1A1A] px-4 text-[16px] text-white hover:bg-[#93000A]"
          >
            Șterge
          </button>
        </div>
      </dialog>
    </section>
  );
}
