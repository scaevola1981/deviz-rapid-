import { useEffect, useId, useMemo, useRef, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  BookOpen,
  Eye,
  FileDown,
  Lock,
  Plus,
  Trash2,
} from 'lucide-react';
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
  STATUS_BADGE_CLASSES,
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
  align?: 'left' | 'right';
}

function InlineDecimalCell({
  ariaLabel,
  value,
  onChange,
  align = 'right',
}: InlineDecimalCellProps) {
  const [text, setText] = useState(String(value));
  const [isFocused, setIsFocused] = useState(false);

  useEffect(() => {
    if (!isFocused) {
      setText(String(value));
    }
  }, [value, isFocused]);

  return (
    <input
      type="text"
      inputMode="decimal"
      aria-label={ariaLabel}
      value={text}
      onFocus={() => setIsFocused(true)}
      onBlur={() => {
        setIsFocused(false);
        const parsed = parseDecimalInput(text);
        if (!Number.isFinite(parsed) || parsed < 0) {
          setText(String(value));
        } else {
          setText(String(parsed));
          onChange(parsed);
        }
      }}
      onChange={(e) => {
        const raw = e.target.value;
        setText(raw);
        const parsed = parseDecimalInput(raw);
        if (Number.isFinite(parsed) && parsed >= 0) {
          onChange(parsed);
        }
      }}
      className={`paper-input font-num min-h-10 w-full rounded-md px-2 text-base font-medium text-[#0F172A] sm:text-sm ${
        align === 'right' ? 'text-right' : 'text-left'
      }`}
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
  validityDays?: string;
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
  const setActiveTab = useAppStore((state) => state.setActiveTab);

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
      if (calc.category === 'material') {
        sum += calc.baseTotal;
      }
    }
    return sum;
  }, [totals.items]);

  const materialProfit = useMemo(() => {
    let sum = 0;
    for (const calc of totals.items) {
      if (calc.category === 'material') {
        sum += calc.markupProfit;
      }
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
    if (errors.items) {
      setErrors((prev) => ({ ...prev, items: undefined }));
    }
  };

  const handleAddFromCatalog = (catalogItem: CatalogItem) => {
    const newLine = createLineItemFromCatalog(catalogItem, markupPercent);
    setItems((prev) => [...prev, newLine]);
    if (errors.items) {
      setErrors((prev) => ({ ...prev, items: undefined }));
    }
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
    if (!Number.isFinite(validityDays) || validityDays < 1 || validityDays > 365) {
      nextErrors.validityDays = 'Alege între 1 și 365 de zile.';
    }
    if (cleanedItems.length === 0) {
      nextErrors.items =
        'Adaugă cel puțin un material sau o lucrare de manoperă cu denumire.';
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

  const renderSectionTable = (
    category: ItemCategory,
    sectionTitle: string,
    rows: QuoteLineItem[],
    subtotal: number,
    priceColumnLabel: string,
    namePlaceholder: string,
    addButtonLabel: string,
  ) => (
    <section className="space-y-2.5">
      <div className="flex items-baseline justify-between border-b border-[#E2E8F0] pb-2">
        <h2 className="text-xs font-bold tracking-[0.07em] text-[#0F172A] uppercase">
          {sectionTitle}
        </h2>
        <span className="font-num text-sm font-semibold text-[#0F172A]">
          {formatCurrency(subtotal)}
        </span>
      </div>

      {rows.length > 0 && (
        <>
          <div className="hidden grid-cols-[1fr_76px_72px_96px_104px_32px] items-center gap-1.5 border-b border-[#E2E8F0] pb-1.5 text-[11px] font-medium text-[#64748B] sm:grid">
            <span>{category === 'material' ? 'Denumire' : 'Descriere lucrare'}</span>
            <span className="text-center">U.M.</span>
            <span className="text-right">Cant.</span>
            <span className="text-right">{priceColumnLabel}</span>
            <span className="text-right">Total</span>
            <span />
          </div>

          <ul className="divide-y divide-[#E2E8F0]">
            {rows.map((row) => {
              const calc = calculateLineItem(row);

              return (
                <li
                  key={row.id}
                  className="py-2.5 sm:grid sm:grid-cols-[1fr_76px_72px_96px_104px_32px] sm:items-center sm:gap-1.5 sm:py-1.5"
                >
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
                      className="paper-input min-h-10 min-w-0 flex-1 rounded-md px-2 text-base font-medium text-[#0F172A] placeholder:font-normal placeholder:text-slate-400 sm:text-sm"
                    />
                    <button
                      type="button"
                      onClick={() => handleRemoveLine(row.id)}
                      aria-label={`Șterge ${row.name || sectionTitle}`}
                      className="no-print inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md text-[#64748B] hover:bg-rose-50 hover:text-rose-600 sm:order-last sm:h-8 sm:w-8"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>

                  <div className="mt-1.5 grid grid-cols-[74px_68px_1fr_auto] items-center gap-1.5 sm:contents">
                    <select
                      aria-label="Unitate de măsură"
                      value={row.unit}
                      onChange={(e) =>
                        handleLinePatch(row.id, {
                          unit: e.target.value as MeasurementUnit,
                        })
                      }
                      className="paper-input min-h-10 rounded-md px-1 text-center text-sm text-[#64748B] sm:text-xs"
                    >
                      {MEASUREMENT_UNITS.map((option) => (
                        <option key={option} value={option}>
                          {UNIT_LABELS[option]}
                        </option>
                      ))}
                    </select>

                    <InlineDecimalCell
                      ariaLabel="Cantitate"
                      value={row.quantity}
                      onChange={(quantity) => handleLinePatch(row.id, { quantity })}
                    />

                    <InlineDecimalCell
                      ariaLabel={priceColumnLabel}
                      value={row.baseUnitPrice}
                      onChange={(baseUnitPrice) =>
                        handleLinePatch(row.id, { baseUnitPrice })
                      }
                    />

                    <div className="text-right">
                      <p className="font-num text-sm font-semibold text-[#0F172A]">
                        {formatCurrency(calc.clientTotal)}
                      </p>
                      {calc.markupProfit > 0 && (
                        <p className="no-print font-num text-[10px] font-medium text-[#059669]">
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

      <div className="no-print flex flex-wrap items-center gap-3 pt-1">
        <button
          type="button"
          onClick={() => handleAddEmptyRow(category)}
          className="inline-flex min-h-9 items-center gap-1.5 rounded-md px-2 text-xs font-semibold text-[#2563EB] transition-colors hover:bg-blue-50"
        >
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          {addButtonLabel}
        </button>
        <button
          type="button"
          onClick={() => setPickerCategory(category)}
          className="inline-flex min-h-9 items-center gap-1.5 rounded-md px-2 text-xs font-medium text-[#64748B] transition-colors hover:bg-[#F1F5F9] hover:text-[#0F172A]"
        >
          <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
          Din catalog
        </button>
      </div>
    </section>
  );

  return (
    <div className="space-y-4">
      <div className="no-print flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => setActiveTab('oferte')}
          className="inline-flex min-h-9 items-center gap-1.5 rounded-lg px-2 text-xs font-medium text-[#64748B] transition-colors hover:bg-white hover:text-[#0F172A]"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          Înapoi la Oferte
        </button>

        {editingQuote && (
          <div className="flex flex-wrap gap-1">
            {QUOTE_STATUSES.map((opt) => {
              const isSelected = status === opt;
              return (
                <button
                  key={opt}
                  type="button"
                  onClick={() => setStatus(opt)}
                  aria-pressed={isSelected}
                  className={`min-h-8 rounded-md border px-2.5 text-[11px] font-medium transition-colors ${
                    isSelected
                      ? STATUS_BADGE_CLASSES[opt]
                      : 'border-[#E2E8F0] bg-white text-[#64748B] hover:text-[#0F172A]'
                  }`}
                >
                  {STATUS_LABELS[opt]}
                </button>
              );
            })}
          </div>
        )}
      </div>

      <form
        id="quote-builder-form"
        onSubmit={handleSubmit}
        noValidate
        className="space-y-4"
      >
        <article className="paper-sheet space-y-7 rounded-xl p-4 sm:p-8">
          <div className="h-0.5 w-full bg-[#2563EB]" aria-hidden="true" />

          {/* 1. Antet ofertă editabil inline */}
          <header className="grid grid-cols-1 gap-5 border-b border-[#E2E8F0] pb-6 sm:grid-cols-2">
            <div className="flex items-start gap-3">
              {company.logoDataUrl && (
                <img
                  src={company.logoDataUrl}
                  alt={`Logo ${company.name}`}
                  className="h-12 w-12 shrink-0 rounded-md object-contain"
                />
              )}
              <div className="min-w-0 flex-1 space-y-1">
                <label htmlFor="inline-company-name" className="visually-hidden">
                  Nume firmă sau meșter
                </label>
                <input
                  id="inline-company-name"
                  type="text"
                  value={company.name}
                  onChange={(e) => updateCompany({ name: e.target.value })}
                  placeholder="Nume firmă / Meșter"
                  className="paper-input w-full rounded-md px-1.5 py-0.5 text-lg font-bold tracking-tight text-[#0F172A] placeholder:text-slate-400"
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
                  className="paper-input font-num w-full rounded-md px-1.5 py-0.5 text-sm text-[#64748B] placeholder:text-slate-400"
                />
                {company.cui && (
                  <p className="px-1.5 text-xs text-[#64748B]">
                    CUI: <span className="font-num">{company.cui}</span>
                  </p>
                )}
              </div>
            </div>

            <div className="space-y-2 sm:text-right">
              <div>
                <h1
                  id={headingId}
                  className="text-xs font-bold tracking-[0.09em] text-[#2563EB] uppercase"
                >
                  OFERTĂ DE PREȚ{' '}
                  <span className="font-num text-[#0F172A]">#{previewQuoteNumber}</span>
                </h1>
                <p className="mt-1 text-xs text-[#64748B]">
                  Data emiterii:{' '}
                  <span className="font-num font-medium text-[#0F172A]">
                    {issuedDateFormatted}
                  </span>
                </p>
              </div>

              <div className="no-print flex flex-wrap items-center gap-1 sm:justify-end">
                <span className="mr-1 text-[11px] font-medium text-[#64748B]">
                  Valabilitate:
                </span>
                {VALIDITY_SHORTCUTS.map((days) => {
                  const selected = validityDays === days;
                  return (
                    <button
                      key={days}
                      type="button"
                      onClick={() => setValidityDays(days)}
                      aria-pressed={selected}
                      className={`min-h-8 rounded-md border px-2.5 text-[11px] font-semibold transition-colors ${
                        selected
                          ? 'border-[#2563EB] bg-[#2563EB] text-white'
                          : 'border-[#E2E8F0] bg-[#F8FAFC] text-[#64748B] hover:border-[#2563EB] hover:text-[#0F172A]'
                      }`}
                    >
                      {days} zile
                    </button>
                  );
                })}
              </div>

              <p className="text-xs text-[#64748B]">
                Expiră la:{' '}
                <span className="font-num font-semibold text-[#0F172A]">
                  {validUntilFormatted}
                </span>
              </p>
            </div>
          </header>

          {/* Date Client */}
          <section className="space-y-3 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC]/70 p-4">
            <p className="text-[11px] font-bold tracking-[0.07em] text-[#64748B] uppercase">
              Date client
            </p>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <div className="space-y-1">
                <label htmlFor="client-name" className="block text-[11px] font-medium text-[#64748B]">
                  Nume client <span className="text-rose-600">*</span>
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
                  placeholder="Ex: Andrei Popescu"
                  className={`min-h-11 w-full rounded-md border bg-white px-3 text-base text-[#0F172A] placeholder:text-slate-400 focus-visible:border-[#2563EB] focus-visible:outline-none sm:text-sm ${
                    errors.clientName ? 'border-rose-500' : 'border-[#E2E8F0]'
                  }`}
                />
                {errors.clientName && (
                  <p className="text-xs font-medium text-rose-600">{errors.clientName}</p>
                )}
              </div>

              <div className="space-y-1">
                <label htmlFor="client-phone" className="block text-[11px] font-medium text-[#64748B]">
                  Telefon client <span className="text-rose-600">*</span>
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
                  placeholder="Ex: 0722 987 654"
                  className={`font-num min-h-11 w-full rounded-md border bg-white px-3 text-base text-[#0F172A] placeholder:text-slate-400 focus-visible:border-[#2563EB] focus-visible:outline-none sm:text-sm ${
                    errors.clientPhone ? 'border-rose-500' : 'border-[#E2E8F0]'
                  }`}
                />
                {errors.clientPhone && (
                  <p className="text-xs font-medium text-rose-600">{errors.clientPhone}</p>
                )}
              </div>
            </div>

            <div className="space-y-1">
              <label htmlFor="client-address" className="block text-[11px] font-medium text-[#64748B]">
                Adresă lucrare (opțional)
              </label>
              <input
                id="client-address"
                type="text"
                autoComplete="street-address"
                value={clientAddress}
                onChange={(e) => setClientAddress(e.target.value)}
                placeholder="Ex: Str. Lalelelor nr. 14, București"
                className="min-h-11 w-full rounded-md border border-[#E2E8F0] bg-white px-3 text-base text-[#0F172A] placeholder:text-slate-400 focus-visible:border-[#2563EB] focus-visible:outline-none sm:text-sm"
              />
            </div>
          </section>

          <div ref={itemsSectionRef} className="space-y-6">
            {errors.items && (
              <p
                role="alert"
                className="no-print flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2.5 text-xs font-medium text-rose-700"
              >
                <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                {errors.items}
              </p>
            )}

            {/* 2. Secțiunea Materiale */}
            {renderSectionTable(
              'material',
              'Materiale',
              materialLines,
              totals.materialsSubtotal,
              'Preț achiz.',
              'Ex: Cablu CYY-F 3x2.5',
              'Adaugă material',
            )}

            {/* 3. Secțiunea Manoperă */}
            {renderSectionTable(
              'manopera',
              'Manoperă',
              laborLines,
              totals.laborSubtotal,
              'Tarif',
              'Ex: Montaj priză/întrerupător',
              'Adaugă manoperă',
            )}
          </div>

          {/* 4. Control Adaos — Zonă privată pentru meșter (ascunsă în PDF) */}
          <section
            aria-label="Control adaos intern"
            className="no-print space-y-3 rounded-xl border border-[#E2E8F0] bg-[#F1F5F9] p-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0F172A]">
                <Lock className="h-3.5 w-3.5 text-[#64748B]" aria-hidden="true" />
                Calcul intern — ascuns în PDF
              </p>
              <span className="font-num rounded-md bg-white px-2 py-0.5 text-xs font-semibold text-[#059669] ring-1 ring-emerald-200">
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
                className="markup-slider h-2 flex-1 cursor-pointer"
              />
              <div className="flex flex-wrap items-center gap-1.5">
                {MARKUP_SHORTCUTS.map((pct) => {
                  const selected = markupPercent === pct;
                  return (
                    <button
                      key={pct}
                      type="button"
                      onClick={() => applyMarkupLive(pct)}
                      aria-pressed={selected}
                      className={`font-num min-h-9 rounded-md border px-2.5 text-xs font-semibold transition-colors ${
                        selected
                          ? 'border-[#059669] bg-[#059669] text-white'
                          : 'border-[#CBD5E1] bg-white text-[#0F172A] hover:border-[#059669]'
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
                  className="font-num min-h-9 w-16 rounded-md border border-[#CBD5E1] bg-white px-2 text-center text-sm font-semibold text-[#0F172A] focus-visible:border-[#059669] focus-visible:outline-none"
                />
              </div>
            </div>

            <dl className="grid grid-cols-3 gap-2 rounded-lg border border-[#E2E8F0] bg-white p-3 text-center text-xs">
              <div>
                <dt className="text-[11px] text-[#64748B]">Cost materiale</dt>
                <dd className="font-num mt-0.5 font-semibold text-[#0F172A]">
                  {formatCurrency(materialBaseCost)}
                </dd>
              </div>
              <div className="border-x border-[#E2E8F0] px-1">
                <dt className="text-[11px] text-[#059669]">Profit din adaos</dt>
                <dd className="font-num mt-0.5 font-bold text-[#059669]">
                  +{formatCurrency(materialProfit)}
                </dd>
              </div>
              <div>
                <dt className="text-[11px] text-[#64748B]">Preț final client</dt>
                <dd className="font-num mt-0.5 font-bold text-[#0F172A]">
                  {formatCurrency(totals.materialsSubtotal)}
                </dd>
              </div>
            </dl>

            <div className="flex items-center justify-between gap-3 pt-1">
              <label htmlFor={distributeSwitchId} className="cursor-pointer text-xs text-[#0F172A]">
                Distribuie adaosul în prețul unitar al materialelor din PDF
                <span className="block text-[11px] text-[#64748B]">
                  {!hideUnitPrices
                    ? 'Activ: clientul vede prețuri unitare finale (cu adaos inclus).'
                    : 'Dezactivat: clientul vede doar totalul pe categorie.'}
                </span>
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

          {/* Totaluri finale & condiții */}
          <div className="grid grid-cols-1 gap-6 border-t border-[#E2E8F0] pt-6 sm:grid-cols-[1fr_260px]">
            <div className="space-y-3">
              <div className="space-y-1">
                <label htmlFor="quote-terms" className="block text-[11px] font-medium text-[#64748B]">
                  Condiții de plată
                </label>
                <textarea
                  id="quote-terms"
                  rows={2}
                  value={terms}
                  onChange={(e) => setTerms(e.target.value)}
                  placeholder="Ex: 50% avans materiale, 50% la finalizare."
                  className="w-full rounded-md border border-[#E2E8F0] bg-[#F8FAFC]/50 px-3 py-2 text-sm text-[#0F172A] placeholder:text-slate-400 focus-visible:border-[#2563EB] focus-visible:bg-white focus-visible:outline-none"
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="quote-notes" className="block text-[11px] font-medium text-[#64748B]">
                  Observații (opțional)
                </label>
                <textarea
                  id="quote-notes"
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Ex: Garanție lucrare 24 luni."
                  className="w-full rounded-md border border-[#E2E8F0] bg-[#F8FAFC]/50 px-3 py-2 text-sm text-[#0F172A] placeholder:text-slate-400 focus-visible:border-[#2563EB] focus-visible:bg-white focus-visible:outline-none"
                />
              </div>
            </div>

            <dl className="space-y-2 text-sm sm:self-end">
              <div className="flex justify-between">
                <dt className="text-[#64748B]">Subtotal Materiale</dt>
                <dd className="font-num font-medium text-[#0F172A]">
                  {formatCurrency(totals.materialsSubtotal)}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[#64748B]">Subtotal Manoperă</dt>
                <dd className="font-num font-medium text-[#0F172A]">
                  {formatCurrency(totals.laborSubtotal)}
                </dd>
              </div>
              {totals.isVatPayer && (
                <>
                  <div className="flex justify-between border-t border-[#E2E8F0] pt-2">
                    <dt className="text-[#64748B]">Subtotal fără TVA</dt>
                    <dd className="font-num font-medium text-[#0F172A]">
                      {formatCurrency(totals.subtotal)}
                    </dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-[#64748B]">TVA ({totals.vatRate}%)</dt>
                    <dd className="font-num font-medium text-[#0F172A]">
                      {formatCurrency(totals.vatAmount)}
                    </dd>
                  </div>
                </>
              )}
              <div className="flex items-baseline justify-between border-t-2 border-[#0F172A] pt-2.5">
                <dt className="text-sm font-bold text-[#0F172A]">Total de plată</dt>
                <dd className="font-num text-xl font-bold text-[#0F172A]">
                  {formatCurrency(totals.total)}
                </dd>
              </div>
            </dl>
          </div>

          <p className="border-t border-[#E2E8F0] pt-3 text-center text-xs text-[#64748B]">
            Ofertă valabilă până la data de{' '}
            <span className="font-num font-medium text-[#0F172A]">
              {validUntilFormatted}
            </span>
          </p>
        </article>

        {/* 5. Bara fixă de jos (Sticky Footer) */}
        <div className="no-print sticky bottom-[4.35rem] z-20 rounded-xl border border-[#E2E8F0] bg-white/95 px-4 py-3 shadow-[0_6px_24px_rgba(15,23,42,0.08)] backdrop-blur">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-[11px] font-medium text-[#64748B]">
                Total general de plată
              </p>
              <p className="font-num truncate text-xl font-bold leading-tight text-[#0F172A]">
                {formatCurrency(totals.total)}
              </p>
              {totals.estimatedMarkupProfit > 0 && (
                <p className="font-num text-[11px] font-medium text-[#059669]">
                  Profit adaos: +{formatCurrency(totals.estimatedMarkupProfit)}
                </p>
              )}
            </div>

            <div className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                onClick={() => setIsPreviewOpen(true)}
                className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-white px-3.5 text-sm font-semibold text-[#0F172A] transition-colors hover:bg-[#F8FAFC]"
              >
                <Eye className="h-4 w-4 text-[#64748B]" aria-hidden="true" />
                <span className="hidden sm:inline">Previzualizare</span>
              </button>
              <button
                type="submit"
                onClick={() => {
                  openPdfAfterSaveRef.current = true;
                }}
                className="inline-flex min-h-11 items-center gap-1.5 rounded-lg bg-[#2563EB] px-4 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB]"
              >
                <FileDown className="h-4 w-4" aria-hidden="true" />
                Generează PDF
              </button>
            </div>
          </div>
        </div>
      </form>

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
