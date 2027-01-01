import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { Copy, FileDown, Plus, Search, Trash2, X } from 'lucide-react';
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
        message: `Oferta ${quote.quoteNumber} a fost duplicată ca #${duplicated.quoteNumber}.`,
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
    <section aria-labelledby={headingId} className="space-y-3">
      <div aria-live="polite">
        {activeBannerMessage && (
          <div
            role="status"
            className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-emerald-200 bg-emerald-50/70 px-4 py-2.5 text-xs font-medium text-emerald-900"
          >
            <span>{activeBannerMessage}</span>
            <div className="flex items-center gap-3">
              {localBanner?.openQuoteId && (
                <button
                  type="button"
                  onClick={() => openQuoteForEdit(localBanner.openQuoteId!)}
                  className="font-semibold text-[#059669] underline underline-offset-2"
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
                className="text-emerald-700 hover:text-emerald-950"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        )}
      </div>

      <div className="paper-sheet rounded-lg px-5 py-6 sm:px-8 sm:py-8">
        <div className="flex items-baseline justify-between gap-4 border-b border-[#E2E8F0] pb-4">
          <div>
            <h1 id={headingId} className="text-lg font-semibold tracking-tight text-[#0F172A]">
              Registru oferte
            </h1>
            <p className="mt-0.5 text-xs text-[#64748B]">
              <span className="font-num">{quotes.length}</span>{' '}
              {quotes.length === 1 ? 'ofertă salvată' : 'oferte salvate'} local
            </p>
          </div>
          <button
            type="button"
            onClick={startNewQuote}
            className="inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-md bg-[#2563EB] px-3 text-xs font-semibold text-white transition-colors hover:bg-blue-700"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            Ofertă nouă
          </button>
        </div>

        <search className="space-y-3 border-b border-[#E2E8F0] py-4">
          <div className="relative">
            <label htmlFor={searchId} className="visually-hidden">
              Caută oferte
            </label>
            <Search
              className="pointer-events-none absolute top-1/2 left-0 h-4 w-4 -translate-y-1/2 text-[#94A3B8]"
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
              placeholder="Caută client, număr ofertă, telefon..."
              className="min-h-10 w-full border-b border-[#E2E8F0] bg-transparent pr-8 pl-6 text-base text-[#0F172A] placeholder:text-slate-400 focus-visible:border-[#2563EB] focus-visible:outline-none sm:text-sm"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Șterge căutarea"
                className="absolute top-1/2 right-0 -translate-y-1/2 p-1.5 text-[#64748B] hover:text-[#0F172A]"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            )}
          </div>

          <div className="flex gap-4 overflow-x-auto text-xs">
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
                  className={`shrink-0 whitespace-nowrap pb-1 transition-colors ${
                    isActive
                      ? 'border-b-2 border-[#0F172A] font-semibold text-[#0F172A]'
                      : 'text-[#64748B] hover:text-[#0F172A]'
                  }`}
                >
                  {option.label}{' '}
                  <span className="font-num text-[11px] text-[#94A3B8]">
                    {counts[option.id]}
                  </span>
                </button>
              );
            })}
          </div>
        </search>

        {filteredQuotes.length === 0 ? (
          <div className="py-12 text-center text-sm text-[#64748B]">
            <p>Nicio ofertă găsită.</p>
            {(query || statusFilter !== 'toate') && (
              <button
                type="button"
                onClick={() => {
                  setQuery('');
                  setStatusFilter('toate');
                }}
                className="mt-2 text-xs font-medium text-[#2563EB] hover:underline"
              >
                Resetează filtrele
              </button>
            )}
          </div>
        ) : (
          <ul className="divide-y divide-[#E2E8F0]" aria-label="Istoricul ofertelor">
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

              return (
                <li key={quote.id} className="space-y-2.5 py-4">
                  <div className="flex items-start justify-between gap-4">
                    <button
                      type="button"
                      onClick={() => openQuoteForEdit(quote.id)}
                      className="min-w-0 flex-1 text-left focus-visible:outline-none"
                    >
                      <div className="flex flex-wrap items-baseline gap-2">
                        <span className="font-num text-xs font-semibold text-[#64748B]">
                          #{quote.quoteNumber}
                        </span>
                        <span className="text-[11px] text-[#94A3B8]">
                          {formattedDate}
                        </span>
                      </div>
                      <h2 className="mt-0.5 text-[15px] font-semibold text-[#0F172A] hover:text-[#2563EB]">
                        {quote.clientName}
                      </h2>
                      <p className="mt-0.5 text-xs text-[#64748B]">
                        <span className="font-num">{quote.clientPhone}</span>
                        {quote.clientAddress ? ` · ${quote.clientAddress}` : ''}
                      </p>
                    </button>

                    <div className="shrink-0 text-right">
                      <p className="font-num text-[15px] font-semibold text-[#0F172A]">
                        {formatCurrency(totals.total)}
                      </p>
                      {totals.estimatedMarkupProfit > 0 && (
                        <p className="font-num text-[11px] text-[#059669]">
                          +{formatCurrency(totals.estimatedMarkupProfit)} adaos
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-2">
                      <label htmlFor={`status-${quote.id}`} className="visually-hidden">
                        Status {quote.quoteNumber}
                      </label>
                      <select
                        id={`status-${quote.id}`}
                        value={quote.status}
                        onChange={(e) =>
                          updateQuoteStatus(quote.id, e.target.value as QuoteStatus)
                        }
                        className="rounded border border-[#E2E8F0] bg-[#F8FAFC] px-2 py-1 text-[11px] font-medium text-[#0F172A] focus-visible:border-[#2563EB] focus-visible:outline-none"
                      >
                        {QUOTE_STATUSES.map((option) => (
                          <option key={option} value={option}>
                            {STATUS_LABELS[option]}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => openQuoteForEdit(quote.id)}
                        className="font-medium text-[#64748B] hover:text-[#0F172A] hover:underline"
                      >
                        Deschide
                      </button>
                      <button
                        type="button"
                        onClick={() => setPdfQuoteId(quote.id)}
                        className="inline-flex items-center gap-1 font-semibold text-[#2563EB] hover:underline"
                      >
                        <FileDown className="h-3.5 w-3.5" aria-hidden="true" />
                        PDF
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDuplicate(quote)}
                        aria-label={`Duplică oferta ${quote.quoteNumber}`}
                        title="Duplică"
                        className="text-[#64748B] hover:text-[#0F172A]"
                      >
                        <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setQuoteToDelete(quote)}
                        aria-label={`Șterge oferta ${quote.quoteNumber}`}
                        title="Șterge"
                        className="text-[#94A3B8] hover:text-rose-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>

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
        className="m-auto w-[calc(100%-2rem)] max-w-sm rounded-lg border border-[#E2E8F0] bg-white p-5 text-[#0F172A] shadow-xl"
      >
        <h1 id={deleteTitleId} className="text-base font-semibold text-[#0F172A]">
          Ștergi oferta?
        </h1>
        <p className="mt-2 text-sm text-[#64748B]">
          Oferta{' '}
          <strong className="font-num font-semibold text-[#0F172A]">
            #{quoteToDelete?.quoteNumber}
          </strong>{' '}
          va fi ștearsă definitiv din registrul local.
        </p>
        <div className="mt-5 flex justify-end gap-2">
          <button
            type="button"
            autoFocus
            onClick={() => setQuoteToDelete(null)}
            className="min-h-10 rounded-md border border-[#E2E8F0] bg-white px-4 text-xs font-medium text-[#0F172A] hover:bg-[#F8FAFC]"
          >
            Anulează
          </button>
          <button
            type="button"
            onClick={handleConfirmDelete}
            className="min-h-10 rounded-md bg-rose-600 px-4 text-xs font-semibold text-white hover:bg-rose-700"
          >
            Șterge
          </button>
        </div>
      </dialog>
    </section>
  );
}
