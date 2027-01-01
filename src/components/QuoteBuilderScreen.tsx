import { useEffect, useId, useMemo, useRef, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  BookOpen,
  EyeOff,
  FileDown,
  Package,
  Pencil,
  Percent,
  Plus,
  Save,
  Trash2,
  TrendingUp,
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
      <label htmlFor={id} className="block text-[11px] font-semibold text-slate-600">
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
        className="min-h-11 w-full rounded-xl border border-slate-300 bg-slate-50 px-2.5 text-base font-semibold text-slate-900 focus-visible:bg-white focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-blue-700"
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

  return (
    <section aria-labelledby={headingId} className="space-y-4">
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setActiveTab('oferte')}
            className="inline-flex min-h-10 items-center gap-1.5 rounded-xl px-2 text-sm font-semibold text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Înapoi la Oferte
          </button>

          <span className="rounded-full border border-slate-200 bg-slate-100 px-3 py-1 text-xs font-bold text-slate-800">
            {previewQuoteNumber}
          </span>
        </div>

        <h1 id={headingId} className="mt-2 text-xl font-bold tracking-tight text-slate-900">
          {editingQuote ? `Editează ${editingQuote.quoteNumber}` : 'Ofertă Nouă'}
        </h1>
        <p className="text-sm text-slate-600">
          Clientul vede doar prețurile finale cu adaosul inclus. Profitul rămâne vizibil doar pentru tine.
        </p>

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
                  className={`min-h-10 rounded-full border px-3 text-xs font-semibold transition-colors ${
                    isSelected
                      ? `${STATUS_BADGE_CLASSES[opt]} ring-2 ring-slate-900/20`
                      : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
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
        <fieldset className="space-y-3.5 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <legend className="px-1 text-sm font-bold text-slate-900">
            Date client și valabilitate
          </legend>

          <div className="space-y-1.5">
            <label htmlFor="quote-client-name" className="block text-sm font-semibold text-slate-800">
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
              className={`min-h-12 w-full rounded-xl border px-3.5 text-base text-slate-900 placeholder:text-slate-400 focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-blue-700 ${
                errors.clientName ? 'border-rose-500 bg-rose-50/40' : 'border-slate-300 bg-white'
              }`}
            />
            {errors.clientName && (
              <p className="text-sm font-medium text-rose-700">{errors.clientName}</p>
            )}
          </div>

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label htmlFor="quote-client-phone" className="block text-sm font-semibold text-slate-800">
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
                className={`min-h-12 w-full rounded-xl border px-3.5 text-base text-slate-900 placeholder:text-slate-400 focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-blue-700 ${
                  errors.clientPhone ? 'border-rose-500 bg-rose-50/40' : 'border-slate-300 bg-white'
                }`}
              />
              {errors.clientPhone && (
                <p className="text-sm font-medium text-rose-700">{errors.clientPhone}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <label htmlFor="quote-validity" className="block text-sm font-semibold text-slate-800">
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
                  className={`min-h-12 w-20 rounded-xl border px-3 text-base font-semibold text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-blue-700 ${
                    errors.validityDays ? 'border-rose-500 bg-rose-50/40' : 'border-slate-300 bg-white'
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
                      className={`min-h-12 rounded-xl border px-3 text-xs font-bold transition-colors ${
                        selected
                          ? 'border-slate-900 bg-slate-900 text-white'
                          : 'border-slate-300 bg-slate-50 text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      {days}z
                    </button>
                  );
                })}
              </div>
              {errors.validityDays && (
                <p className="text-sm font-medium text-rose-700">{errors.validityDays}</p>
              )}
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="quote-client-address" className="block text-sm font-semibold text-slate-800">
              Adresă lucrare <span className="font-normal text-slate-500">(opțional)</span>
            </label>
            <input
              id="quote-client-address"
              name="clientAddress"
              type="text"
              autoComplete="street-address"
              value={clientAddress}
              onChange={(e) => setClientAddress(e.target.value)}
              placeholder="Ex: Str. Lalelelor nr. 14, București"
              className="min-h-12 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-base text-slate-900 placeholder:text-slate-400 focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-blue-700"
            />
          </div>
        </fieldset>

        <section className="space-y-3 rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4 shadow-sm">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h2 className="flex items-center gap-1.5 text-sm font-bold text-emerald-950">
                <Percent className="h-4 w-4 text-emerald-700" aria-hidden="true" />
                Adaos ascuns materiale
              </h2>
              <p className="text-xs text-emerald-800">
                Vizibil doar pentru tine. Aplică rapid la toate materialele din deviz.
              </p>
            </div>
            <span className="shrink-0 rounded-full bg-emerald-200/80 px-2.5 py-0.5 text-[11px] font-bold text-emerald-900">
              Privat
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
                  className={`min-h-11 rounded-xl border text-sm font-bold transition-colors ${
                    selected
                      ? 'border-emerald-700 bg-emerald-700 text-white shadow-sm'
                      : 'border-emerald-300 bg-white text-emerald-900 hover:bg-emerald-100'
                  }`}
                >
                  {pct === 0 ? '0%' : `+${pct}%`}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-end gap-2">
            <div className="space-y-1">
              <label htmlFor="global-markup-input" className="block text-xs font-semibold text-emerald-900">
                Adaos personalizat (%)
              </label>
              <input
                id="global-markup-input"
                type="text"
                inputMode="decimal"
                value={globalMarkupInput}
                onChange={(e) => setGlobalMarkupInput(e.target.value)}
                className="min-h-11 w-24 rounded-xl border border-emerald-300 bg-white px-3 text-base font-bold text-slate-900 focus-visible:outline-2 focus-visible:outline-emerald-700"
              />
            </div>
            <button
              type="button"
              onClick={() => handleApplyGlobalMarkup()}
              className="min-h-11 flex-1 rounded-xl bg-emerald-700 px-4 text-sm font-bold text-white transition-colors hover:bg-emerald-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-800"
            >
              Aplică la toate materialele
            </button>
          </div>

          {markupFeedback && (
            <p role="status" className="text-xs font-semibold text-emerald-900">
              {markupFeedback}
            </p>
          )}
        </section>

        <section
          ref={itemsSectionRef}
          className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
        >
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-bold text-slate-900">
              Linii deviz ({items.length})
            </h2>
            {materialLinesCount > 0 && (
              <span className="text-xs font-medium text-slate-500">
                {materialLinesCount} mat. • {items.length - materialLinesCount} man.
              </span>
            )}
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => setIsCatalogPickerOpen(true)}
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-blue-700 px-3 text-sm font-bold text-white shadow-sm transition-colors hover:bg-blue-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
            >
              <BookOpen className="h-4 w-4" aria-hidden="true" />
              + Din Catalog
            </button>
            <button
              type="button"
              onClick={() => {
                setEditingLine(null);
                setIsManualModalOpen(true);
              }}
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-slate-300 bg-slate-50 px-3 text-sm font-bold text-slate-900 transition-colors hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              + Linie Manuală
            </button>
          </div>

          {errors.items && (
            <p
              role="alert"
              className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5 text-sm font-semibold text-rose-700"
            >
              <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
              {errors.items}
            </p>
          )}

          {items.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-6 text-center">
              <Package className="mx-auto h-9 w-9 text-slate-400" aria-hidden="true" />
              <p className="mt-2 text-sm font-bold text-slate-800">
                Devizul nu are încă linii
              </p>
              <p className="mt-1 text-xs text-slate-600">
                Apasă „+ Din Catalog” sau „+ Linie Manuală” pentru a adăuga materiale și manoperă.
              </p>
            </div>
          ) : (
            <ul className="space-y-3" aria-label="Liniile devizului">
              {items.map((item) => {
                const calc = calculateLineItem(item);
                const isMaterial = item.category === 'material';
                const Icon = isMaterial ? Package : Wrench;

                return (
                  <li
                    key={item.id}
                    className="space-y-3 rounded-2xl border border-slate-200 bg-white p-3.5 shadow-xs"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0 flex-1 space-y-1">
                        <p className="text-base font-bold leading-snug text-slate-900">
                          {item.name}
                        </p>
                        <span
                          className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold ${
                            isMaterial
                              ? 'border-blue-200 bg-blue-50 text-blue-800'
                              : 'border-amber-200 bg-amber-50 text-amber-800'
                          }`}
                        >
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
                          className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
                        >
                          <Pencil className="h-4 w-4" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRemoveLine(item.id)}
                          aria-label={`Șterge ${item.name}`}
                          className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100"
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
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

                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-50 px-3 py-2 text-xs">
                      <div className="text-slate-600">
                        Preț client:{' '}
                        <strong className="text-slate-900">
                          {formatCurrency(calc.clientUnitPrice)}
                        </strong>{' '}
                        / {UNIT_LABELS[item.unit]}
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        {calc.markupProfit > 0 && (
                          <span className="rounded-full bg-emerald-100 px-2 py-0.5 font-bold text-emerald-800">
                            +{formatCurrency(calc.markupProfit)} adaos
                          </span>
                        )}
                        <span className="text-sm font-bold text-slate-900">
                          {formatCurrency(calc.clientTotal)}
                        </span>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <fieldset className="space-y-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <legend className="px-1 text-sm font-bold text-slate-900">
            Opțiuni PDF și condiții
          </legend>

          <div className="flex min-h-14 items-center justify-between gap-4 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5">
            <label htmlFor="quote-hide-prices" className="flex-1 cursor-pointer">
              <span className="flex items-center gap-1.5 text-sm font-semibold text-slate-900">
                <EyeOff className="h-4 w-4 text-slate-600" aria-hidden="true" />
                Ascunde prețurile unitare în PDF
              </span>
              <span className="block text-xs text-slate-600">
                Clientul vede doar subtotalul pe Materiale și Manoperă.
              </span>
            </label>
            <input
              id="quote-hide-prices"
              type="checkbox"
              checked={hideUnitPrices}
              onChange={(e) => setHideUnitPrices(e.target.checked)}
              className="h-6 w-11 shrink-0"
              {...({ switch: '' } as Record<string, string>)}
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="quote-terms" className="block text-sm font-semibold text-slate-800">
              Condiții de plată
            </label>
            <textarea
              id="quote-terms"
              rows={2}
              value={terms}
              onChange={(e) => setTerms(e.target.value)}
              placeholder="Ex: 50% avans materiale, 50% la finalizarea lucrării."
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-base text-slate-900 placeholder:text-slate-400 focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-blue-700"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="quote-notes" className="block text-sm font-semibold text-slate-800">
              Observații <span className="font-normal text-slate-500">(opțional)</span>
            </label>
            <textarea
              id="quote-notes"
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Ex: Durata lucrării estimată la 2 zile."
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-base text-slate-900 placeholder:text-slate-400 focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-blue-700"
            />
          </div>
        </fieldset>

        <section
          aria-label="Rezumat live al devizului"
          className="space-y-3 rounded-2xl border border-slate-800 bg-slate-900 p-4 text-white shadow-md"
        >
          <h2 className="text-sm font-bold tracking-wide text-slate-300 uppercase">
            Rezumat live deviz
          </h2>

          <dl className="space-y-2 text-sm">
            <div className="flex items-center justify-between">
              <dt className="text-slate-300">Total Materiale</dt>
              <dd className="font-semibold text-white">
                {formatCurrency(totals.materialsSubtotal)}
              </dd>
            </div>
            <div className="flex items-center justify-between">
              <dt className="text-slate-300">Total Manoperă</dt>
              <dd className="font-semibold text-white">
                {formatCurrency(totals.laborSubtotal)}
              </dd>
            </div>

            {totals.isVatPayer && (
              <>
                <div className="flex items-center justify-between border-t border-slate-700 pt-2">
                  <dt className="text-slate-300">Subtotal fără TVA</dt>
                  <dd className="font-semibold text-white">
                    {formatCurrency(totals.subtotal)}
                  </dd>
                </div>
                <div className="flex items-center justify-between">
                  <dt className="text-slate-300">TVA ({totals.vatRate}%)</dt>
                  <dd className="font-semibold text-white">
                    {formatCurrency(totals.vatAmount)}
                  </dd>
                </div>
              </>
            )}

            <div className="flex items-center justify-between rounded-xl border border-emerald-500/40 bg-emerald-500/15 px-3 py-2">
              <dt className="flex items-center gap-1.5 text-xs font-semibold text-emerald-200">
                <TrendingUp className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>
                  Profit estimat din adaos
                  <span className="block text-[10px] font-normal text-emerald-300/90">
                    Vizibil doar meșterului
                  </span>
                </span>
              </dt>
              <dd className="text-base font-bold text-emerald-300">
                +{formatCurrency(totals.estimatedMarkupProfit)}
              </dd>
            </div>

            <div className="flex items-center justify-between border-t border-slate-700 pt-3">
              <dt className="text-base font-bold text-white">Total Client</dt>
              <dd className="text-2xl font-extrabold text-amber-400">
                {formatCurrency(totals.total)}
              </dd>
            </div>
          </dl>
        </section>

        <div className="sticky bottom-[4.75rem] z-20 -mx-1 rounded-2xl border border-slate-200 bg-white/95 p-3 shadow-lg backdrop-blur">
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-[11px] font-semibold text-slate-500">
                Total client {totals.isVatPayer ? `(cu TVA ${totals.vatRate}%)` : '(fără TVA)'}
              </p>
              <p className="truncate text-lg font-extrabold text-slate-900">
                {formatCurrency(totals.total)}
              </p>
              <p className="text-[11px] font-bold text-emerald-700">
                Profit adaos: +{formatCurrency(totals.estimatedMarkupProfit)}
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-1.5">
              <button
                type="submit"
                onClick={() => {
                  openPdfAfterSaveRef.current = true;
                }}
                aria-label="Salvează și exportă PDF"
                title="Salvează & PDF"
                className="inline-flex min-h-12 items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-3 text-sm font-bold text-white shadow-sm transition-colors hover:bg-emerald-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
              >
                <FileDown className="h-4 w-4" aria-hidden="true" />
                <span className="hidden sm:inline">Salvează &amp; PDF</span>
                <span className="sm:hidden">PDF</span>
              </button>
              <button
                type="submit"
                onClick={() => {
                  openPdfAfterSaveRef.current = false;
                }}
                className="inline-flex min-h-12 items-center justify-center gap-1.5 rounded-xl bg-blue-700 px-3.5 text-sm font-bold text-white shadow-sm transition-colors hover:bg-blue-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
              >
                <Save className="h-4 w-4" aria-hidden="true" />
                {editingQuote ? 'Salvează' : 'Salvează'}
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
