import { useEffect, useId, useMemo, useRef, useState, type FormEvent } from 'react';
import { createPortal } from 'react-dom';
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
import { useLayoutBottomBarHost } from './Layout';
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
      <label htmlFor={id} className="font-label block text-[12px] text-[#4A5D8A]">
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
        className="font-body font-num min-h-10 w-full rounded-lg border-2 border-[#B8CAE6] bg-white px-2 text-[16px] text-[#00246D] focus-visible:border-[#00246D] focus-visible:outline-none"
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
  const bottomBarHost = useLayoutBottomBarHost();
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
          defaultQuantity: line.quantity,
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
      {/* Offer Header Card */}
      <div className="flex flex-col gap-2 rounded-xl border-2 border-[#B8CAE6] bg-white/90 p-4">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setActiveTab('oferte')}
            className="font-label inline-flex items-center gap-1 text-[14px] text-[#4A5D8A] hover:text-[#00246D]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Înapoi la Oferte
          </button>
          <span className="font-label font-num rounded-md border border-[#B8CAE6] bg-[#F6F9FE] px-2.5 py-0.5 text-[14px] text-[#00246D]">
            {previewQuoteNumber}
          </span>
        </div>

        <h1 id={headingId} className="font-display text-[30px] leading-[34px] text-[#00246D]">
          {editingQuote ? `Editează ${editingQuote.quoteNumber}` : 'Ofertă Nouă'}
        </h1>
        <p className="font-body text-[15px] text-[#4A5D8A]">
          Clientul vede doar prețurile finale cu adaosul inclus.
        </p>
        {company.name && (
          <p className="font-label border-t border-dashed border-[#B8CAE6] pt-2 text-[14px] text-[#4A5D8A]">
            {company.name}
            {company.cui ? ` • ${company.cui}` : ''}
          </p>
        )}

        {editingQuote && (
          <div className="flex flex-wrap gap-1.5 pt-1">
            {QUOTE_STATUSES.map((opt) => {
              const isSelected = status === opt;
              return (
                <button
                  key={opt}
                  type="button"
                  onClick={() => setStatus(opt)}
                  aria-pressed={isSelected}
                  className={`font-label min-h-8 rounded-lg px-2.5 text-[13px] transition-colors ${
                    isSelected
                      ? 'border-2 border-[#00246D] bg-[#E4EBFA] text-[#00246D]'
                      : 'border border-[#B8CAE6] bg-white text-[#4A5D8A] hover:border-[#00246D]'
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
        {/* Date client și valabilitate */}
        <fieldset className="flex flex-col gap-3 rounded-xl border-2 border-[#B8CAE6] bg-white/90 p-4">
          <legend className="sr-only">Date client și valabilitate</legend>
          <p className="font-label border-b border-dashed border-[#B8CAE6] pb-1.5 text-[14px] tracking-wide text-[#4A5D8A] uppercase">
            Date client și valabilitate
          </p>

          <div className="space-y-1">
            <label htmlFor="quote-client-name" className="font-label block text-[14px] text-[#0F214D]">
              Nume client <span className="text-[#BA1A1A]" aria-hidden="true">*</span>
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
              className={`font-body min-h-11 w-full rounded-xl border-2 bg-white px-3 text-[17px] text-[#00246D] placeholder:text-[#4A5D8A]/65 focus-visible:border-[#00246D] focus-visible:outline-none ${
                errors.clientName ? 'border-[#BA1A1A]' : 'border-[#B8CAE6]'
              }`}
            />
            {errors.clientName && (
              <p className="font-label text-[13px] text-[#BA1A1A]">{errors.clientName}</p>
            )}
          </div>

          <div className="space-y-1">
            <label htmlFor="quote-client-phone" className="font-label block text-[14px] text-[#0F214D]">
              Telefon client <span className="text-[#BA1A1A]" aria-hidden="true">*</span>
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
              className={`font-body font-num min-h-11 w-full rounded-xl border-2 bg-white px-3 text-[17px] text-[#00246D] placeholder:text-[#4A5D8A]/65 focus-visible:border-[#00246D] focus-visible:outline-none ${
                errors.clientPhone ? 'border-[#BA1A1A]' : 'border-[#B8CAE6]'
              }`}
            />
            {errors.clientPhone && (
              <p className="font-label text-[13px] text-[#BA1A1A]">{errors.clientPhone}</p>
            )}
          </div>

          <div className="space-y-1">
            <label htmlFor="quote-validity" className="font-label block text-[14px] text-[#0F214D]">
              Valabilitate (zile)
            </label>
            <div className="grid grid-cols-4 gap-2">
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
                className={`font-body font-num min-h-11 rounded-xl border-2 bg-white px-2 text-center text-[17px] text-[#00246D] focus-visible:border-[#00246D] focus-visible:outline-none ${
                  errors.validityDays ? 'border-[#BA1A1A]' : 'border-[#B8CAE6]'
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
                    className={`font-label min-h-11 rounded-xl text-[14px] transition-colors ${
                      selected
                        ? 'border-2 border-[#00246D] bg-[#E4EBFA] text-[#00246D]'
                        : 'border-2 border-[#B8CAE6] bg-white text-[#4A5D8A] hover:border-[#00246D]'
                    }`}
                  >
                    {days}z
                  </button>
                );
              })}
            </div>
            {errors.validityDays && (
              <p className="font-label text-[13px] text-[#BA1A1A]">{errors.validityDays}</p>
            )}
          </div>

          <div className="space-y-1">
            <label htmlFor="quote-client-address" className="font-label block text-[14px] text-[#0F214D]">
              Adresă lucrare (opțional)
            </label>
            <input
              id="quote-client-address"
              name="clientAddress"
              type="text"
              autoComplete="street-address"
              value={clientAddress}
              onChange={(e) => setClientAddress(e.target.value)}
              placeholder="Ex: Str. Lalelelor nr. 14, București"
              className="font-body min-h-11 w-full rounded-xl border-2 border-[#B8CAE6] bg-white px-3 text-[17px] text-[#00246D] placeholder:text-[#4A5D8A]/65 focus-visible:border-[#00246D] focus-visible:outline-none"
            />
          </div>
        </fieldset>

        {/* Adaos ascuns materiale */}
        <section className="space-y-3 rounded-xl border-2 border-dashed border-[#3B5598] bg-[#F6F9FE]/90 p-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h2 className="font-title flex items-center gap-1.5 text-[18px] text-[#00246D]">
                <Percent className="h-4 w-4" aria-hidden="true" />
                Adaos ascuns materiale
              </h2>
              <p className="font-label text-[13px] text-[#4A5D8A]">
                Calcul intern — vizibil doar pentru tine.
              </p>
            </div>
            <span className="font-label rounded-full border border-[#B8CAE6] bg-white px-2.5 py-0.5 text-[12px] text-[#1E6B43]">
              Privat
            </span>
          </div>

          <div className="grid grid-cols-3 gap-1.5">
            {MARKUP_SHORTCUTS.map((pct) => {
              const selected = defaultMaterialMarkup === pct;
              return (
                <button
                  key={pct}
                  type="button"
                  onClick={() => handleApplyGlobalMarkup(pct)}
                  aria-pressed={selected}
                  className={`font-label font-num min-h-10 rounded-lg text-[14px] transition-colors ${
                    selected
                      ? 'border-2 border-[#00246D] bg-[#E4EBFA] text-[#00246D]'
                      : 'border border-[#B8CAE6] bg-white text-[#4A5D8A] hover:border-[#00246D]'
                  }`}
                >
                  {pct === 0 ? '0%' : `+${pct}%`}
                </button>
              );
            })}
          </div>

          <div className="flex items-end gap-2">
            <div className="space-y-1">
              <label htmlFor="global-markup-input" className="font-label block text-[12px] text-[#4A5D8A]">
                Adaos (%)
              </label>
              <input
                id="global-markup-input"
                type="text"
                inputMode="decimal"
                value={globalMarkupInput}
                onChange={(e) => setGlobalMarkupInput(e.target.value)}
                className="font-body font-num min-h-10 w-20 rounded-xl border-2 border-[#B8CAE6] bg-white px-2 text-center text-[16px] text-[#00246D] focus-visible:border-[#00246D] focus-visible:outline-none"
              />
            </div>
            <button
              type="button"
              onClick={() => handleApplyGlobalMarkup()}
              className="font-label min-h-10 flex-1 rounded-xl border-2 border-[#3B5598] bg-white px-3 text-[15px] text-[#00246D] hover:bg-[#E4EBFA]"
            >
              Aplică la toate materialele
            </button>
          </div>

          {markupFeedback && (
            <p role="status" className="font-label text-[13px] text-[#1E6B43]">
              {markupFeedback}
            </p>
          )}
        </section>

        {/* Linii deviz */}
        <section
          ref={itemsSectionRef}
          className="flex flex-col gap-3 rounded-xl border-2 border-[#B8CAE6] bg-white/90 p-4"
        >
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-label text-[14px] tracking-wide text-[#4A5D8A] uppercase">
              Linii deviz ({items.length})
            </h2>
            {materialLinesCount > 0 && (
              <span className="font-label text-[13px] text-[#4A5D8A]">
                {materialLinesCount} mat. • {items.length - materialLinesCount} man.
              </span>
            )}
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setIsCatalogPickerOpen(true)}
              className="font-label inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl border-2 border-[#3B5598] bg-white px-2 text-[14px] text-[#00246D] hover:bg-[#F6F9FE]"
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
              className="font-label inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl border-2 border-[#3B5598] bg-white px-2 text-[14px] text-[#00246D] hover:bg-[#F6F9FE]"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              + Linie Manuală
            </button>
          </div>

          {errors.items && (
            <p
              role="alert"
              className="font-body flex items-center gap-2 rounded-xl border-2 border-[#BA1A1A] bg-[#FFDAD6]/50 px-3 py-2 text-[14px] text-[#93000A]"
            >
              <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
              {errors.items}
            </p>
          )}

          {items.length === 0 ? (
            <div className="flex flex-col items-center rounded-xl border-2 border-dashed border-[#B8CAE6] bg-[#F6F9FE]/60 p-6 text-center">
              <Package className="h-9 w-9 text-[#4A5D8A]" aria-hidden="true" />
              <p className="font-title mt-2 text-[20px] text-[#00246D]">
                Devizul nu are încă linii
              </p>
              <p className="font-body mt-1 text-[15px] text-[#4A5D8A]">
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
                    className="space-y-2.5 rounded-xl border-2 border-[#B8CAE6] bg-white p-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0 flex-1 space-y-1">
                        <p className="font-title text-[18px] leading-snug text-[#00246D]">
                          {item.name}
                        </p>
                        <span className="font-label inline-flex items-center gap-1 rounded-full border border-[#B8CAE6] bg-[#F6F9FE] px-2 py-0.5 text-[12px] text-[#4A5D8A]">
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
                          className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#B8CAE6] bg-white text-[#00246D] hover:border-[#00246D]"
                        >
                          <Pencil className="h-4 w-4" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRemoveLine(item.id)}
                          aria-label={`Șterge ${item.name}`}
                          className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#B8CAE6] bg-white text-[#BA1A1A] hover:border-[#BA1A1A]"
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

                    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-dashed border-[#B8CAE6] pt-2 text-[14px]">
                      <span className="font-body text-[#4A5D8A]">
                        Preț client:{' '}
                        <strong className="font-num text-[#00246D]">
                          {formatCurrency(calc.clientUnitPrice)}
                        </strong>{' '}
                        / {UNIT_LABELS[item.unit]}
                      </span>
                      <div className="flex items-center gap-2">
                        {calc.markupProfit > 0 && (
                          <span className="font-label font-num text-[13px] text-[#1E6B43]">
                            +{formatCurrency(calc.markupProfit)}
                          </span>
                        )}
                        <span className="font-headline font-num text-[22px] leading-none text-[#00246D]">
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

        {/* Opțiuni PDF și condiții */}
        <fieldset className="space-y-3 rounded-xl border-2 border-[#B8CAE6] bg-white/90 p-4">
          <legend className="sr-only">Opțiuni PDF și condiții</legend>
          <p className="font-label border-b border-dashed border-[#B8CAE6] pb-1.5 text-[14px] tracking-wide text-[#4A5D8A] uppercase">
            Opțiuni PDF și condiții
          </p>

          <div className="flex items-center justify-between gap-3 rounded-xl border-2 border-[#B8CAE6] bg-white px-3 py-2.5">
            <label htmlFor="quote-hide-prices" className="flex-1 cursor-pointer">
              <span className="font-title flex items-center gap-1.5 text-[17px] text-[#00246D]">
                <EyeOff className="h-4 w-4 text-[#4A5D8A]" aria-hidden="true" />
                Ascunde prețurile unitare în PDF
              </span>
              <span className="font-body block text-[14px] text-[#4A5D8A]">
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

          <div className="space-y-1">
            <label htmlFor="quote-terms" className="font-label block text-[14px] text-[#0F214D]">
              Condiții de plată
            </label>
            <textarea
              id="quote-terms"
              rows={2}
              value={terms}
              onChange={(e) => setTerms(e.target.value)}
              placeholder="Ex: 50% avans materiale, 50% la finalizarea lucrării."
              className="font-body w-full rounded-xl border-2 border-[#B8CAE6] bg-white px-3 py-2 text-[16px] text-[#00246D] placeholder:text-[#4A5D8A]/65 focus-visible:border-[#00246D] focus-visible:outline-none"
            />
          </div>

          <div className="space-y-1">
            <label htmlFor="quote-notes" className="font-label block text-[14px] text-[#0F214D]">
              Observații (opțional)
            </label>
            <textarea
              id="quote-notes"
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Ex: Durata lucrării estimată la 2 zile."
              className="font-body w-full rounded-xl border-2 border-[#B8CAE6] bg-white px-3 py-2 text-[16px] text-[#00246D] placeholder:text-[#4A5D8A]/65 focus-visible:border-[#00246D] focus-visible:outline-none"
            />
          </div>
        </fieldset>

        {/* Rezumat live deviz */}
        <section
          aria-label="Rezumat live al devizului"
          className="space-y-2 rounded-xl border-2 border-[#3B5598] bg-white/95 p-4"
        >
          <h2 className="font-label border-b border-dashed border-[#B8CAE6] pb-1.5 text-[14px] tracking-wide text-[#4A5D8A] uppercase">
            Rezumat live deviz
          </h2>

          <dl className="space-y-1.5 text-[16px]">
            <div className="flex justify-between">
              <dt className="text-[#4A5D8A]">Total Materiale</dt>
              <dd className="font-num text-[#00246D]">
                {formatCurrency(totals.materialsSubtotal)}
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-[#4A5D8A]">Total Manoperă</dt>
              <dd className="font-num text-[#00246D]">
                {formatCurrency(totals.laborSubtotal)}
              </dd>
            </div>

            {totals.isVatPayer && (
              <>
                <div className="flex justify-between border-t border-dashed border-[#B8CAE6] pt-1.5">
                  <dt className="text-[#4A5D8A]">Subtotal fără TVA</dt>
                  <dd className="font-num text-[#00246D]">
                    {formatCurrency(totals.subtotal)}
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-[#4A5D8A]">TVA ({totals.vatRate}%)</dt>
                  <dd className="font-num text-[#00246D]">
                    {formatCurrency(totals.vatAmount)}
                  </dd>
                </div>
              </>
            )}

            <div className="flex justify-between border-t border-dashed border-[#B8CAE6] pt-1.5">
              <dt className="text-[#1E6B43]">Profit estimat din adaos</dt>
              <dd className="font-num text-[#1E6B43]">
                +{formatCurrency(totals.estimatedMarkupProfit)}
              </dd>
            </div>

            <div className="flex items-baseline justify-between border-t-2 border-[#00246D] pt-2">
              <dt className="font-title text-[20px] text-[#00246D]">Total Client</dt>
              <dd className="font-headline font-num text-[30px] leading-none text-[#00246D]">
                {formatCurrency(totals.total)}
              </dd>
            </div>
          </dl>
        </section>

      </form>

      {/* Total Bar portaled into the locked flex slot above Bottom Nav */}
      {bottomBarHost &&
        createPortal(
          <div className="border-t-2 border-dashed border-[#B8CAE6] bg-[#FDFEFF]/95 px-4 py-2 backdrop-blur">
            <div className="flex items-center justify-between gap-2 rounded-xl border-2 border-[#3B5598] bg-white p-2.5">
              <div className="min-w-0">
                <p className="font-label truncate text-[12px] text-[#4A5D8A]">
                  Total client {totals.isVatPayer ? `(cu TVA ${totals.vatRate}%)` : '(fără TVA)'}
                </p>
                <p className="font-headline font-num truncate text-[24px] leading-tight text-[#00246D]">
                  {formatCurrency(totals.total)}
                </p>
                <p className="font-label font-num text-[12px] leading-none text-[#1E6B43]">
                  +{formatCurrency(totals.estimatedMarkupProfit)} adaos
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-1.5">
                <button
                  type="submit"
                  form="quote-builder-form"
                  onClick={() => {
                    openPdfAfterSaveRef.current = true;
                  }}
                  aria-label="Salvează și exportă PDF"
                  title="PDF"
                  className="font-label inline-flex min-h-10 items-center justify-center gap-1 rounded-xl border-2 border-[#3B5598] bg-white px-3 text-[15px] text-[#00246D] hover:bg-[#F6F9FE]"
                >
                  <FileDown className="h-4 w-4" aria-hidden="true" />
                  PDF
                </button>
                <button
                  type="submit"
                  form="quote-builder-form"
                  onClick={() => {
                    openPdfAfterSaveRef.current = false;
                  }}
                  className="font-label inline-flex min-h-10 items-center justify-center gap-1 rounded-xl border-2 border-[#00246D] bg-[#00246D] px-3.5 text-[15px] text-white hover:bg-[#1B3B8B]"
                >
                  <Save className="h-4 w-4" aria-hidden="true" />
                  Salvează
                </button>
              </div>
            </div>
          </div>,
          bottomBarHost,
        )}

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
