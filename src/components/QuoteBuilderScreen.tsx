import { useEffect, useId, useMemo, useRef, useState, type FormEvent } from 'react';
import { Eye, Lock, Plus, X } from 'lucide-react';
import { getNextQuoteNumber, useAppStore } from '../store/useAppStore';
import type {
  CatalogItem,
  ItemCategory,
  MeasurementUnit,
  Quote,
  QuoteLineItem,
  QuoteStatus,
} from '../types';
import {
  calculateLineItem,
  calculateQuoteTotals,
  formatCurrency,
} from '../utils/calculations';
import {
  MEASUREMENT_UNITS,
  STATUS_LABELS,
  UNIT_LABELS,
  parseDecimalInput,
} from '../utils/labels';
import {
  applyGlobalMaterialMarkup,
  createLineItemFromCatalog,
} from '../utils/quoteHelpers';
import { CatalogPickerModal } from './CatalogPickerModal';
import { QuotePreviewModal } from './QuotePreviewModal';

const VALIDITY_SHORTCUTS = [7, 14, 30] as const;
const MARKUP_SHORTCUTS = [0, 10, 15, 20, 30] as const;
const QUOTE_STATUSES: QuoteStatus[] = ['ciorna', 'trimisa', 'acceptata', 'refuzata'];

function formatDateRo(date: Date): string {
  const day = String(date.getDate()).padStart(2, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const year = date.getFullYear();
  return `${day}.${month}.${year}`;
}

function createLineId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `line-${crypto.randomUUID()}`;
  }
  return `line-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

interface InlineDecimalCellProps {
  ariaLabel: string;
  value: number;
  onChange: (nextValue: number) => void;
  placeholder?: string;
}

function InlineDecimalCell({
  ariaLabel,
  value,
  onChange,
  placeholder = '0',
}: InlineDecimalCellProps) {
  const [text, setText] = useState(value === 0 ? '' : String(value));
  const [isFocused, setIsFocused] = useState(false);

  useEffect(() => {
    if (!isFocused) {
      setText(value === 0 ? '' : String(value));
    }
  }, [value, isFocused]);

  return (
    <input
      type="text"
      inputMode="decimal"
      aria-label={ariaLabel}
      value={text}
      placeholder={placeholder}
      onFocus={() => setIsFocused(true)}
      onBlur={() => {
        setIsFocused(false);
        if (text.trim() === '') {
          onChange(0);
          setText('');
          return;
        }
        const parsed = parseDecimalInput(text);
        if (!Number.isFinite(parsed) || parsed < 0) {
          setText(value === 0 ? '' : String(value));
        } else {
          setText(parsed === 0 ? '' : String(parsed));
          onChange(parsed);
        }
      }}
      onChange={(e) => {
        const raw = e.target.value;
        setText(raw);
        if (raw.trim() === '') {
          onChange(0);
          return;
        }
        const parsed = parseDecimalInput(raw);
        if (Number.isFinite(parsed) && parsed >= 0) {
          onChange(parsed);
        }
      }}
      className="font-num min-h-9 w-full rounded bg-transparent px-1.5 text-right text-base text-[#0F172A] placeholder:text-slate-300 hover:bg-[#F8FAFC] focus-visible:bg-[#F8FAFC] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#2563EB] sm:text-[13px]"
    />
  );
}

interface QuoteBuilderScreenProps {
  onQuoteSaved: (
    quote: Quote,
    isEdit: boolean,
    options?: { openPdf?: boolean },
  ) => void;
}

interface FormErrors {
  clientName?: string;
  clientPhone?: string;
  items?: string;
}

export function QuoteBuilderScreen({ onQuoteSaved }: QuoteBuilderScreenProps) {
  const editingQuoteId = useAppStore((state) => state.editingQuoteId);
  const quotes = useAppStore((state) => state.quotes);
  const company = useAppStore((state) => state.company);
  const catalog = useAppStore((state) => state.catalog);
  const updateCompany = useAppStore((state) => state.updateCompany);
  const addQuote = useAppStore((state) => state.addQuote);
  const updateQuote = useAppStore((state) => state.updateQuote);
  const startNewQuote = useAppStore((state) => state.startNewQuote);

  const editingQuote = useMemo(
    () => (editingQuoteId ? quotes.find((q) => q.id === editingQuoteId) ?? null : null),
    [editingQuoteId, quotes],
  );

  const previewQuoteNumber = useMemo(
    () => editingQuote?.quoteNumber ?? getNextQuoteNumber(quotes),
    [editingQuote, quotes],
  );

  const issuedDate = useMemo(() => {
    const d = editingQuote ? new Date(editingQuote.createdAt) : new Date();
    return Number.isNaN(d.getTime()) ? new Date() : d;
  }, [editingQuote]);

  const headingId = useId();
  const distributeSwitchId = useId();
  const clientNameRef = useRef<HTMLInputElement>(null);
  const clientPhoneRef = useRef<HTMLInputElement>(null);
  const itemsSectionRef = useRef<HTMLDivElement>(null);
  const openPdfAfterSaveRef = useRef(false);

  const [clientName, setClientName] = useState(editingQuote?.clientName ?? '');
  const [clientPhone, setClientPhone] = useState(editingQuote?.clientPhone ?? '');
  const [clientAddress, setClientAddress] = useState(editingQuote?.clientAddress ?? '');
  const [validityDays, setValidityDays] = useState<number>(
    editingQuote?.validityDays ?? company.defaultValidityDays ?? 14,
  );
  const [status, setStatus] = useState<QuoteStatus>(editingQuote?.status ?? 'ciorna');
  const [items, setItems] = useState<QuoteLineItem[]>(() =>
    editingQuote ? editingQuote.items.map((line) => ({ ...line })) : [],
  );
  const [hideUnitPrices, setHideUnitPrices] = useState(
    editingQuote?.hideUnitPrices ?? false,
  );
  const [terms, setTerms] = useState(editingQuote?.terms ?? company.defaultTerms);
  const [notes, setNotes] = useState(editingQuote?.notes ?? '');

  const [markupPercent, setMarkupPercent] = useState<number>(() => {
    const firstMaterial = editingQuote?.items.find((i) => i.category === 'material');
    return firstMaterial?.markupPercent ?? 20;
  });
  const [markupInputText, setMarkupInputText] = useState<string>(() => {
    const firstMaterial = editingQuote?.items.find((i) => i.category === 'material');
    return String(firstMaterial?.markupPercent ?? 20);
  });

  const [pickerCategory, setPickerCategory] = useState<ItemCategory | null>(null);
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const [errors, setErrors] = useState<FormErrors>({});

  const validUntilFormatted = useMemo(() => {
    const expires = new Date(issuedDate.getTime());
    expires.setDate(expires.getDate() + Math.max(0, validityDays));
    return formatDateRo(expires);
  }, [issuedDate, validityDays]);

  const issuedDateFormatted = useMemo(() => formatDateRo(issuedDate), [issuedDate]);

  const totals = useMemo(
    () =>
      calculateQuoteTotals(items, {
        isVatPayer: company.isVatPayer,
        vatRate: company.vatRate,
      }),
    [items, company.isVatPayer, company.vatRate],
  );

  const materialLines = useMemo(
    () => items.filter((item) => item.category === 'material'),
    [items],
  );

  const laborLines = useMemo(
    () => items.filter((item) => item.category === 'manopera'),
    [items],
  );

  const materialBaseCost = useMemo(() => {
    let sum = 0;
    for (const calc of totals.items) {
      if (calc.category === 'material') sum += calc.baseTotal;
    }
    return sum;
  }, [totals.items]);

  const materialProfit = useMemo(() => {
    let sum = 0;
    for (const calc of totals.items) {
      if (calc.category === 'material') sum += calc.markupProfit;
    }
    return sum;
  }, [totals.items]);

  const applyMarkupLive = (nextPercent: number) => {
    const safe = Number.isFinite(nextPercent) && nextPercent >= 0 ? nextPercent : 0;
    setMarkupPercent(safe);
    setMarkupInputText(String(safe));
    setItems((prev) => applyGlobalMaterialMarkup(prev, safe));
  };

  const handleAddEmptyRow = (category: ItemCategory) => {
    const newLine: QuoteLineItem = {
      id: createLineId(),
      name: '',
      category,
      unit: category === 'material' ? 'buc' : 'ora',
      quantity: 1,
      baseUnitPrice: 0,
      markupPercent: category === 'material' ? markupPercent : 0,
    };
    setItems((prev) => [...prev, newLine]);
    if (errors.items) setErrors((prev) => ({ ...prev, items: undefined }));
  };

  const handleAddFromCatalog = (catalogItem: CatalogItem) => {
    const newLine = createLineItemFromCatalog(catalogItem, markupPercent);
    setItems((prev) => [...prev, newLine]);
    if (errors.items) setErrors((prev) => ({ ...prev, items: undefined }));
  };

  const handleLinePatch = (lineId: string, patch: Partial<QuoteLineItem>) => {
    setItems((prev) =>
      prev.map((line) => (line.id === lineId ? { ...line, ...patch } : line)),
    );
  };

  const handleRemoveLine = (lineId: string) => {
    setItems((prev) => prev.filter((line) => line.id !== lineId));
  };

  const previewQuoteObject: Quote = useMemo(
    () => ({
      id: editingQuote?.id ?? 'preview',
      quoteNumber: previewQuoteNumber,
      createdAt: issuedDate.toISOString(),
      validityDays,
      status,
      clientName: clientName.trim() || 'Client',
      clientPhone: clientPhone.trim() || '—',
      clientAddress: clientAddress.trim() || undefined,
      items: items.map((line) => ({
        ...line,
        name: line.name.trim() || (line.category === 'material' ? 'Material' : 'Manoperă'),
      })),
      hideUnitPrices,
      notes,
      terms,
    }),
    [
      clientAddress,
      clientName,
      clientPhone,
      editingQuote?.id,
      hideUnitPrices,
      issuedDate,
      items,
      notes,
      previewQuoteNumber,
      status,
      terms,
      validityDays,
    ],
  );

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const cleanedItems = items.filter((line) => line.name.trim().length > 0);
    const nextErrors: FormErrors = {};

    if (!clientName.trim()) {
      nextErrors.clientName = 'Introdu numele clientului.';
    }
    if (!clientPhone.trim()) {
      nextErrors.clientPhone = 'Introdu telefonul clientului.';
    }
    if (cleanedItems.length === 0) {
      nextErrors.items =
        'Adaugă cel puțin un material sau o lucrare cu denumire.';
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      openPdfAfterSaveRef.current = false;
      if (nextErrors.clientName) clientNameRef.current?.focus();
      else if (nextErrors.clientPhone) clientPhoneRef.current?.focus();
      else if (nextErrors.items) {
        itemsSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
      return;
    }

    const shouldOpenPdf = openPdfAfterSaveRef.current;
    openPdfAfterSaveRef.current = false;

    const payload = {
      clientName: clientName.trim(),
      clientPhone: clientPhone.trim(),
      clientAddress: clientAddress.trim() || undefined,
      validityDays,
      status: editingQuote ? status : ('ciorna' as QuoteStatus),
      items: cleanedItems,
      hideUnitPrices,
      terms: terms.trim(),
      notes: notes.trim(),
    };

    if (editingQuote) {
      updateQuote(editingQuote.id, payload);
      onQuoteSaved({ ...editingQuote, ...payload }, true, { openPdf: shouldOpenPdf });
      return;
    }

    const created = addQuote(payload);
    onQuoteSaved(created, false, { openPdf: shouldOpenPdf });
  };

  const renderSection = (
    category: ItemCategory,
    sectionTitle: string,
    rows: QuoteLineItem[],
    subtotal: number,
    priceLabel: string,
    namePlaceholder: string,
    addLabel: string,
  ) => (
    <section className="space-y-2">
      <div className="flex items-baseline justify-between border-b border-[#0F172A]/15 pb-1.5">
        <h2 className="text-[11px] font-semibold tracking-[0.12em] text-[#64748B] uppercase">
          {sectionTitle}
        </h2>
        <span className="font-num text-[13px] font-semibold text-[#0F172A]">
          {formatCurrency(subtotal)}
        </span>
      </div>

      {rows.length > 0 && (
        <>
          {/* Antet coloane desktop */}
          <div className="hidden grid-cols-[1fr_72px_68px_90px_106px_28px] items-center gap-2 border-b border-[#E2E8F0] pb-1.5 text-[11px] text-[#64748B] sm:grid">
            <span>{category === 'material' ? 'Denumire' : 'Descriere lucrare'}</span>
            <span className="text-center">U.M.</span>
            <span className="text-right">Cant.</span>
            <span className="text-right">{priceLabel}</span>
            <span className="text-right">Total</span>
            <span />
          </div>

          <ul className="divide-y divide-[#E2E8F0]">
            {rows.map((row) => {
              const calc = calculateLineItem(row);

              return (
                <li
                  key={row.id}
                  className="group py-2.5 sm:grid sm:grid-cols-[1fr_72px_68px_90px_106px_28px] sm:items-center sm:gap-2 sm:py-1.5"
                >
                  {/* Rând 1 mobil / Coloana 1 desktop */}
                  <div className="flex items-center gap-1 sm:contents">
                    <input
                      type="text"
                      aria-label={
                        category === 'material' ? 'Denumire material' : 'Descriere lucrare'
                      }
                      value={row.name}
                      onChange={(e) => {
                        handleLinePatch(row.id, { name: e.target.value });
                        if (errors.items) {
                          setErrors((prev) => ({ ...prev, items: undefined }));
                        }
                      }}
                      placeholder={namePlaceholder}
                      className="min-h-9 min-w-0 flex-1 rounded bg-transparent px-1 text-base font-medium text-[#0F172A] placeholder:font-normal placeholder:text-slate-300 hover:bg-[#F8FAFC] focus-visible:bg-[#F8FAFC] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#2563EB] sm:text-[13.5px]"
                    />
                    <button
                      type="button"
                      onClick={() => handleRemoveLine(row.id)}
                      aria-label={`Șterge ${row.name || sectionTitle}`}
                      className="no-print inline-flex h-8 w-8 shrink-0 items-center justify-center rounded text-slate-300 transition-colors hover:bg-rose-50 hover:text-rose-600 sm:order-last sm:h-7 sm:w-7"
                    >
                      <X className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>

                  {/* Rând 2 mobil / Coloanele 2–5 desktop */}
                  <div className="mt-1 grid grid-cols-[54px_70px_14px_76px_1fr] items-center gap-1 pl-1 sm:contents">
                    <div className="sm:order-3">
                      <InlineDecimalCell
                        ariaLabel="Cantitate"
                        value={row.quantity}
                        onChange={(quantity) => handleLinePatch(row.id, { quantity })}
                      />
                    </div>

                    <select
                      aria-label="Unitate de măsură"
                      value={row.unit}
                      onChange={(e) =>
                        handleLinePatch(row.id, {
                          unit: e.target.value as MeasurementUnit,
                        })
                      }
                      className="min-h-9 rounded bg-transparent px-1 text-center text-xs text-[#64748B] hover:bg-[#F8FAFC] focus-visible:bg-[#F8FAFC] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#2563EB] sm:order-2"
                    >
                      {MEASUREMENT_UNITS.map((option) => (
                        <option key={option} value={option}>
                          {UNIT_LABELS[option]}
                        </option>
                      ))}
                    </select>

                    <span
                      aria-hidden="true"
                      className="text-center text-xs text-slate-300 sm:hidden"
                    >
                      ×
                    </span>

                    <div className="sm:order-4">
                      <InlineDecimalCell
                        ariaLabel={priceLabel}
                        value={row.baseUnitPrice}
                        onChange={(baseUnitPrice) =>
                          handleLinePatch(row.id, { baseUnitPrice })
                        }
                      />
                    </div>

                    <div className="text-right sm:order-5">
                      <p className="font-num text-[13.5px] font-medium text-[#0F172A]">
                        {formatCurrency(calc.clientTotal)}
                      </p>
                      {calc.markupProfit > 0 && (
                        <p className="no-print font-num text-[10px] text-[#059669]">
                          +{formatCurrency(calc.markupProfit)}
                        </p>
                      )}
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        </>
      )}

      <div className="no-print flex items-center gap-2 pt-1 text-xs">
        <button
          type="button"
          onClick={() => handleAddEmptyRow(category)}
          className="inline-flex min-h-8 items-center gap-1 font-medium text-[#2563EB] hover:underline"
        >
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          {addLabel}
        </button>
        <span className="text-[#CBD5E1]" aria-hidden="true">
          ·
        </span>
        <button
          type="button"
          onClick={() => setPickerCategory(category)}
          className="min-h-8 text-[#64748B] hover:text-[#0F172A] hover:underline"
        >
          Din catalog
        </button>
      </div>
    </section>
  );

  return (
    <div className="space-y-3">
      {/* Bară discretă de control deasupra foii */}
      <div className="no-print flex flex-wrap items-center justify-between gap-2 px-1 text-xs text-[#64748B]">
        <div className="flex items-center gap-3">
          {editingQuote ? (
            <>
              <button
                type="button"
                onClick={startNewQuote}
                className="inline-flex items-center gap-1 font-medium text-[#64748B] hover:text-[#0F172A]"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                Ofertă nouă
              </button>
              <span className="text-[#CBD5E1]" aria-hidden="true">
                ·
              </span>
              <label htmlFor="quote-status-select" className="visually-hidden">
                Status ofertă
              </label>
              <select
                id="quote-status-select"
                value={status}
                onChange={(e) => setStatus(e.target.value as QuoteStatus)}
                className="rounded bg-transparent py-1 pr-1 font-medium text-[#0F172A] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#2563EB]"
              >
                {QUOTE_STATUSES.map((opt) => (
                  <option key={opt} value={opt}>
                    {STATUS_LABELS[opt]}
                  </option>
                ))}
              </select>
            </>
          ) : (
            <span className="font-medium text-[#64748B]">Ciornă nouă</span>
          )}
        </div>

        <button
          type="submit"
          form="quote-builder-form"
          onClick={() => {
            openPdfAfterSaveRef.current = false;
          }}
          className="font-medium text-[#64748B] hover:text-[#0F172A] hover:underline"
        >
          Salvează ciornă
        </button>
      </div>

      {/* Foaia albă WYSIWYG „Hârtie și Pix” */}
      <form
        id="quote-builder-form"
        onSubmit={handleSubmit}
        noValidate
        className="paper-sheet space-y-8 rounded-lg px-5 py-6 sm:px-10 sm:py-9"
      >
        {/* 1. Antet ofertă editabil inline */}
        <header className="flex flex-col justify-between gap-5 sm:flex-row sm:items-start">
          <div className="flex items-start gap-3">
            {company.logoDataUrl && (
              <img
                src={company.logoDataUrl}
                alt={`Logo ${company.name}`}
                className="h-11 w-11 shrink-0 object-contain"
              />
            )}
            <div className="min-w-0 flex-1 space-y-0.5">
              <label htmlFor="inline-company-name" className="visually-hidden">
                Nume firmă sau meșter
              </label>
              <input
                id="inline-company-name"
                type="text"
                value={company.name}
                onChange={(e) => updateCompany({ name: e.target.value })}
                placeholder="Nume firmă / Meșter"
                className="w-full rounded bg-transparent px-1 py-0.5 text-lg font-semibold tracking-tight text-[#0F172A] placeholder:text-slate-300 hover:bg-[#F8FAFC] focus-visible:bg-[#F8FAFC] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#2563EB]"
              />
              <label htmlFor="inline-company-phone" className="visually-hidden">
                Telefon firmă sau meșter
              </label>
              <input
                id="inline-company-phone"
                type="tel"
                inputMode="tel"
                value={company.phone}
                onChange={(e) => updateCompany({ phone: e.target.value })}
                placeholder="Telefon contact"
                className="font-num w-full rounded bg-transparent px-1 py-0.5 text-[13px] text-[#64748B] placeholder:text-slate-300 hover:bg-[#F8FAFC] focus-visible:bg-[#F8FAFC] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#2563EB]"
              />
            </div>
          </div>

          <div className="space-y-1.5 sm:text-right">
            <h1
              id={headingId}
              className="text-[11px] font-semibold tracking-[0.14em] text-[#64748B] uppercase"
            >
              OFERTĂ DE PREȚ{' '}
              <span className="font-num ml-1 text-[13px] font-semibold tracking-normal text-[#0F172A]">
                #{previewQuoteNumber}
              </span>
            </h1>

            <p className="text-xs text-[#64748B]">
              Data emiterii:{' '}
              <span className="font-num text-[#0F172A]">{issuedDateFormatted}</span>
            </p>

            <div className="no-print flex items-center gap-2 text-xs text-[#64748B] sm:justify-end">
              <span>Valabilitate:</span>
              {VALIDITY_SHORTCUTS.map((days) => {
                const selected = validityDays === days;
                return (
                  <button
                    key={days}
                    type="button"
                    onClick={() => setValidityDays(days)}
                    aria-pressed={selected}
                    className={`font-num transition-colors ${
                      selected
                        ? 'font-semibold text-[#2563EB] underline decoration-[#2563EB] underline-offset-4'
                        : 'text-[#64748B] hover:text-[#0F172A]'
                    }`}
                  >
                    {days}z
                  </button>
                );
              })}
            </div>

            <p className="text-xs text-[#64748B]">
              Valabilă până la{' '}
              <span className="font-num font-medium text-[#0F172A]">
                {validUntilFormatted}
              </span>
            </p>
          </div>
        </header>

        {/* Date Client — direct pe foaie, fără chenar gri */}
        <section className="space-y-2.5 border-t border-[#E2E8F0] pt-5">
          <p className="text-[10px] font-semibold tracking-[0.14em] text-[#64748B] uppercase">
            Către (Client)
          </p>

          <div className="grid grid-cols-1 gap-x-6 gap-y-2.5 sm:grid-cols-2">
            <div>
              <label htmlFor="client-name" className="visually-hidden">
                Nume client
              </label>
              <input
                ref={clientNameRef}
                id="client-name"
                type="text"
                required
                autoComplete="name"
                value={clientName}
                onChange={(e) => {
                  setClientName(e.target.value);
                  if (errors.clientName) {
                    setErrors((prev) => ({ ...prev, clientName: undefined }));
                  }
                }}
                aria-invalid={errors.clientName ? 'true' : undefined}
                placeholder="Nume client *"
                className={`min-h-10 w-full border-b bg-transparent px-0.5 text-base font-medium text-[#0F172A] placeholder:font-normal placeholder:text-slate-400 focus-visible:border-[#2563EB] focus-visible:outline-none sm:text-sm ${
                  errors.clientName ? 'border-rose-500' : 'border-[#E2E8F0]'
                }`}
              />
              {errors.clientName && (
                <p className="mt-1 text-xs text-rose-600">{errors.clientName}</p>
              )}
            </div>

            <div>
              <label htmlFor="client-phone" className="visually-hidden">
                Telefon client
              </label>
              <input
                ref={clientPhoneRef}
                id="client-phone"
                type="tel"
                inputMode="tel"
                required
                autoComplete="tel"
                value={clientPhone}
                onChange={(e) => {
                  setClientPhone(e.target.value);
                  if (errors.clientPhone) {
                    setErrors((prev) => ({ ...prev, clientPhone: undefined }));
                  }
                }}
                aria-invalid={errors.clientPhone ? 'true' : undefined}
                placeholder="Telefon client *"
                className={`font-num min-h-10 w-full border-b bg-transparent px-0.5 text-base text-[#0F172A] placeholder:font-sans placeholder:text-slate-400 focus-visible:border-[#2563EB] focus-visible:outline-none sm:text-sm ${
                  errors.clientPhone ? 'border-rose-500' : 'border-[#E2E8F0]'
                }`}
              />
              {errors.clientPhone && (
                <p className="mt-1 text-xs text-rose-600">{errors.clientPhone}</p>
              )}
            </div>
          </div>

          <div>
            <label htmlFor="client-address" className="visually-hidden">
              Adresă lucrare
            </label>
            <input
              id="client-address"
              type="text"
              autoComplete="street-address"
              value={clientAddress}
              onChange={(e) => setClientAddress(e.target.value)}
              placeholder="Adresă lucrare (opțional)"
              className="min-h-10 w-full border-b border-[#E2E8F0] bg-transparent px-0.5 text-base text-[#64748B] placeholder:text-slate-400 focus-visible:border-[#2563EB] focus-visible:text-[#0F172A] focus-visible:outline-none sm:text-sm"
            />
          </div>
        </section>

        {/* 2. Materiale & 3. Manoperă */}
        <div ref={itemsSectionRef} className="space-y-8">
          {errors.items && (
            <p role="alert" className="no-print text-xs font-medium text-rose-600">
              {errors.items}
            </p>
          )}

          {renderSection(
            'material',
            'Materiale',
            materialLines,
            totals.materialsSubtotal,
            'Preț unit.',
            'Ex: Cablu CYY-F 3x2.5',
            'Adaugă material',
          )}

          {renderSection(
            'manopera',
            'Manoperă',
            laborLines,
            totals.laborSubtotal,
            'Tarif',
            'Ex: Montaj priză/întrerupător',
            'Adaugă manoperă',
          )}
        </div>

        {/* 4. Control Adaos — Bandă privată de calcul pe margine (ascunsă în PDF) */}
        <section
          aria-label="Control adaos intern"
          className="no-print -mx-5 space-y-3 border-y border-dashed border-[#CBD5E1] bg-[#F1F5F9] px-5 py-4 sm:-mx-10 sm:px-10"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold tracking-[0.06em] text-[#64748B] uppercase">
              <Lock className="h-3 w-3" aria-hidden="true" />
              Calcul intern — ascuns în PDF
            </p>
            <span className="font-num text-xs font-semibold text-[#059669]">
              Adaos materiale: +{markupPercent}%
            </span>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <input
              type="range"
              min={0}
              max={50}
              step={1}
              aria-label="Procent adaos materiale"
              value={Math.min(50, markupPercent)}
              onChange={(e) => applyMarkupLive(Number(e.target.value))}
              className="markup-slider h-1.5 flex-1 cursor-pointer"
            />
            <div className="flex flex-wrap items-center gap-2 text-xs">
              {MARKUP_SHORTCUTS.map((pct) => {
                const selected = markupPercent === pct;
                return (
                  <button
                    key={pct}
                    type="button"
                    onClick={() => applyMarkupLive(pct)}
                    aria-pressed={selected}
                    className={`font-num px-1.5 py-1 transition-colors ${
                      selected
                        ? 'font-bold text-[#059669] underline decoration-[#059669] underline-offset-4'
                        : 'text-[#64748B] hover:text-[#0F172A]'
                    }`}
                  >
                    {pct}%
                  </button>
                );
              })}
              <input
                type="text"
                inputMode="decimal"
                aria-label="Procent adaos personalizat"
                value={markupInputText}
                onChange={(e) => {
                  const raw = e.target.value;
                  setMarkupInputText(raw);
                  const parsed = parseDecimalInput(raw);
                  if (Number.isFinite(parsed) && parsed >= 0) {
                    setMarkupPercent(parsed);
                    setItems((prev) => applyGlobalMaterialMarkup(prev, parsed));
                  }
                }}
                onBlur={() => setMarkupInputText(String(markupPercent))}
                className="font-num w-14 border-b border-[#94A3B8] bg-transparent px-1 py-0.5 text-center text-sm font-semibold text-[#0F172A] focus-visible:border-[#059669] focus-visible:outline-none"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-t border-[#CBD5E1]/70 pt-2.5 text-xs">
            <span className="text-[#64748B]">
              Cost materiale:{' '}
              <strong className="font-num font-semibold text-[#0F172A]">
                {formatCurrency(materialBaseCost)}
              </strong>
            </span>
            <span className="text-[#059669]">
              Profit din adaos:{' '}
              <strong className="font-num font-semibold">
                +{formatCurrency(materialProfit)}
              </strong>
            </span>
            <span className="text-[#64748B]">
              Preț final client:{' '}
              <strong className="font-num font-semibold text-[#0F172A]">
                {formatCurrency(totals.materialsSubtotal)}
              </strong>
            </span>
          </div>

          <div className="flex items-center justify-between gap-3 pt-1">
            <label htmlFor={distributeSwitchId} className="cursor-pointer text-xs text-[#475569]">
              Distribuie adaosul în prețul unitar al materialelor din PDF
            </label>
            <input
              id={distributeSwitchId}
              type="checkbox"
              checked={!hideUnitPrices}
              onChange={(e) => setHideUnitPrices(!e.target.checked)}
              className="h-5 w-10 shrink-0"
              {...({ switch: '' } as Record<string, string>)}
            />
          </div>
        </section>

        {/* Totaluri & Condiții — aliniate curat pe foaie */}
        <div className="grid grid-cols-1 gap-8 pt-1 sm:grid-cols-[1fr_250px]">
          <div className="space-y-4">
            <div>
              <label
                htmlFor="quote-terms"
                className="block text-[10px] font-semibold tracking-[0.12em] text-[#64748B] uppercase"
              >
                Condiții de plată
              </label>
              <textarea
                id="quote-terms"
                rows={2}
                value={terms}
                onChange={(e) => setTerms(e.target.value)}
                placeholder="Ex: 50% avans materiale, 50% la finalizare."
                className="mt-1 w-full resize-none border-b border-[#E2E8F0] bg-transparent py-1 text-sm text-[#0F172A] placeholder:text-slate-300 focus-visible:border-[#2563EB] focus-visible:outline-none"
              />
            </div>
            <div>
              <label
                htmlFor="quote-notes"
                className="block text-[10px] font-semibold tracking-[0.12em] text-[#64748B] uppercase"
              >
                Observații
              </label>
              <textarea
                id="quote-notes"
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Opțional: durată lucrare, garanție..."
                className="mt-1 w-full resize-none border-b border-[#E2E8F0] bg-transparent py-1 text-sm text-[#64748B] placeholder:text-slate-300 focus-visible:border-[#2563EB] focus-visible:text-[#0F172A] focus-visible:outline-none"
              />
            </div>
          </div>

          <dl className="space-y-2 text-[13px] sm:self-end">
            <div className="flex justify-between">
              <dt className="text-[#64748B]">Subtotal materiale</dt>
              <dd className="font-num text-[#0F172A]">
                {formatCurrency(totals.materialsSubtotal)}
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-[#64748B]">Subtotal manoperă</dt>
              <dd className="font-num text-[#0F172A]">
                {formatCurrency(totals.laborSubtotal)}
              </dd>
            </div>
            {totals.isVatPayer && (
              <>
                <div className="flex justify-between border-t border-[#E2E8F0] pt-2">
                  <dt className="text-[#64748B]">Subtotal fără TVA</dt>
                  <dd className="font-num text-[#0F172A]">
                    {formatCurrency(totals.subtotal)}
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-[#64748B]">TVA ({totals.vatRate}%)</dt>
                  <dd className="font-num text-[#0F172A]">
                    {formatCurrency(totals.vatAmount)}
                  </dd>
                </div>
              </>
            )}
            <div className="flex items-baseline justify-between border-t border-[#0F172A] pt-2.5">
              <dt className="text-sm font-semibold text-[#0F172A]">Total de plată</dt>
              <dd className="font-num text-xl font-bold text-[#0F172A]">
                {formatCurrency(totals.total)}
              </dd>
            </div>
            {!totals.isVatPayer && (
              <p className="text-right text-[11px] text-[#64748B]">
                Emitent neplătitor de TVA
              </p>
            )}
          </dl>
        </div>

        <footer className="border-t border-[#E2E8F0] pt-4 text-center text-[11px] text-[#64748B]">
          Ofertă valabilă până la data de{' '}
          <span className="font-num font-medium text-[#0F172A]">
            {validUntilFormatted}
          </span>
        </footer>
      </form>

      {/* 5. Bara fixă unică de jos (Sticky Footer) */}
      <div className="no-print fixed inset-x-0 bottom-0 z-30 border-t border-[#E2E8F0] bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur">
        <div className="mx-auto flex w-full max-w-3xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="min-w-0">
            <p className="text-[11px] text-[#64748B]">Total general de plată</p>
            <p className="font-num truncate text-lg font-bold leading-tight text-[#0F172A] sm:text-xl">
              {formatCurrency(totals.total)}
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={() => setIsPreviewOpen(true)}
              className="inline-flex min-h-10 items-center gap-1.5 rounded-md border border-[#E2E8F0] bg-white px-3 text-[13px] font-medium text-[#0F172A] transition-colors hover:bg-[#F8FAFC]"
            >
              <Eye className="h-4 w-4 text-[#64748B]" aria-hidden="true" />
              <span className="hidden sm:inline">Previzualizare</span>
            </button>
            <button
              type="submit"
              form="quote-builder-form"
              onClick={() => {
                openPdfAfterSaveRef.current = true;
              }}
              className="inline-flex min-h-10 items-center rounded-md bg-[#2563EB] px-4 text-[13px] font-semibold text-white transition-colors hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB]"
            >
              Generează PDF
            </button>
          </div>
        </div>
      </div>

      <CatalogPickerModal
        isOpen={pickerCategory !== null}
        initialCategory={pickerCategory ?? 'toate'}
        catalog={catalog}
        defaultMaterialMarkup={markupPercent}
        onClose={() => setPickerCategory(null)}
        onAddFromCatalog={handleAddFromCatalog}
      />

      <QuotePreviewModal
        isOpen={isPreviewOpen}
        quote={previewQuoteObject}
        company={company}
        onClose={() => setIsPreviewOpen(false)}
        onGeneratePdf={() => {
          openPdfAfterSaveRef.current = true;
          const form = document.getElementById('quote-builder-form') as HTMLFormElement | null;
          form?.requestSubmit();
        }}
      />
    </div>
  );
}
