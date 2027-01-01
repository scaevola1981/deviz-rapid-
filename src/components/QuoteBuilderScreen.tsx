import { useEffect, useId, useMemo, useRef, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  BookOpen,
  EyeOff,
  FileDown,
  Lock,
  Package,
  Pencil,
  Plus,
  Save,
  Trash2,
  Wrench,
} from 'lucide-react';
import { getNextQuoteNumber, useAppStore } from '../store/useAppStore';
import type { CatalogItem, Quote, QuoteLineItem, QuoteStatus } from '../types';
import {
  calculateLineItem,
  calculateQuoteTotals,
  formatCurrency,
} from '../utils/calculations';
import {
  CATEGORY_LABELS,
  STATUS_LABELS,
  UNIT_LABELS,
  parseDecimalInput,
} from '../utils/labels';
import {
  applyGlobalMaterialMarkup,
  createLineItemFromCatalog,
} from '../utils/quoteHelpers';
import { CatalogPickerModal } from './CatalogPickerModal';
import { ManualLineModal } from './ManualLineModal';

const VALIDITY_SHORTCUTS = [7, 14, 30] as const;
const MARKUP_SHORTCUTS = [0, 10, 15, 20, 25, 30] as const;
const QUOTE_STATUSES: QuoteStatus[] = ['ciorna', 'trimisa', 'acceptata', 'refuzata'];

interface InlineDecimalInputProps {
  id: string;
  label: string;
  value: number;
  onChange: (nextValue: number) => void;
  min?: number;
}

function InlineDecimalInput({
  id,
  label,
  value,
  onChange,
  min = 0,
}: InlineDecimalInputProps) {
  const [text, setText] = useState(String(value));
  const [isFocused, setIsFocused] = useState(false);

  useEffect(() => {
    if (!isFocused) {
      setText(String(value));
    }
  }, [value, isFocused]);

  return (
    <div className="space-y-1">
      <label htmlFor={id} className="block text-[11px] font-medium text-[#64748B]">
        {label}
      </label>
      <input
        id={id}
        type="text"
        inputMode="decimal"
        value={text}
        onFocus={() => setIsFocused(true)}
        onBlur={() => {
          setIsFocused(false);
          const parsed = parseDecimalInput(text);
          if (!Number.isFinite(parsed) || parsed < min) {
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
          if (Number.isFinite(parsed) && parsed >= min) {
            onChange(parsed);
          }
        }}
        className="font-num min-h-10 w-full rounded-[6px] border border-[#CBD5E1] bg-white px-2.5 text-base font-medium text-[#0F172A] focus-visible:border-[#2563EB] focus-visible:outline-none sm:text-sm"
      />
    </div>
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
  const addQuote = useAppStore((state) => state.addQuote);
  const updateQuote = useAppStore((state) => state.updateQuote);
  const addCatalogItem = useAppStore((state) => state.addCatalogItem);
  const setActiveTab = useAppStore((state) => state.setActiveTab);

  const editingQuote = useMemo(
    () => (editingQuoteId ? quotes.find((q) => q.id === editingQuoteId) ?? null : null),
    [editingQuoteId, quotes],
  );

  const previewQuoteNumber = useMemo(
    () => editingQuote?.quoteNumber ?? getNextQuoteNumber(quotes),
    [editingQuote, quotes],
  );

  const headingId = useId();
  const clientNameRef = useRef<HTMLInputElement>(null);
  const clientPhoneRef = useRef<HTMLInputElement>(null);
  const validityRef = useRef<HTMLInputElement>(null);
  const itemsSectionRef = useRef<HTMLElement>(null);

  const [clientName, setClientName] = useState(editingQuote?.clientName ?? '');
  const [clientPhone, setClientPhone] = useState(editingQuote?.clientPhone ?? '');
  const [clientAddress, setClientAddress] = useState(editingQuote?.clientAddress ?? '');
  const [validityInput, setValidityInput] = useState(
    String(editingQuote?.validityDays ?? company.defaultValidityDays),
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

  const [globalMarkupInput, setGlobalMarkupInput] = useState(() => {
    const firstMaterial = editingQuote?.items.find((i) => i.category === 'material');
    return String(firstMaterial?.markupPercent ?? 20);
  });
  const [markupFeedback, setMarkupFeedback] = useState<string | null>(null);

  const openPdfAfterSaveRef = useRef(false);
  const [isCatalogPickerOpen, setIsCatalogPickerOpen] = useState(false);
  const [isManualModalOpen, setIsManualModalOpen] = useState(false);
  const [editingLine, setEditingLine] = useState<QuoteLineItem | null>(null);
  const [errors, setErrors] = useState<FormErrors>({});

  const defaultMaterialMarkup = useMemo(() => {
    const parsed = parseDecimalInput(globalMarkupInput);
    return Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
  }, [globalMarkupInput]);

  const totals = useMemo(
    () =>
      calculateQuoteTotals(items, {
        isVatPayer: company.isVatPayer,
        vatRate: company.vatRate,
      }),
    [items, company.isVatPayer, company.vatRate],
  );

  const materialLinesCount = useMemo(
    () => items.filter((item) => item.category === 'material').length,
    [items],
  );

  const materialItems = useMemo(
    () => items.filter((item) => item.category === 'material'),
    [items],
  );

  const laborItems = useMemo(
    () => items.filter((item) => item.category === 'manopera'),
    [items],
  );

  const handleApplyGlobalMarkup = (overridePercent?: number) => {
    const percentToApply =
      overridePercent !== undefined ? overridePercent : defaultMaterialMarkup;
    const safePercent = Math.max(0, Number.isFinite(percentToApply) ? percentToApply : 0);

    setGlobalMarkupInput(String(safePercent));
    setItems((prev) => applyGlobalMaterialMarkup(prev, safePercent));

    if (materialLinesCount === 0) {
      setMarkupFeedback(
        `Adaosul implicit pentru materiale noi a fost setat la +${safePercent}%.`,
      );
    } else {
      setMarkupFeedback(
        `Adaos de +${safePercent}% aplicat la ${materialLinesCount} ${
          materialLinesCount === 1 ? 'material' : 'materiale'
        }.`,
      );
    }
  };

  const handleAddFromCatalog = (catalogItem: CatalogItem) => {
    const newLine = createLineItemFromCatalog(catalogItem, defaultMaterialMarkup);
    setItems((prev) => [...prev, newLine]);
    if (errors.items) {
      setErrors((prev) => ({ ...prev, items: undefined }));
    }
  };

  const handleSaveManualLine = (
    line: QuoteLineItem,
    options: { saveToCatalog: boolean; isEdit: boolean },
  ) => {
    if (options.isEdit) {
      setItems((prev) => prev.map((existing) => (existing.id === line.id ? line : existing)));
    } else {
      setItems((prev) => [...prev, line]);
      if (options.saveToCatalog) {
        addCatalogItem({
          name: line.name,
          category: line.category,
          unit: line.unit,
          basePrice: line.baseUnitPrice,
        });
      }
    }
    if (errors.items) {
      setErrors((prev) => ({ ...prev, items: undefined }));
    }
  };

  const handleInlineLineUpdate = (
    lineId: string,
    patch: Partial<Pick<QuoteLineItem, 'quantity' | 'baseUnitPrice' | 'markupPercent'>>,
  ) => {
    setItems((prev) =>
      prev.map((line) => (line.id === lineId ? { ...line, ...patch } : line)),
    );
  };

  const handleRemoveLine = (lineId: string) => {
    setItems((prev) => prev.filter((line) => line.id !== lineId));
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const nextErrors: FormErrors = {};
    if (!clientName.trim()) {
      nextErrors.clientName = 'Introdu numele clientului.';
    }
    if (!clientPhone.trim()) {
      nextErrors.clientPhone = 'Introdu telefonul clientului.';
    }

    const parsedValidity = Number.parseInt(validityInput.trim(), 10);
    if (!Number.isFinite(parsedValidity) || parsedValidity < 1 || parsedValidity > 365) {
      nextErrors.validityDays = 'Introdu între 1 și 365 de zile.';
    }

    if (items.length === 0) {
      nextErrors.items = 'Adaugă cel puțin un material sau serviciu de manoperă în deviz.';
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      if (nextErrors.clientName) clientNameRef.current?.focus();
      else if (nextErrors.clientPhone) clientPhoneRef.current?.focus();
      else if (nextErrors.validityDays) validityRef.current?.focus();
      else if (nextErrors.items) {
        itemsSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
      return;
    }

    const shouldOpenPdf = openPdfAfterSaveRef.current;
    openPdfAfterSaveRef.current = false;

    if (editingQuote) {
      updateQuote(editingQuote.id, {
        clientName: clientName.trim(),
        clientPhone: clientPhone.trim(),
        clientAddress: clientAddress.trim() || undefined,
        validityDays: parsedValidity,
        status,
        items,
        hideUnitPrices,
        terms: terms.trim(),
        notes: notes.trim(),
      });
      onQuoteSaved(
        {
          ...editingQuote,
          clientName: clientName.trim(),
          clientPhone: clientPhone.trim(),
          clientAddress: clientAddress.trim() || undefined,
          validityDays: parsedValidity,
          status,
          items,
          hideUnitPrices,
          terms: terms.trim(),
          notes: notes.trim(),
        },
        true,
        { openPdf: shouldOpenPdf },
      );
      return;
    }

    const created = addQuote({
      clientName: clientName.trim(),
      clientPhone: clientPhone.trim(),
      clientAddress: clientAddress.trim() || undefined,
      validityDays: parsedValidity,
      status: 'ciorna',
      items,
      hideUnitPrices,
      terms: terms.trim(),
      notes: notes.trim(),
    });
    onQuoteSaved(created, false, { openPdf: shouldOpenPdf });
  };

  const renderLineGroup = (groupTitle: string, groupItems: QuoteLineItem[], groupTotal: number) => {
    if (groupItems.length === 0) return null;

    return (
      <div className="space-y-2">
        <div className="flex items-baseline justify-between border-b border-[#E2E8F0] pb-1">
          <h3 className="text-[11px] font-semibold tracking-[0.08em] text-[#64748B] uppercase">
            {groupTitle}
          </h3>
          <span className="font-num text-xs font-semibold text-[#0F172A]">
            {formatCurrency(groupTotal)}
          </span>
        </div>

        <ul className="divide-y divide-[#E2E8F0]" aria-label={groupTitle}>
          {groupItems.map((item) => {
            const calc = calculateLineItem(item);
            const isMaterial = item.category === 'material';
            const Icon = isMaterial ? Package : Wrench;

            return (
              <li key={item.id} className="space-y-2.5 py-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1 space-y-1">
                    <p className="text-sm font-semibold leading-snug text-[#0F172A]">
                      {item.name}
                    </p>
                    <span className="inline-flex items-center gap-1 text-[11px] text-[#64748B]">
                      <Icon className="h-3 w-3" aria-hidden="true" />
                      {CATEGORY_LABELS[item.category]}
                    </span>
                  </div>

                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingLine(item);
                        setIsManualModalOpen(true);
                      }}
                      aria-label={`Editează ${item.name}`}
                      className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-[#E2E8F0] bg-white text-[#64748B] hover:bg-[#F8FAFC] hover:text-[#0F172A]"
                    >
                      <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRemoveLine(item.id)}
                      aria-label={`Șterge ${item.name}`}
                      className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-[#E2E8F0] bg-white text-[#64748B] hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  <InlineDecimalInput
                    id={`qty-${item.id}`}
                    label={`Cant. (${UNIT_LABELS[item.unit]})`}
                    value={item.quantity}
                    min={0}
                    onChange={(quantity) =>
                      handleInlineLineUpdate(item.id, { quantity })
                    }
                  />
                  <InlineDecimalInput
                    id={`price-${item.id}`}
                    label="Preț bază (RON)"
                    value={item.baseUnitPrice}
                    min={0}
                    onChange={(baseUnitPrice) =>
                      handleInlineLineUpdate(item.id, { baseUnitPrice })
                    }
                  />
                  <InlineDecimalInput
                    id={`markup-${item.id}`}
                    label="Adaos (%)"
                    value={item.markupPercent}
                    min={0}
                    onChange={(markupPercent) =>
                      handleInlineLineUpdate(item.id, { markupPercent })
                    }
                  />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="text-[#64748B]">
                    Preț client:{' '}
                    <strong className="font-num font-semibold text-[#0F172A]">
                      {formatCurrency(calc.clientUnitPrice)}
                    </strong>{' '}
                    / {UNIT_LABELS[item.unit]}
                  </div>
                  <div className="flex flex-wrap items-center gap-3">
                    {calc.markupProfit > 0 && (
                      <span className="font-num font-medium text-[#059669]">
                        +{formatCurrency(calc.markupProfit)} adaos
                      </span>
                    )}
                    <span className="font-num text-sm font-bold text-[#0F172A]">
                      {formatCurrency(calc.clientTotal)}
                    </span>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    );
  };

  return (
    <section aria-labelledby={headingId} className="space-y-4 pb-24">
      <form
        id="quote-builder-form"
        onSubmit={handleSubmit}
        noValidate
        className="space-y-4"
      >
        {/* O singură foaie albă continuă (WYSIWYG) */}
        <div className="rounded-lg border border-[#E2E8F0] bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
          {/* Antet ofertă */}
          <div className="border-b border-[#E2E8F0] p-4 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setActiveTab('oferte')}
                className="inline-flex min-h-9 items-center gap-1.5 rounded-md px-1 text-xs font-medium text-[#64748B] transition-colors hover:text-[#0F172A]"
              >
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                Înapoi la Oferte
              </button>

              <span className="font-num rounded-md border border-[#E2E8F0] bg-[#F1F5F9] px-2.5 py-1 text-xs font-semibold text-[#0F172A]">
                {previewQuoteNumber}
              </span>
            </div>

            <div className="mt-3 flex flex-col justify-between gap-2 sm:flex-row sm:items-baseline">
              <div>
                <h1 id={headingId} className="text-xl font-bold tracking-tight text-[#0F172A]">
                  {editingQuote ? `Editează ${editingQuote.quoteNumber}` : 'Ofertă Nouă'}
                </h1>
                <p className="mt-0.5 text-xs text-[#64748B]">
                  Clientul vede doar prețurile finale cu adaosul inclus.
                </p>
              </div>
              {company.name && (
                <p className="text-xs font-medium text-[#64748B] sm:text-right">
                  {company.name}
                  {company.cui ? (
                    <>
                      {' '}
                      • <span className="font-num">{company.cui}</span>
                    </>
                  ) : null}
                </p>
              )}
            </div>

            {editingQuote && (
              <div className="mt-3 flex flex-wrap gap-1.5">
                {QUOTE_STATUSES.map((opt) => {
                  const isSelected = status === opt;
                  return (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => setStatus(opt)}
                      aria-pressed={isSelected}
                      className={`min-h-8 rounded-md border px-2.5 text-xs transition-colors ${
                        isSelected
                          ? 'border-[#0F172A] bg-[#F8FAFC] font-semibold text-[#0F172A]'
                          : 'border-[#E2E8F0] bg-white font-medium text-[#64748B] hover:border-[#CBD5E1] hover:text-[#0F172A]'
                      }`}
                    >
                      {STATUS_LABELS[opt]}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Date client și valabilitate */}
          <fieldset className="space-y-3.5 border-b border-[#E2E8F0] p-4 sm:p-6">
            <legend className="sr-only">Date client și valabilitate</legend>
            <p className="text-[11px] font-semibold tracking-[0.08em] text-[#64748B] uppercase">
              Date client și valabilitate
            </p>

            <div className="space-y-1">
              <label htmlFor="quote-client-name" className="block text-xs font-medium text-[#64748B]">
                Nume client <span className="text-rose-600" aria-hidden="true">*</span>
              </label>
              <input
                ref={clientNameRef}
                id="quote-client-name"
                name="clientName"
                type="text"
                required
                autoComplete="name"
                enterKeyHint="next"
                value={clientName}
                onChange={(e) => {
                  setClientName(e.target.value);
                  if (errors.clientName) setErrors((prev) => ({ ...prev, clientName: undefined }));
                }}
                aria-invalid={errors.clientName ? 'true' : undefined}
                placeholder="Ex: Andrei Popescu"
                className={`min-h-11 w-full rounded-[6px] border px-3 text-base text-[#0F172A] placeholder:text-[#94A3B8] focus-visible:border-[#2563EB] focus-visible:outline-none sm:text-sm ${
                  errors.clientName ? 'border-rose-500 bg-rose-50/40' : 'border-[#CBD5E1] bg-white'
                }`}
              />
              {errors.clientName && (
                <p className="text-xs font-medium text-rose-700">{errors.clientName}</p>
              )}
            </div>

            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
              <div className="space-y-1">
                <label htmlFor="quote-client-phone" className="block text-xs font-medium text-[#64748B]">
                  Telefon client <span className="text-rose-600" aria-hidden="true">*</span>
                </label>
                <input
                  ref={clientPhoneRef}
                  id="quote-client-phone"
                  name="clientPhone"
                  type="tel"
                  required
                  inputMode="tel"
                  autoComplete="tel"
                  enterKeyHint="next"
                  value={clientPhone}
                  onChange={(e) => {
                    setClientPhone(e.target.value);
                    if (errors.clientPhone) setErrors((prev) => ({ ...prev, clientPhone: undefined }));
                  }}
                  aria-invalid={errors.clientPhone ? 'true' : undefined}
                  placeholder="Ex: 0722 987 654"
                  className={`font-num min-h-11 w-full rounded-[6px] border px-3 text-base text-[#0F172A] placeholder:font-sans placeholder:text-[#94A3B8] focus-visible:border-[#2563EB] focus-visible:outline-none sm:text-sm ${
                    errors.clientPhone ? 'border-rose-500 bg-rose-50/40' : 'border-[#CBD5E1] bg-white'
                  }`}
                />
                {errors.clientPhone && (
                  <p className="text-xs font-medium text-rose-700">{errors.clientPhone}</p>
                )}
              </div>

              <div className="space-y-1">
                <label htmlFor="quote-validity" className="block text-xs font-medium text-[#64748B]">
                  Valabilitate (zile)
                </label>
                <div className="flex flex-wrap items-center gap-1.5">
                  <input
                    ref={validityRef}
                    id="quote-validity"
                    name="validityDays"
                    type="text"
                    inputMode="numeric"
                    value={validityInput}
                    onChange={(e) => {
                      setValidityInput(e.target.value);
                      if (errors.validityDays) {
                        setErrors((prev) => ({ ...prev, validityDays: undefined }));
                      }
                    }}
                    aria-invalid={errors.validityDays ? 'true' : undefined}
                    className={`font-num min-h-11 w-20 rounded-[6px] border px-3 text-base font-medium text-[#0F172A] focus-visible:border-[#2563EB] focus-visible:outline-none sm:text-sm ${
                      errors.validityDays ? 'border-rose-500 bg-rose-50/40' : 'border-[#CBD5E1] bg-white'
                    }`}
                  />
                  {VALIDITY_SHORTCUTS.map((days) => {
                    const selected = Number.parseInt(validityInput, 10) === days;
                    return (
                      <button
                        key={days}
                        type="button"
                        onClick={() => {
                          setValidityInput(String(days));
                          setErrors((prev) => ({ ...prev, validityDays: undefined }));
                        }}
                        aria-pressed={selected}
                        className={`font-num min-h-11 rounded-[6px] border px-3 text-xs transition-colors ${
                          selected
                            ? 'border-[#0F172A] bg-white font-bold text-[#0F172A]'
                            : 'border-[#CBD5E1] bg-white font-medium text-[#64748B] hover:text-[#0F172A]'
                        }`}
                      >
                        {days}z
                      </button>
                    );
                  })}
                </div>
                {errors.validityDays && (
                  <p className="text-xs font-medium text-rose-700">{errors.validityDays}</p>
                )}
              </div>
            </div>

            <div className="space-y-1">
              <label htmlFor="quote-client-address" className="block text-xs font-medium text-[#64748B]">
                Adresă lucrare <span className="font-normal">(opțional)</span>
              </label>
              <input
                id="quote-client-address"
                name="clientAddress"
                type="text"
                autoComplete="street-address"
                value={clientAddress}
                onChange={(e) => setClientAddress(e.target.value)}
                placeholder="Ex: Str. Lalelelor nr. 14, București"
                className="min-h-11 w-full rounded-[6px] border border-[#CBD5E1] bg-white px-3 text-base text-[#0F172A] placeholder:text-[#94A3B8] focus-visible:border-[#2563EB] focus-visible:outline-none sm:text-sm"
              />
            </div>
          </fieldset>

          {/* Materiale & Manoperă (Linii deviz) */}
          <section ref={itemsSectionRef} className="space-y-4 border-b border-[#E2E8F0] p-4 sm:p-6">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-[11px] font-semibold tracking-[0.08em] text-[#64748B] uppercase">
                Linii deviz (<span className="font-num">{items.length}</span>)
              </h2>
              {materialLinesCount > 0 && (
                <span className="text-xs text-[#64748B]">
                  <span className="font-num">{materialLinesCount}</span> mat. •{' '}
                  <span className="font-num">{items.length - materialLinesCount}</span> man.
                </span>
              )}
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setIsCatalogPickerOpen(true)}
                className="inline-flex min-h-11 items-center justify-center gap-2 rounded-md border border-[#CBD5E1] bg-white px-3 text-sm font-semibold text-[#0F172A] transition-colors hover:bg-[#F8FAFC] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB]"
              >
                <BookOpen className="h-4 w-4 text-[#64748B]" aria-hidden="true" />
                + Din Catalog
              </button>
              <button
                type="button"
                onClick={() => {
                  setEditingLine(null);
                  setIsManualModalOpen(true);
                }}
                className="inline-flex min-h-11 items-center justify-center gap-2 rounded-md border border-[#CBD5E1] bg-white px-3 text-sm font-semibold text-[#0F172A] transition-colors hover:bg-[#F8FAFC] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB]"
              >
                <Plus className="h-4 w-4 text-[#64748B]" aria-hidden="true" />
                + Linie Manuală
              </button>
            </div>

            {errors.items && (
              <p
                role="alert"
                className="flex items-center gap-2 rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700"
              >
                <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                {errors.items}
              </p>
            )}

            {items.length === 0 ? (
              <div className="rounded-md border border-dashed border-[#CBD5E1] bg-[#F8FAFC] p-6 text-center">
                <Package className="mx-auto h-8 w-8 text-[#94A3B8]" aria-hidden="true" />
                <p className="mt-2 text-sm font-semibold text-[#0F172A]">
                  Devizul nu are încă linii
                </p>
                <p className="mt-1 text-xs text-[#64748B]">
                  Apasă „+ Din Catalog” sau „+ Linie Manuală” pentru a adăuga materiale și manoperă.
                </p>
              </div>
            ) : (
              <div className="space-y-5">
                {renderLineGroup('Materiale', materialItems, totals.materialsSubtotal)}
                {renderLineGroup('Manoperă', laborItems, totals.laborSubtotal)}
              </div>
            )}
          </section>

          {/* Bandă sobră: Adaos ascuns materiale (calcul intern) */}
          <section className="border-b border-[#E2E8F0] p-4 sm:p-6">
            <div className="space-y-3 rounded-md border border-dashed border-[#94A3B8] bg-[#F1F5F9] p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="flex items-center gap-1.5 text-sm font-semibold text-[#0F172A]">
                    <Lock className="h-3.5 w-3.5 text-[#64748B]" aria-hidden="true" />
                    Adaos ascuns materiale
                  </h2>
                  <p className="text-[11px] font-medium text-[#64748B]">
                    Calcul intern — nu apare în PDF
                  </p>
                </div>
                <span className="font-num text-xs font-semibold text-[#059669]">
                  +{formatCurrency(totals.estimatedMarkupProfit)} profit
                </span>
              </div>

              <div className="grid grid-cols-3 gap-1.5 sm:grid-cols-6">
                {MARKUP_SHORTCUTS.map((pct) => {
                  const selected = defaultMaterialMarkup === pct;
                  return (
                    <button
                      key={pct}
                      type="button"
                      onClick={() => handleApplyGlobalMarkup(pct)}
                      aria-pressed={selected}
                      className={`font-num min-h-10 rounded-md border bg-white text-xs transition-colors ${
                        selected
                          ? 'border-[#0F172A] font-bold text-[#0F172A]'
                          : 'border-[#CBD5E1] font-medium text-[#64748B] hover:text-[#0F172A]'
                      }`}
                    >
                      {pct === 0 ? '0%' : `+${pct}%`}
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-end gap-2">
                <div className="space-y-1">
                  <label htmlFor="global-markup-input" className="block text-[11px] font-medium text-[#64748B]">
                    Adaos personalizat (%)
                  </label>
                  <input
                    id="global-markup-input"
                    type="text"
                    inputMode="decimal"
                    value={globalMarkupInput}
                    onChange={(e) => setGlobalMarkupInput(e.target.value)}
                    className="font-num min-h-10 w-24 rounded-[6px] border border-[#CBD5E1] bg-white px-3 text-base font-medium text-[#0F172A] focus-visible:border-[#2563EB] focus-visible:outline-none sm:text-sm"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => handleApplyGlobalMarkup()}
                  className="min-h-10 flex-1 rounded-md border border-[#0F172A] bg-white px-4 text-xs font-semibold text-[#0F172A] transition-colors hover:bg-[#F8FAFC] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB]"
                >
                  Aplică la toate materialele
                </button>
              </div>

              {markupFeedback && (
                <p role="status" className="text-xs font-medium text-[#0F172A]">
                  {markupFeedback}
                </p>
              )}
            </div>
          </section>

          {/* Opțiuni PDF și condiții */}
          <fieldset className="space-y-4 border-b border-[#E2E8F0] p-4 sm:p-6">
            <legend className="sr-only">Opțiuni PDF și condiții</legend>
            <p className="text-[11px] font-semibold tracking-[0.08em] text-[#64748B] uppercase">
              Opțiuni PDF și condiții
            </p>

            <div className="flex min-h-12 items-center justify-between gap-4 rounded-[6px] border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5">
              <label htmlFor="quote-hide-prices" className="flex-1 cursor-pointer">
                <span className="flex items-center gap-1.5 text-sm font-medium text-[#0F172A]">
                  <EyeOff className="h-4 w-4 text-[#64748B]" aria-hidden="true" />
                  Ascunde prețurile unitare în PDF
                </span>
                <span className="block text-xs text-[#64748B]">
                  Clientul vede doar subtotalul pe Materiale și Manoperă.
                </span>
              </label>
              <input
                id="quote-hide-prices"
                type="checkbox"
                checked={hideUnitPrices}
                onChange={(e) => setHideUnitPrices(e.target.checked)}
                className="h-5 w-10 shrink-0"
                {...({ switch: '' } as Record<string, string>)}
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="quote-terms" className="block text-xs font-medium text-[#64748B]">
                Condiții de plată
              </label>
              <textarea
                id="quote-terms"
                rows={2}
                value={terms}
                onChange={(e) => setTerms(e.target.value)}
                placeholder="Ex: 50% avans materiale, 50% la finalizarea lucrării."
                className="w-full rounded-[6px] border border-[#CBD5E1] bg-white px-3 py-2 text-base text-[#0F172A] placeholder:text-[#94A3B8] focus-visible:border-[#2563EB] focus-visible:outline-none sm:text-sm"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="quote-notes" className="block text-xs font-medium text-[#64748B]">
                Observații <span className="font-normal">(opțional)</span>
              </label>
              <textarea
                id="quote-notes"
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Ex: Durata lucrării estimată la 2 zile."
                className="w-full rounded-[6px] border border-[#CBD5E1] bg-white px-3 py-2 text-base text-[#0F172A] placeholder:text-[#94A3B8] focus-visible:border-[#2563EB] focus-visible:outline-none sm:text-sm"
              />
            </div>
          </fieldset>

          {/* Rezumat live deviz (parte din foaia albă) */}
          <section aria-label="Rezumat live al devizului" className="space-y-3 p-4 sm:p-6">
            <h2 className="text-[11px] font-semibold tracking-[0.08em] text-[#64748B] uppercase">
              Rezumat live deviz
            </h2>

            <dl className="space-y-2 text-sm">
              <div className="flex items-center justify-between">
                <dt className="text-[#64748B]">Total Materiale</dt>
                <dd className="font-num font-medium text-[#0F172A]">
                  {formatCurrency(totals.materialsSubtotal)}
                </dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-[#64748B]">Total Manoperă</dt>
                <dd className="font-num font-medium text-[#0F172A]">
                  {formatCurrency(totals.laborSubtotal)}
                </dd>
              </div>

              {totals.isVatPayer && (
                <>
                  <div className="flex items-center justify-between border-t border-[#E2E8F0] pt-2">
                    <dt className="text-[#64748B]">Subtotal fără TVA</dt>
                    <dd className="font-num font-medium text-[#0F172A]">
                      {formatCurrency(totals.subtotal)}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between">
                    <dt className="text-[#64748B]">
                      TVA (<span className="font-num">{totals.vatRate}%</span>)
                    </dt>
                    <dd className="font-num font-medium text-[#0F172A]">
                      {formatCurrency(totals.vatAmount)}
                    </dd>
                  </div>
                </>
              )}

              <div className="flex items-center justify-between border-t border-dashed border-[#CBD5E1] pt-2 text-xs">
                <dt className="text-[#64748B]">
                  Profit estimat din adaos (vizibil doar meșterului)
                </dt>
                <dd className="font-num font-semibold text-[#059669]">
                  +{formatCurrency(totals.estimatedMarkupProfit)}
                </dd>
              </div>

              <div className="flex items-baseline justify-between border-t border-[#0F172A] pt-3">
                <dt className="text-sm font-bold text-[#0F172A]">Total Client</dt>
                <dd className="font-num text-2xl font-bold text-[#0F172A]">
                  {formatCurrency(totals.total)}
                </dd>
              </div>
            </dl>
          </section>
        </div>

        {/* Sticky Footer curat, alb pur */}
        <div className="sticky bottom-[4.4rem] z-20 rounded-lg border border-[#E2E8F0] bg-white px-4 py-3 shadow-[0_-1px_4px_rgba(15,23,42,0.04)]">
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-[11px] text-[#64748B]">
                Total client {totals.isVatPayer ? `(cu TVA ${totals.vatRate}%)` : '(fără TVA)'}
              </p>
              <p className="font-num truncate text-xl font-bold leading-tight text-[#0F172A]">
                {formatCurrency(totals.total)}
              </p>
              <p className="font-num text-[11px] font-medium text-[#059669]">
                +{formatCurrency(totals.estimatedMarkupProfit)} adaos
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <button
                type="submit"
                onClick={() => {
                  openPdfAfterSaveRef.current = true;
                }}
                aria-label="Salvează și exportă PDF"
                title="PDF"
                className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-md border border-[#CBD5E1] bg-white px-3.5 text-sm font-semibold text-[#0F172A] transition-colors hover:bg-[#F8FAFC] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB]"
              >
                <FileDown className="h-4 w-4 text-[#64748B]" aria-hidden="true" />
                PDF
              </button>
              <button
                type="submit"
                onClick={() => {
                  openPdfAfterSaveRef.current = false;
                }}
                className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-md bg-[#2563EB] px-4 text-sm font-semibold text-white transition-colors hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB]"
              >
                <Save className="h-4 w-4" aria-hidden="true" />
                Salvează
              </button>
            </div>
          </div>
        </div>
      </form>

      <CatalogPickerModal
        isOpen={isCatalogPickerOpen}
        catalog={catalog}
        defaultMaterialMarkup={defaultMaterialMarkup}
        onClose={() => setIsCatalogPickerOpen(false)}
        onAddFromCatalog={handleAddFromCatalog}
      />

      <ManualLineModal
        isOpen={isManualModalOpen}
        editingLine={editingLine}
        defaultMaterialMarkup={defaultMaterialMarkup}
        onClose={() => {
          setIsManualModalOpen(false);
          setEditingLine(null);
        }}
        onSave={handleSaveManualLine}
      />
    </section>
  );
}
