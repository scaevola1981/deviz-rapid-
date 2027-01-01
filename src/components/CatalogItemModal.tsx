import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import { Package, Wrench, X } from 'lucide-react';
import type { CatalogItem, ItemCategory, MeasurementUnit } from '../types';
import {
  CATEGORY_LABELS,
  MEASUREMENT_UNITS,
  UNIT_LABELS,
  parseDecimalInput,
} from '../utils/labels';

interface CatalogItemModalProps {
  isOpen: boolean;
  editingItem: CatalogItem | null;
  onClose: () => void;
  onSave: (item: Omit<CatalogItem, 'id'>, existingId?: string) => void;
}

interface ModalErrors {
  name?: string;
  basePrice?: string;
}

export function CatalogItemModal({
  isOpen,
  editingItem,
  onClose,
  onSave,
}: CatalogItemModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const nameInputRef = useRef<HTMLInputElement>(null);
  const priceInputRef = useRef<HTMLInputElement>(null);
  const titleId = useId();
  const nameId = useId();
  const priceId = useId();
  const priceHelpId = useId();

  const [name, setName] = useState('');
  const [category, setCategory] = useState<ItemCategory>('material');
  const [unit, setUnit] = useState<MeasurementUnit>('buc');
  const [priceInput, setPriceInput] = useState('');
  const [errors, setErrors] = useState<ModalErrors>({});

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (isOpen) {
      if (editingItem) {
        setName(editingItem.name);
        setCategory(editingItem.category);
        setUnit(editingItem.unit);
        setPriceInput(String(editingItem.basePrice));
      } else {
        setName('');
        setCategory('material');
        setUnit('buc');
        setPriceInput('');
      }
      setErrors({});

      if (!dialog.open) {
        dialog.showModal();
      }
    } else if (dialog.open) {
      dialog.close();
    }
  }, [isOpen, editingItem]);

  const handleCloseEvent = () => {
    const dialog = dialogRef.current;
    if (dialog) {
      dialog.returnValue = '';
    }
    onClose();
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const nextErrors: ModalErrors = {};
    if (!name.trim()) {
      nextErrors.name = 'Introdu denumirea reperului.';
    }

    const parsedPrice = parseDecimalInput(priceInput);
    if (!Number.isFinite(parsedPrice) || parsedPrice < 0) {
      nextErrors.basePrice = 'Introdu un preț valid (0 sau mai mare).';
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      if (nextErrors.name) nameInputRef.current?.focus();
      else if (nextErrors.basePrice) priceInputRef.current?.focus();
      return;
    }

    onSave(
      {
        name: name.trim(),
        category,
        unit,
        basePrice: Math.round(parsedPrice * 100) / 100,
      },
      editingItem?.id,
    );
    onClose();
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onClose={handleCloseEvent}
      className="m-auto w-[calc(100%-1.5rem)] max-w-lg rounded-2xl border border-slate-200 bg-white p-0 text-slate-900 shadow-2xl"
    >
      <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
        <h1 id={titleId} className="text-lg font-bold text-slate-900">
          {editingItem ? 'Editează reper' : 'Adaugă reper nou'}
        </h1>
        <button
          type="button"
          onClick={onClose}
          aria-label="Închide"
          className="inline-flex h-11 w-11 items-center justify-center rounded-xl text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
        >
          <X className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>

      <form onSubmit={handleSubmit} noValidate className="space-y-4 p-5">
        <div className="space-y-1.5">
          <label htmlFor={nameId} className="block text-sm font-semibold text-slate-800">
            Denumire reper <span className="text-rose-600" aria-hidden="true">*</span>
          </label>
          <input
            ref={nameInputRef}
            id={nameId}
            name="name"
            type="text"
            autoFocus
            required
            enterKeyHint="next"
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              if (errors.name) setErrors((prev) => ({ ...prev, name: undefined }));
            }}
            aria-invalid={errors.name ? 'true' : undefined}
            aria-describedby={errors.name ? `${nameId}-error` : undefined}
            placeholder="Ex: Cablu CYY-F 3x2.5"
            className={`min-h-12 w-full rounded-xl border px-3.5 text-base text-slate-900 placeholder:text-slate-400 focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-blue-700 ${
              errors.name ? 'border-rose-500 bg-rose-50/40' : 'border-slate-300 bg-white'
            }`}
          />
          {errors.name && (
            <p id={`${nameId}-error`} className="text-sm font-medium text-rose-700">
              {errors.name}
            </p>
          )}
        </div>

        <fieldset className="space-y-2">
          <legend className="text-sm font-semibold text-slate-800">Categorie</legend>
          <div className="grid grid-cols-2 gap-2.5">
            {(['material', 'manopera'] as const).map((cat) => {
              const isSelected = category === cat;
              const Icon = cat === 'material' ? Package : Wrench;
              return (
                <label
                  key={cat}
                  className={`flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded-xl border px-3 text-sm font-semibold transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-blue-700 ${
                    isSelected
                      ? cat === 'material'
                        ? 'border-blue-700 bg-blue-50 text-blue-900'
                        : 'border-amber-600 bg-amber-50 text-amber-900'
                      : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <input
                    type="radio"
                    name="category"
                    value={cat}
                    checked={isSelected}
                    onChange={() => setCategory(cat)}
                    className="visually-hidden"
                  />
                  <Icon className="h-4 w-4" aria-hidden="true" />
                  <span>{CATEGORY_LABELS[cat]}</span>
                </label>
              );
            })}
          </div>
        </fieldset>

        <fieldset className="space-y-2">
          <legend className="text-sm font-semibold text-slate-800">
            Unitate de măsură
          </legend>
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
            {MEASUREMENT_UNITS.map((option) => {
              const isSelected = unit === option;
              return (
                <label
                  key={option}
                  className={`flex min-h-11 cursor-pointer items-center justify-center rounded-xl border px-1 text-sm font-semibold transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-blue-700 ${
                    isSelected
                      ? 'border-slate-900 bg-slate-900 text-white'
                      : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <input
                    type="radio"
                    name="unit"
                    value={option}
                    checked={isSelected}
                    onChange={() => setUnit(option)}
                    className="visually-hidden"
                  />
                  <span>{UNIT_LABELS[option]}</span>
                </label>
              );
            })}
          </div>
        </fieldset>

        <div className="space-y-1.5">
          <label htmlFor={priceId} className="block text-sm font-semibold text-slate-800">
            Preț de bază (RON) <span className="text-rose-600" aria-hidden="true">*</span>
          </label>
          <input
            ref={priceInputRef}
            id={priceId}
            name="basePrice"
            type="text"
            inputMode="decimal"
            required
            enterKeyHint="done"
            value={priceInput}
            onChange={(e) => {
              setPriceInput(e.target.value);
              if (errors.basePrice) {
                setErrors((prev) => ({ ...prev, basePrice: undefined }));
              }
            }}
            aria-invalid={errors.basePrice ? 'true' : undefined}
            aria-describedby={
              errors.basePrice ? `${priceId}-error ${priceHelpId}` : priceHelpId
            }
            placeholder="Ex: 6,50"
            className={`font-num min-h-12 w-full rounded-xl border px-3.5 text-base font-semibold text-[#0F172A] placeholder:font-normal placeholder:text-slate-400 focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-[#2563EB] ${
              errors.basePrice
                ? 'border-rose-500 bg-rose-50/40'
                : 'border-slate-300 bg-white'
            }`}
          />
          <p id={priceHelpId} className="text-xs text-slate-500">
            {category === 'material'
              ? 'Preț de achiziție fără adaos. Poți adăuga adaos procentual ascuns în ofertă.'
              : 'Tarif unitar de manoperă pentru oferta clientului.'}
          </p>
          {errors.basePrice && (
            <p id={`${priceId}-error`} className="text-sm font-medium text-rose-700">
              {errors.basePrice}
            </p>
          )}
        </div>

        <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={onClose}
            className="min-h-12 rounded-xl border border-slate-300 bg-white px-5 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
          >
            Anulează
          </button>
          <button
            type="submit"
            className="min-h-12 rounded-xl bg-[#2563EB] px-5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB]"
          >
            {editingItem ? 'Salvează modificările' : 'Adaugă în catalog'}
          </button>
        </div>
      </form>
    </dialog>
  );
}
