import { useEffect, useId, useMemo, useRef, useState, type FormEvent } from 'react';
import { Package, Wrench, X } from 'lucide-react';
import type { ItemCategory, MeasurementUnit, QuoteLineItem } from '../types';
import { calculateLineItem, formatCurrency } from '../utils/calculations';
import {
  CATEGORY_LABELS,
  MEASUREMENT_UNITS,
  UNIT_LABELS,
  parseDecimalInput,
} from '../utils/labels';

interface ManualLineModalProps {
  isOpen: boolean;
  editingLine: QuoteLineItem | null;
  defaultMaterialMarkup: number;
  onClose: () => void;
  onSave: (line: QuoteLineItem, options: { saveToCatalog: boolean; isEdit: boolean }) => void;
}

interface ModalErrors {
  name?: string;
  quantity?: string;
  baseUnitPrice?: string;
  markupPercent?: string;
}

function createLineId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `line-${crypto.randomUUID()}`;
  }
  return `line-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export function ManualLineModal({
  isOpen,
  editingLine,
  defaultMaterialMarkup,
  onClose,
  onSave,
}: ManualLineModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const nameRef = useRef<HTMLInputElement>(null);
  const qtyRef = useRef<HTMLInputElement>(null);
  const priceRef = useRef<HTMLInputElement>(null);
  const markupRef = useRef<HTMLInputElement>(null);

  const titleId = useId();
  const nameId = useId();
  const qtyId = useId();
  const priceId = useId();
  const markupId = useId();
  const saveToCatalogId = useId();

  const [name, setName] = useState('');
  const [category, setCategory] = useState<ItemCategory>('material');
  const [unit, setUnit] = useState<MeasurementUnit>('buc');
  const [quantityInput, setQuantityInput] = useState('1');
  const [priceInput, setPriceInput] = useState('');
  const [markupInput, setMarkupInput] = useState(String(defaultMaterialMarkup));
  const [saveToCatalog, setSaveToCatalog] = useState(false);
  const [errors, setErrors] = useState<ModalErrors>({});

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (isOpen) {
      if (editingLine) {
        setName(editingLine.name);
        setCategory(editingLine.category);
        setUnit(editingLine.unit);
        setQuantityInput(String(editingLine.quantity));
        setPriceInput(String(editingLine.baseUnitPrice));
        setMarkupInput(String(editingLine.markupPercent));
        setSaveToCatalog(false);
      } else {
        setName('');
        setCategory('material');
        setUnit('buc');
        setQuantityInput('1');
        setPriceInput('');
        setMarkupInput(String(defaultMaterialMarkup));
        setSaveToCatalog(false);
      }
      setErrors({});
      if (!dialog.open) {
        dialog.showModal();
      }
    } else if (dialog.open) {
      dialog.close();
    }
  }, [isOpen, editingLine, defaultMaterialMarkup]);

  const preview = useMemo(() => {
    const qty = parseDecimalInput(quantityInput);
    const price = parseDecimalInput(priceInput);
    const markup = parseDecimalInput(markupInput);

    return calculateLineItem({
      id: editingLine?.id ?? 'preview',
      name,
      category,
      unit,
      quantity: Number.isFinite(qty) && qty > 0 ? qty : 0,
      baseUnitPrice: Number.isFinite(price) && price >= 0 ? price : 0,
      markupPercent: Number.isFinite(markup) && markup >= 0 ? markup : 0,
    });
  }, [category, editingLine?.id, markupInput, name, priceInput, quantityInput, unit]);

  const handleClose = () => {
    if (dialogRef.current) {
      dialogRef.current.returnValue = '';
    }
    onClose();
  };

  const handleCategoryChange = (nextCategory: ItemCategory) => {
    setCategory(nextCategory);
    if (!editingLine) {
      setMarkupInput(
        nextCategory === 'material' ? String(defaultMaterialMarkup) : '0',
      );
    }
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const nextErrors: ModalErrors = {};
    if (!name.trim()) {
      nextErrors.name = 'Introdu denumirea liniei.';
    }

    const parsedQty = parseDecimalInput(quantityInput);
    if (!Number.isFinite(parsedQty) || parsedQty <= 0) {
      nextErrors.quantity = 'Cantitatea trebuie să fie mai mare decât 0.';
    }

    const parsedPrice = parseDecimalInput(priceInput);
    if (!Number.isFinite(parsedPrice) || parsedPrice < 0) {
      nextErrors.baseUnitPrice = 'Introdu un preț valid (0 sau mai mare).';
    }

    const parsedMarkup = markupInput.trim() === '' ? 0 : parseDecimalInput(markupInput);
    if (!Number.isFinite(parsedMarkup) || parsedMarkup < 0) {
      nextErrors.markupPercent = 'Adaosul trebuie să fie 0% sau mai mare.';
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      if (nextErrors.name) nameRef.current?.focus();
      else if (nextErrors.quantity) qtyRef.current?.focus();
      else if (nextErrors.baseUnitPrice) priceRef.current?.focus();
      else if (nextErrors.markupPercent) markupRef.current?.focus();
      return;
    }

    onSave(
      {
        id: editingLine?.id ?? createLineId(),
        name: name.trim(),
        category,
        unit,
        quantity: parsedQty,
        baseUnitPrice: Math.round(parsedPrice * 100) / 100,
        markupPercent: parsedMarkup,
      },
      {
        saveToCatalog: !editingLine && saveToCatalog,
        isEdit: Boolean(editingLine),
      },
    );
    handleClose();
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onClose={handleClose}
      className="math-paper m-auto w-[calc(100%-1.5rem)] max-w-lg rounded-xl border-2 border-[#00246D] bg-[#FDFEFF] p-0 text-[#0F214D] shadow-none"
    >
      <div className="flex max-h-[90dvh] flex-col overflow-y-auto">
        <div className="flex items-center justify-between border-b-2 border-dashed border-[#B8CAE6] bg-white/85 px-5 py-3.5">
          <h1 id={titleId} className="font-display text-[28px] leading-none font-bold text-[#00246D]">
            {editingLine ? 'Editează detalii linie' : 'Adaugă linie manuală'}
          </h1>
          <button
            type="button"
            onClick={handleClose}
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
              ref={nameRef}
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
              placeholder="Ex: Tub copex 20mm"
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
                      name="manualCategory"
                      value={cat}
                      checked={isSelected}
                      onChange={() => handleCategoryChange(cat)}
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
                      name="manualUnit"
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

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="space-y-1.5">
              <label htmlFor={qtyId} className="block text-sm font-normal text-[#00246D]">
                Cantitate ({UNIT_LABELS[unit]})
              </label>
              <input
                ref={qtyRef}
                id={qtyId}
                name="quantity"
                type="text"
                inputMode="decimal"
                required
                value={quantityInput}
                onChange={(e) => {
                  setQuantityInput(e.target.value);
                  if (errors.quantity) setErrors((prev) => ({ ...prev, quantity: undefined }));
                }}
                aria-invalid={errors.quantity ? 'true' : undefined}
                className={`font-num min-h-12 w-full rounded-xl border-2 px-3 text-base text-[#0F214D] focus-visible:border-[#00246D] focus-visible:outline-none ${
                  errors.quantity ? 'border-[#BA1A1A] bg-[#BA1A1A]/5' : 'border-[#B8CAE6] bg-white'
                }`}
              />
              {errors.quantity && (
                <p className="text-xs text-[#BA1A1A]">{errors.quantity}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <label htmlFor={priceId} className="block text-sm font-normal text-[#00246D]">
                Preț bază (RON)
              </label>
              <input
                ref={priceRef}
                id={priceId}
                name="baseUnitPrice"
                type="text"
                inputMode="decimal"
                required
                value={priceInput}
                onChange={(e) => {
                  setPriceInput(e.target.value);
                  if (errors.baseUnitPrice) {
                    setErrors((prev) => ({ ...prev, baseUnitPrice: undefined }));
                  }
                }}
                aria-invalid={errors.baseUnitPrice ? 'true' : undefined}
                placeholder="Ex: 25,00"
                className={`font-num min-h-12 w-full rounded-xl border-2 px-3 text-base text-[#0F214D] placeholder:text-[#4A5D8A]/65 focus-visible:border-[#00246D] focus-visible:outline-none ${
                  errors.baseUnitPrice
                    ? 'border-[#BA1A1A] bg-[#BA1A1A]/5'
                    : 'border-[#B8CAE6] bg-white'
                }`}
              />
              {errors.baseUnitPrice && (
                <p className="text-xs text-[#BA1A1A]">{errors.baseUnitPrice}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <label htmlFor={markupId} className="block text-sm font-normal text-[#00246D]">
                Adaos ascuns (%)
              </label>
              <input
                ref={markupRef}
                id={markupId}
                name="markupPercent"
                type="text"
                inputMode="decimal"
                value={markupInput}
                onChange={(e) => {
                  setMarkupInput(e.target.value);
                  if (errors.markupPercent) {
                    setErrors((prev) => ({ ...prev, markupPercent: undefined }));
                  }
                }}
                aria-invalid={errors.markupPercent ? 'true' : undefined}
                className={`font-num min-h-12 w-full rounded-xl border-2 px-3 text-base text-[#0F214D] focus-visible:border-[#00246D] focus-visible:outline-none ${
                  errors.markupPercent
                    ? 'border-[#BA1A1A] bg-[#BA1A1A]/5'
                    : 'border-[#B8CAE6] bg-white'
                }`}
              />
              {errors.markupPercent && (
                <p className="text-xs text-[#BA1A1A]">{errors.markupPercent}</p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2 rounded-xl border-2 border-dashed border-[#B8CAE6] bg-[#F6F9FE]/90 p-3 text-center text-xs">
            <div>
              <p className="text-[#4A5D8A]">Preț client / {UNIT_LABELS[unit]}</p>
              <p className="font-num mt-0.5 text-sm text-[#00246D]">
                {formatCurrency(preview.clientUnitPrice)}
              </p>
            </div>
            <div>
              <p className="text-[#4A5D8A]">Total linie</p>
              <p className="font-num mt-0.5 text-sm text-[#00246D]">
                {formatCurrency(preview.clientTotal)}
              </p>
            </div>
            <div>
              <p className="text-[#1E6B43]">Profit adaos</p>
              <p className="font-num mt-0.5 text-sm text-[#1E6B43]">
                +{formatCurrency(preview.markupProfit)}
              </p>
            </div>
          </div>

          {!editingLine && (
            <label
              htmlFor={saveToCatalogId}
              className="flex min-h-12 cursor-pointer items-center gap-3 rounded-xl border-2 border-[#B8CAE6] bg-white/90 px-3.5 text-sm text-[#0F214D]"
            >
              <input
                id={saveToCatalogId}
                type="checkbox"
                checked={saveToCatalog}
                onChange={(e) => setSaveToCatalog(e.target.checked)}
                className="h-5 w-5 rounded accent-[#00246D]"
              />
              <span>Salvează acest reper și în Catalog pentru oferte viitoare</span>
            </label>
          )}

          <div className="flex flex-col-reverse gap-2 border-t-2 border-dashed border-[#B8CAE6] pt-4 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={handleClose}
              className="min-h-12 rounded-xl border-2 border-[#3B5598] bg-white px-5 text-sm text-[#00246D] transition-colors hover:bg-[#E4EBFA]"
            >
              Anulează
            </button>
            <button
              type="submit"
              className="min-h-12 rounded-xl border-2 border-[#00246D] bg-[#00246D] px-5 text-sm text-white transition-colors hover:bg-[#1B3B8B]"
            >
              {editingLine ? 'Actualizează linia' : 'Adaugă linia'}
            </button>
          </div>
        </form>
      </div>
    </dialog>
  );
}
