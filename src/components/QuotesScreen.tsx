import { useEffect, useId, useMemo, useRef, useState } from 'react';
import {
  CalendarDays,
  CheckCircle2,
  Copy,
  FileDown,
  FileText,
  MapPin,
  Pencil,
  Phone,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import type { Quote, QuoteStatus } from '../types';
import { calculateQuoteTotals, formatCurrency } from '../utils/calculations';
import { STATUS_LABELS } from '../utils/labels';
import { filterQuotes } from '../utils/quoteHelpers';
import { QuotePdfModal } from './QuotePdfModal';

type StatusFilter = 'toate' | QuoteStatus;

const QUOTE_STATUSES: QuoteStatus[] = ['ciorna', 'trimisa', 'acceptata', 'refuzata'];

interface QuotesScreenProps {
  flashMessage?: string | null;
  onDismissFlash?: () => void;
  initialPdfQuoteId?: string | null;
  onClearInitialPdfQuote?: () => void;
}

export function QuotesScreen({
  flashMessage,
  onDismissFlash,
  initialPdfQuoteId,
  onClearInitialPdfQuote,
}: QuotesScreenProps) {
  const quotes = useAppStore((state) => state.quotes);
  const company = useAppStore((state) => state.company);
  const startNewQuote = useAppStore((state) => state.startNewQuote);
  const openQuoteForEdit = useAppStore((state) => state.openQuoteForEdit);
  const updateQuoteStatus = useAppStore((state) => state.updateQuoteStatus);
  const duplicateQuote = useAppStore((state) => state.duplicateQuote);
  const deleteQuote = useAppStore((state) => state.deleteQuote);

  const headingId = useId();
  const searchId = useId();
  const deleteTitleId = useId();
  const deleteDialogRef = useRef<HTMLDialogElement>(null);

  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('toate');
  const [quoteToDelete, setQuoteToDelete] = useState<Quote | null>(null);
  const [pdfQuoteId, setPdfQuoteId] = useState<string | null>(
    initialPdfQuoteId ?? null,
  );
  const [localBanner, setLocalBanner] = useState<{
    message: string;
    openQuoteId?: string;
  } | null>(null);

  useEffect(() => {
    if (initialPdfQuoteId) {
      setPdfQuoteId(initialPdfQuoteId);
      onClearInitialPdfQuote?.();
    }
  }, [initialPdfQuoteId, onClearInitialPdfQuote]);

  useEffect(() => {
    const dialog = deleteDialogRef.current;
    if (!dialog) return;
    if (quoteToDelete && !dialog.open) {
      dialog.showModal();
    } else if (!quoteToDelete && dialog.open) {
      dialog.close();
    }
  }, [quoteToDelete]);

  const counts = useMemo(() => {
    const result: Record<StatusFilter, number> = {
      toate: quotes.length,
      ciorna: 0,
      trimisa: 0,
      acceptata: 0,
      refuzata: 0,
    };
    for (const quote of quotes) {
      result[quote.status] += 1;
    }
    return result;
  }, [quotes]);

  const filteredQuotes = useMemo(
    () => filterQuotes(quotes, query, statusFilter),
    [quotes, query, statusFilter],
  );

  const handleDuplicate = (quote: Quote) => {
    const duplicated = duplicateQuote(quote.id);
    if (duplicated) {
      onDismissFlash?.();
      setLocalBanner({
        message: `Oferta ${quote.quoteNumber} a fost duplicată ca ${duplicated.quoteNumber} (Ciornă).`,
        openQuoteId: duplicated.id,
      });
    }
  };

  const handleConfirmDelete = () => {
    if (quoteToDelete) {
      const deletedNumber = quoteToDelete.quoteNumber;
      deleteQuote(quoteToDelete.id);
      setQuoteToDelete(null);
      setLocalBanner({ message: `Oferta ${deletedNumber} a fost ștearsă.` });
    }
  };

  const activeBannerMessage = localBanner?.message ?? flashMessage ?? null;

  return (
    <section aria-labelledby={headingId} className="space-y-4">
      <div className="flex flex-col gap-3 rounded-lg border border-[#E2E8F0] bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)] sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 id={headingId} className="text-lg font-bold tracking-tight text-[#0F172A]">
            Oferte & Devize
          </h1>
          <p className="text-sm text-[#64748B]">
            <span className="font-num">{quotes.length}</span>{' '}
            {quotes.length === 1 ? 'ofertă salvată' : 'oferte salvate'} local.
          </p>
        </div>

        <button
          type="button"
          onClick={startNewQuote}
          className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-md bg-[#2563EB] px-4 text-sm font-semibold text-white transition-colors hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB]"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Ofertă Nouă
        </button>
      </div>

      <div aria-live="polite">
        {activeBannerMessage && (
          <div
            role="status"
            className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#E2E8F0] bg-white px-4 py-3 text-sm font-medium text-[#0F172A] shadow-[0_1px_2px_rgba(15,23,42,0.04)]"
          >
            <span className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-[#059669]" aria-hidden="true" />
              <span>{activeBannerMessage}</span>
            </span>
            <div className="flex items-center gap-2">
              {localBanner?.openQuoteId && (
                <button
                  type="button"
                  onClick={() => openQuoteForEdit(localBanner.openQuoteId!)}
                  className="min-h-8 rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-3 text-xs font-semibold text-[#0F172A] hover:bg-[#F1F5F9]"
                >
                  Deschide copia
                </button>
              )}
              <button
                type="button"
                aria-label="Închide mesajul"
                onClick={() => {
                  setLocalBanner(null);
                  onDismissFlash?.();
                }}
                className="inline-flex h-8 w-8 items-center justify-center rounded-md text-[#64748B] hover:bg-[#F1F5F9] hover:text-[#0F172A]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        )}
      </div>

      <search className="space-y-3 rounded-lg border border-[#E2E8F0] bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
        <div className="relative">
          <label htmlFor={searchId} className="visually-hidden">
            Caută oferte
          </label>
          <Search
            className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#64748B]"
            aria-hidden="true"
          />
          <input
            id={searchId}
            name="quotesSearch"
            type="search"
            autoCorrect="off"
            autoCapitalize="none"
            spellCheck={false}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Caută după client, număr ofertă, telefon, adresă..."
            className="min-h-11 w-full rounded-[6px] border border-[#CBD5E1] bg-white pr-10 pl-10 text-base text-[#0F172A] placeholder:text-[#94A3B8] focus-visible:border-[#2563EB] focus-visible:outline-none sm:text-sm"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Șterge căutarea"
              className="absolute top-1/2 right-1 inline-flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-md text-[#64748B] hover:bg-[#F1F5F9] hover:text-[#0F172A]"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>

        <div className="flex gap-4 overflow-x-auto border-t border-[#E2E8F0] pt-3">
          {(
            [
              { id: 'toate', label: 'Toate' },
              { id: 'ciorna', label: STATUS_LABELS.ciorna },
              { id: 'trimisa', label: STATUS_LABELS.trimisa },
              { id: 'acceptata', label: STATUS_LABELS.acceptata },
              { id: 'refuzata', label: STATUS_LABELS.refuzata },
            ] as const
          ).map((option) => {
            const isActive = statusFilter === option.id;
            return (
              <button
                key={option.id}
                type="button"
                onClick={() => setStatusFilter(option.id)}
                aria-pressed={isActive}
                className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap border-b-2 pb-1.5 text-xs transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB] ${
                  isActive
                    ? 'border-[#2563EB] font-semibold text-[#0F172A]'
                    : 'border-transparent font-medium text-[#64748B] hover:text-[#0F172A]'
                }`}
              >
                <span>{option.label}</span>
                <span className="font-num text-[11px] text-[#64748B]">
                  {counts[option.id]}
                </span>
              </button>
            );
          })}
        </div>
      </search>

      {filteredQuotes.length === 0 ? (
        <div className="rounded-lg border border-dashed border-[#CBD5E1] bg-white p-8 text-center">
          <FileText className="mx-auto h-9 w-9 text-[#94A3B8]" aria-hidden="true" />
          <p className="mt-3 text-base font-semibold text-[#0F172A]">
            Nicio ofertă găsită
          </p>
          <p className="mt-1 text-sm text-[#64748B]">
            {query || statusFilter !== 'toate'
              ? 'Încearcă un alt termen de căutare sau schimbă filtrul de status.'
              : 'Apasă „Ofertă Nouă” pentru a crea primul tău deviz.'}
          </p>
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            {(query || statusFilter !== 'toate') && (
              <button
                type="button"
                onClick={() => {
                  setQuery('');
                  setStatusFilter('toate');
                }}
                className="min-h-10 rounded-md border border-[#E2E8F0] bg-white px-4 text-sm font-medium text-[#0F172A] hover:bg-[#F8FAFC]"
              >
                Resetează filtrele
              </button>
            )}
            <button
              type="button"
              onClick={startNewQuote}
              className="min-h-10 rounded-md bg-[#2563EB] px-4 text-sm font-semibold text-white hover:bg-blue-700"
            >
              + Ofertă Nouă
            </button>
          </div>
        </div>
      ) : (
        <ul className="space-y-3" aria-label="Istoricul ofertelor">
          {filteredQuotes.map((quote) => {
            const totals = calculateQuoteTotals(quote.items, {
              isVatPayer: company.isVatPayer,
              vatRate: company.vatRate,
            });
            const formattedDate = new Intl.DateTimeFormat('ro-RO', {
              day: '2-digit',
              month: 'short',
              year: 'numeric',
            }).format(new Date(quote.createdAt));

            const matCount = quote.items.filter((i) => i.category === 'material').length;
            const labCount = quote.items.length - matCount;

            return (
              <li
                key={quote.id}
                className="space-y-3 rounded-lg border border-[#E2E8F0] bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)]"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-num inline-flex items-center gap-1.5 text-xs font-semibold text-[#0F172A]">
                        <FileText className="h-3.5 w-3.5 text-[#64748B]" aria-hidden="true" />
                        {quote.quoteNumber}
                      </span>
                      <span className="rounded-full border border-[#E2E8F0] bg-[#F1F5F9] px-2 py-0.5 text-[11px] font-medium text-[#475569]">
                        {STATUS_LABELS[quote.status]}
                      </span>
                    </div>
                    <h2 className="mt-1.5 text-base font-bold text-[#0F172A]">
                      {quote.clientName}
                    </h2>
                  </div>

                  <div className="shrink-0 text-right">
                    <p className="text-[11px] text-[#64748B]">Total client</p>
                    <p className="font-num text-lg font-bold text-[#0F172A]">
                      {formatCurrency(totals.total)}
                    </p>
                    {totals.isVatPayer && (
                      <p className="text-[10px] text-[#64748B]">
                        incl. TVA <span className="font-num">{totals.vatRate}%</span>
                      </p>
                    )}
                  </div>
                </div>

                <dl className="grid grid-cols-1 gap-1 border-t border-[#E2E8F0] pt-2.5 text-xs text-[#64748B] sm:grid-cols-2">
                  <div className="flex items-center gap-1.5">
                    <Phone className="h-3.5 w-3.5 shrink-0 text-[#94A3B8]" aria-hidden="true" />
                    <dt className="sr-only">Telefon</dt>
                    <dd className="font-num">{quote.clientPhone}</dd>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <CalendarDays className="h-3.5 w-3.5 shrink-0 text-[#94A3B8]" aria-hidden="true" />
                    <dt className="sr-only">Data ofertei</dt>
                    <dd>
                      {formattedDate} • val.{' '}
                      <span className="font-num">{quote.validityDays}</span> zile •{' '}
                      <span className="font-num">{matCount}</span> mat. /{' '}
                      <span className="font-num">{labCount}</span> man.
                    </dd>
                  </div>
                  {quote.clientAddress && (
                    <div className="flex items-center gap-1.5 sm:col-span-2">
                      <MapPin className="h-3.5 w-3.5 shrink-0 text-[#94A3B8]" aria-hidden="true" />
                      <dt className="sr-only">Adresă</dt>
                      <dd>{quote.clientAddress}</dd>
                    </div>
                  )}
                </dl>

                <div className="grid grid-cols-3 gap-2 border-y border-[#E2E8F0] py-2.5 text-center text-xs">
                  <div>
                    <p className="text-[#64748B]">Materiale</p>
                    <p className="font-num mt-0.5 font-semibold text-[#0F172A]">
                      {formatCurrency(totals.materialsSubtotal)}
                    </p>
                  </div>
                  <div className="border-x border-[#E2E8F0] px-1">
                    <p className="text-[#64748B]">Manoperă</p>
                    <p className="font-num mt-0.5 font-semibold text-[#0F172A]">
                      {formatCurrency(totals.laborSubtotal)}
                    </p>
                  </div>
                  <div>
                    <p className="text-[#64748B]">Profit adaos</p>
                    <p className="font-num mt-0.5 font-semibold text-[#059669]">
                      +{formatCurrency(totals.estimatedMarkupProfit)}
                    </p>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <p className="text-[11px] font-medium text-[#64748B]">
                    Schimbă rapid statusul:
                  </p>
                  <div className="grid grid-cols-4 gap-1.5">
                    {QUOTE_STATUSES.map((option) => {
                      const isCurrent = quote.status === option;
                      return (
                        <button
                          key={option}
                          type="button"
                          onClick={() => updateQuoteStatus(quote.id, option)}
                          aria-pressed={isCurrent}
                          className={`min-h-9 rounded-md border px-1 text-[11px] transition-colors focus-visible:outline-2 focus-visible:outline-[#2563EB] ${
                            isCurrent
                              ? 'border-[#0F172A] bg-[#F8FAFC] font-semibold text-[#0F172A]'
                              : 'border-[#E2E8F0] bg-white font-medium text-[#64748B] hover:border-[#CBD5E1] hover:text-[#0F172A]'
                          }`}
                        >
                          {STATUS_LABELS[option]}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setPdfQuoteId(quote.id)}
                    className="inline-flex min-h-10 flex-1 items-center justify-center gap-1.5 rounded-md bg-[#2563EB] px-3 text-sm font-semibold text-white transition-colors hover:bg-blue-700"
                  >
                    <FileDown className="h-4 w-4" aria-hidden="true" />
                    PDF / Trimite
                  </button>
                  <button
                    type="button"
                    onClick={() => openQuoteForEdit(quote.id)}
                    className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-md border border-[#E2E8F0] bg-white px-3.5 text-sm font-medium text-[#0F172A] transition-colors hover:bg-[#F8FAFC]"
                  >
                    <Pencil className="h-4 w-4 text-[#64748B]" aria-hidden="true" />
                    Editează
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDuplicate(quote)}
                    aria-label={`Duplică oferta ${quote.quoteNumber}`}
                    title="Duplică"
                    className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-md border border-[#E2E8F0] bg-white text-[#64748B] transition-colors hover:bg-[#F8FAFC] hover:text-[#0F172A]"
                  >
                    <Copy className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setQuoteToDelete(quote)}
                    aria-label={`Șterge oferta ${quote.quoteNumber}`}
                    title="Șterge"
                    className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-md border border-[#E2E8F0] bg-white text-[#64748B] transition-colors hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <QuotePdfModal quoteId={pdfQuoteId} onClose={() => setPdfQuoteId(null)} />

      <dialog
        ref={deleteDialogRef}
        aria-labelledby={deleteTitleId}
        onClose={() => {
          if (deleteDialogRef.current) {
            deleteDialogRef.current.returnValue = '';
          }
          setQuoteToDelete(null);
        }}
        className="m-auto w-[calc(100%-2rem)] max-w-sm rounded-lg border border-[#E2E8F0] bg-white p-5 text-[#0F172A] shadow-lg"
      >
        <h1 id={deleteTitleId} className="text-base font-bold text-[#0F172A]">
          Ștergi oferta?
        </h1>
        <p className="mt-2 text-sm text-[#64748B]">
          Oferta{' '}
          <strong className="font-num font-semibold text-[#0F172A]">
            {quoteToDelete?.quoteNumber}
          </strong>{' '}
          pentru {quoteToDelete?.clientName} va fi ștearsă definitiv din istoricul local.
        </p>
        <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button
            type="button"
            autoFocus
            onClick={() => setQuoteToDelete(null)}
            className="min-h-10 rounded-md border border-[#E2E8F0] bg-white px-4 text-sm font-medium text-[#0F172A] hover:bg-[#F8FAFC]"
          >
            Anulează
          </button>
          <button
            type="button"
            onClick={handleConfirmDelete}
            className="min-h-10 rounded-md bg-rose-600 px-4 text-sm font-semibold text-white hover:bg-rose-700"
          >
            Șterge oferta
          </button>
        </div>
      </dialog>
    </section>
  );
}
