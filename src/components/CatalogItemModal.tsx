import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import { Package, Wrench, X } from 'lucide-react';
import type { CatalogItem, ItemCategory, MeasurementUnit } from '../types';
import { formatCurrency } from '../utils/calculations';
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
  defaultQuantity?: string;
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
  const qtyInputRef = useRef<HTMLInputElement>(null);
  const priceInputRef = useRef<HTMLInputElement>(null);
  const titleId = useId();
  const nameId = useId();
  const quantityId = useId();
  const priceId = useId();
  const priceHelpId = useId();

  const [name, setName] = useState('');
  const [category, setCategory] = useState<ItemCategory>('material');
  const [unit, setUnit] = useState<MeasurementUnit>('buc');
  const [quantityInput, setQuantityInput] = useState('1');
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
        setQuantityInput(
          String(
            editingItem.defaultQuantity && editingItem.defaultQuantity > 0
              ? editingItem.defaultQuantity
              : 1,
          ),
        );
        setPriceInput(String(editingItem.basePrice));
      } else {
        setName('');
        setCategory('material');
        setUnit('buc');
        setQuantityInput('1');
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

  const parsedPreviewQty = parseDecimalInput(quantityInput);
  const previewQty =
    Number.isFinite(parsedPreviewQty) && parsedPreviewQty > 0 ? parsedPreviewQty : 0;
  const parsedPreviewPrice = parseDecimalInput(priceInput);
  const previewPrice =
    Number.isFinite(parsedPreviewPrice) && parsedPreviewPrice >= 0
      ? parsedPreviewPrice
      : 0;
  const previewTotal = Math.round(previewQty * previewPrice * 100) / 100;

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

    const parsedQuantity = parseDecimalInput(quantityInput);
    if (!Number.isFinite(parsedQuantity) || parsedQuantity <= 0) {
      nextErrors.defaultQuantity = 'Introdu o cantitate mai mare decât 0.';
    }

    const parsedPrice = parseDecimalInput(priceInput);
    if (!Number.isFinite(parsedPrice) || parsedPrice < 0) {
      nextErrors.basePrice = 'Introdu un preț valid (0 sau mai mare).';
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      if (nextErrors.name) nameInputRef.current?.focus();
      else if (nextErrors.defaultQuantity) qtyInputRef.current?.focus();
      else if (nextErrors.basePrice) priceInputRef.current?.focus();
      return;
    }

    onSave(
      {
        name: name.trim(),
        category,
        unit,
        defaultQuantity: parsedQuantity,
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
      className="math-paper m-auto w-[calc(100%-1.5rem)] max-w-lg rounded-xl border-2 border-[#00246D] bg-[#FDFEFF] p-0 text-[#0F214D] shadow-none"
    >
      <div className="flex items-center justify-between border-b-2 border-dashed border-[#B8CAE6] bg-white/85 px-5 py-3.5">
        <h1 id={titleId} className="font-display text-[30px] leading-none font-bold text-[#00246D]">
          {editingItem ? 'Editează reper' : 'Adaugă reper nou'}
        </h1>
        <button
          type="button"
          onClick={onClose}
          aria-label="Închide"
          className="inline-flex h-10 w-10 items-center justify-center rounded-xl border-2 border-transparent text-[#4A5D8A] transition-colors hover:border-[#B8CAE6] hover:bg-[#E4EBFA] hover:text-[#00246D] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00246D]"
        >
          <X className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>

      <form onSubmit={handleSubmit} noValidate className="space-y-4 p-5">
        <div className="space-y-1.5">
          <label htmlFor={nameId} className="block text-sm font-normal text-[#00246D]">
            Denumire reper <span className="text-[#BA1A1A]" aria-hidden="true">*</span>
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
            className={`min-h-12 w-full rounded-xl border-2 px-3.5 text-base text-[#0F214D] placeholder:text-[#4A5D8A]/65 focus-visible:border-[#00246D] focus-visible:outline-none ${
              errors.name ? 'border-[#BA1A1A] bg-[#BA1A1A]/5' : 'border-[#B8CAE6] bg-white'
            }`}
          />
          {errors.name && (
            <p id={`${nameId}-error`} className="text-sm font-normal text-[#BA1A1A]">
              {errors.name}
            </p>
          )}
        </div>

        <fieldset className="space-y-2">
          <legend className="text-sm font-normal text-[#00246D]">Categorie</legend>
          <div className="grid grid-cols-2 gap-2.5">
            {(['material', 'manopera'] as const).map((cat) => {
              const isSelected = category === cat;
              const Icon = cat === 'material' ? Package : Wrench;
              return (
                <label
                  key={cat}
                  className={`flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded-xl border-2 px-3 text-sm transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-[#00246D] ${
                    isSelected
                      ? 'border-[#00246D] bg-[#E4EBFA] text-[#00246D]'
                      : 'border-[#B8CAE6] bg-white text-[#4A5D8A] hover:bg-[#F6F9FE]'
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
          <legend className="text-sm font-normal text-[#00246D]">
            Unitate de măsură
          </legend>
          <div className="grid grid-cols-5 gap-2">
            {MEASUREMENT_UNITS.map((option) => {
              const isSelected = unit === option;
              return (
                <label
                  key={option}
                  className={`flex min-h-11 cursor-pointer items-center justify-center rounded-xl border-2 px-1 text-sm transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-[#00246D] ${
                    isSelected
                      ? 'border-[#00246D] bg-[#E4EBFA] text-[#00246D]'
                      : 'border-[#B8CAE6] bg-white text-[#4A5D8A] hover:bg-[#F6F9FE]'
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

        <div className="space-y-2">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label htmlFor={quantityId} className="block text-sm font-normal text-[#00246D]">
                Cantitate ({UNIT_LABELS[unit]}) <span className="text-[#BA1A1A]" aria-hidden="true">*</span>
              </label>
              <input
                ref={qtyInputRef}
                id={quantityId}
                name="defaultQuantity"
                type="text"
                inputMode="decimal"
                required
                enterKeyHint="next"
                value={quantityInput}
                onChange={(e) => {
                  setQuantityInput(e.target.value);
                  if (errors.defaultQuantity) {
                    setErrors((prev) => ({ ...prev, defaultQuantity: undefined }));
                  }
                }}
                aria-invalid={errors.defaultQuantity ? 'true' : undefined}
                aria-describedby={errors.defaultQuantity ? `${quantityId}-error` : undefined}
                placeholder="Ex: 10"
                className={`font-num min-h-11 w-full rounded-xl border-2 px-3.5 text-base font-normal text-[#0F214D] placeholder:text-[#4A5D8A]/65 focus-visible:border-[#00246D] focus-visible:outline-none ${
                  errors.defaultQuantity
                    ? 'border-[#BA1A1A] bg-[#BA1A1A]/5'
                    : 'border-[#B8CAE6] bg-white'
                }`}
              />
              {errors.defaultQuantity && (
                <p id={`${quantityId}-error`} className="text-xs font-normal text-[#BA1A1A]">
                  {errors.defaultQuantity}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <label htmlFor={priceId} className="block text-sm font-normal text-[#00246D]">
                Preț de bază (RON) <span className="text-[#BA1A1A]" aria-hidden="true">*</span>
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
                className={`font-num min-h-11 w-full rounded-xl border-2 px-3.5 text-base font-normal text-[#0F214D] placeholder:text-[#4A5D8A]/65 focus-visible:border-[#00246D] focus-visible:outline-none ${
                  errors.basePrice
                    ? 'border-[#BA1A1A] bg-[#BA1A1A]/5'
                    : 'border-[#B8CAE6] bg-white'
                }`}
              />
              {errors.basePrice && (
                <p id={`${priceId}-error`} className="text-xs font-normal text-[#BA1A1A]">
                  {errors.basePrice}
                </p>
              )}
            </div>
          </div>

          <p id={priceHelpId} className="text-xs text-[#4A5D8A]">
            {category === 'material'
              ? 'Preț de achiziție fără adaos. Poți adăuga adaos procentual ascuns în ofertă.'
              : 'Tarif unitar de manoperă pentru oferta clientului.'}
          </p>

          <div className="flex items-center justify-between rounded-xl border-2 border-dashed border-[#B8CAE6] bg-[#F6F9FE]/90 px-3 py-2 text-xs">
            <span className="text-[#4A5D8A]">
              Total bază (<span className="font-num">{previewQty}</span> {UNIT_LABELS[unit]})
            </span>
            <span className="font-num text-sm text-[#00246D]">
              {formatCurrency(previewTotal)}
            </span>
          </div>
        </div>

        <div className="flex flex-col-reverse gap-2 border-t-2 border-dashed border-[#B8CAE6] pt-4 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={onClose}
            className="min-h-12 rounded-xl border-2 border-[#3B5598] bg-white px-5 text-sm text-[#00246D] transition-colors hover:bg-[#E4EBFA] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00246D]"
          >
            Anulează
          </button>
          <button
            type="submit"
            className="min-h-12 rounded-xl border-2 border-[#00246D] bg-[#00246D] px-5 text-sm text-white transition-colors hover:bg-[#1B3B8B] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00246D]"
          >
            {editingItem ? 'Salvează modificările' : 'Adaugă în catalog'}
          </button>
        </div>
      </form>
    </dialog>
  );
}
