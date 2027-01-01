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
      <div className="flex flex-col gap-3 rounded-xl border-2 border-[#B8CAE6] bg-white/90 p-4">
        <header className="flex flex-col gap-0.5">
          <h1 id={headingId} className="font-display text-[30px] leading-[34px] text-[#00246D]">
            Oferte & Devize
          </h1>
          <p className="font-body text-[15px] text-[#4A5D8A]">
            {quotes.length} {quotes.length === 1 ? 'ofertă salvată' : 'oferte salvate'} local.
          </p>
        </header>

        <button
          type="button"
          onClick={startNewQuote}
          className="font-label inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl border-2 border-[#00246D] bg-[#00246D] px-4 text-[16px] text-white transition-colors hover:bg-[#1B3B8B] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3B5598]"
        >
          <Plus className="h-5 w-5" aria-hidden="true" />
          Ofertă Nouă
        </button>
      </div>

      <div aria-live="polite">
        {activeBannerMessage && (
          <div
            role="status"
            className="flex flex-wrap items-center justify-between gap-2 rounded-xl border-2 border-[#1E6B43] bg-white/95 px-4 py-3 text-[15px] text-[#0F214D]"
          >
            <span className="flex items-center gap-2">
              <CheckCircle2 className="h-5 w-5 shrink-0 text-[#1E6B43]" aria-hidden="true" />
              <span>{activeBannerMessage}</span>
            </span>
            <div className="flex items-center gap-2">
              {localBanner?.openQuoteId && (
                <button
                  type="button"
                  onClick={() => openQuoteForEdit(localBanner.openQuoteId!)}
                  className="font-label min-h-9 rounded-lg border-2 border-[#1E6B43] bg-[#F6F9FE] px-3 text-[14px] text-[#1E6B43] hover:bg-[#E4EBFA]"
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
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#4A5D8A] hover:text-[#00246D]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        )}
      </div>

      <search className="flex flex-col gap-3 rounded-xl border-2 border-[#B8CAE6] bg-white/90 p-4">
        <div className="relative">
          <label htmlFor={searchId} className="visually-hidden">
            Caută oferte
          </label>
          <Search
            className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#4A5D8A]"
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
            placeholder="Caută după client, număr ofertă, telefon..."
            className="font-body min-h-11 w-full rounded-xl border-2 border-[#B8CAE6] bg-white pr-10 pl-10 text-[16px] text-[#00246D] placeholder:text-[#4A5D8A]/70 focus-visible:border-[#00246D] focus-visible:outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Șterge căutarea"
              className="absolute top-1/2 right-1 inline-flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg text-[#4A5D8A] hover:text-[#00246D]"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>

        <div className="flex items-center gap-4 overflow-x-auto border-b border-[#B8CAE6]">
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
                className={`font-label whitespace-nowrap border-b-2 pb-2 text-[14px] transition-colors focus-visible:outline-2 focus-visible:outline-[#3B5598] ${
                  isActive
                    ? 'border-[#00246D] text-[#00246D]'
                    : 'border-transparent text-[#4A5D8A] hover:text-[#00246D]'
                }`}
              >
                {option.label} <span className="font-num">{counts[option.id]}</span>
              </button>
            );
          })}
        </div>
      </search>

      {filteredQuotes.length === 0 ? (
        <div className="rounded-xl border-2 border-dashed border-[#B8CAE6] bg-[#F6F9FE]/70 p-8 text-center">
          <FileText className="mx-auto h-10 w-10 text-[#4A5D8A]" aria-hidden="true" />
          <p className="font-title mt-3 text-[20px] text-[#00246D]">
            Nicio ofertă găsită
          </p>
          <p className="font-body mt-1 text-[15px] text-[#4A5D8A]">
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
                className="font-label min-h-10 rounded-xl border-2 border-[#3B5598] bg-white px-4 text-[15px] text-[#00246D] hover:bg-[#F6F9FE]"
              >
                Resetează filtrele
              </button>
            )}
            <button
              type="button"
              onClick={startNewQuote}
              className="font-label min-h-10 rounded-xl border-2 border-[#00246D] bg-[#00246D] px-4 text-[15px] text-white hover:bg-[#1B3B8B]"
            >
              + Ofertă Nouă
            </button>
          </div>
        </div>
      ) : (
        <ul className="space-y-4" aria-label="Istoricul ofertelor">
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
                className="flex flex-col gap-3 rounded-xl border-2 border-[#3B5598] bg-white/90 p-4"
              >
                <div className="flex items-start justify-between gap-2 border-b border-dashed border-[#B8CAE6] pb-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-label font-num inline-flex items-center gap-1 text-[14px] text-[#00246D]">
                        <FileText className="h-4 w-4 text-[#4A5D8A]" aria-hidden="true" />
                        {quote.quoteNumber}
                      </span>
                      <span className="font-label rounded-full border border-[#B8CAE6] bg-[#E4EBFA] px-2.5 py-0.5 text-[12px] text-[#1B3B8B]">
                        {STATUS_LABELS[quote.status]}
                      </span>
                    </div>
                    <h2 className="font-headline mt-1 text-[28px] leading-[32px] text-[#00246D]">
                      {quote.clientName}
                    </h2>
                  </div>

                  <div className="shrink-0 text-right">
                    <p className="font-label text-[12px] text-[#4A5D8A]">Total client</p>
                    <p className="font-headline font-num whitespace-nowrap text-[24px] leading-[28px] text-[#00246D]">
                      {formatCurrency(totals.total)}
                    </p>
                    {totals.isVatPayer && (
                      <p className="font-label text-[11px] text-[#4A5D8A]">
                        incl. TVA {totals.vatRate}%
                      </p>
                    )}
                  </div>
                </div>

                <dl className="flex flex-col gap-1 text-[15px] text-[#4A5D8A]">
                  <div className="flex items-center gap-2">
                    <Phone className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <dt className="sr-only">Telefon</dt>
                    <dd className="font-num">{quote.clientPhone}</dd>
                  </div>
                  <div className="flex items-center gap-2">
                    <CalendarDays className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <dt className="sr-only">Data ofertei</dt>
                    <dd>
                      {formattedDate} • val. {quote.validityDays} zile • {matCount} mat. / {labCount} man.
                    </dd>
                  </div>
                  {quote.clientAddress && (
                    <div className="flex items-center gap-2">
                      <MapPin className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <dt className="sr-only">Adresă</dt>
                      <dd>{quote.clientAddress}</dd>
                    </div>
                  )}
                </dl>

                <div className="grid grid-cols-3 border-y border-dashed border-[#B8CAE6] py-2 text-center">
                  <div>
                    <p className="font-label text-[12px] text-[#4A5D8A]">Materiale</p>
                    <p className="font-body font-num text-[17px] text-[#00246D]">
                      {formatCurrency(totals.materialsSubtotal)}
                    </p>
                  </div>
                  <div className="border-x border-dashed border-[#B8CAE6]">
                    <p className="font-label text-[12px] text-[#4A5D8A]">Manoperă</p>
                    <p className="font-body font-num text-[17px] text-[#00246D]">
                      {formatCurrency(totals.laborSubtotal)}
                    </p>
                  </div>
                  <div>
                    <p className="font-label text-[12px] text-[#4A5D8A]">Profit adaos</p>
                    <p className="font-body font-num text-[17px] text-[#1E6B43]">
                      +{formatCurrency(totals.estimatedMarkupProfit)}
                    </p>
                  </div>
                </div>

                <div className="space-y-1">
                  <p className="font-label text-[12px] text-[#4A5D8A]">
                    Schimbă rapid statusul:
                  </p>
                  <div className="grid grid-cols-4 gap-1">
                    {QUOTE_STATUSES.map((option) => {
                      const isCurrent = quote.status === option;
                      return (
                        <button
                          key={option}
                          type="button"
                          onClick={() => updateQuoteStatus(quote.id, option)}
                          aria-pressed={isCurrent}
                          className={`font-label min-h-8 rounded-lg px-1 text-[13px] transition-colors focus-visible:outline-2 focus-visible:outline-[#3B5598] ${
                            isCurrent
                              ? 'border-2 border-[#00246D] bg-[#E4EBFA] text-[#00246D]'
                              : 'border border-[#B8CAE6] bg-white text-[#4A5D8A] hover:border-[#00246D]'
                          }`}
                        >
                          {STATUS_LABELS[option]}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="flex items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setPdfQuoteId(quote.id)}
                    className="font-label inline-flex min-h-10 flex-1 items-center justify-center gap-1.5 rounded-xl border-2 border-[#00246D] bg-[#00246D] px-3 text-[15px] text-white transition-colors hover:bg-[#1B3B8B]"
                  >
                    <FileDown className="h-4 w-4" aria-hidden="true" />
                    PDF / Trimite
                  </button>
                  <button
                    type="button"
                    onClick={() => openQuoteForEdit(quote.id)}
                    className="font-label inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl border-2 border-[#3B5598] bg-white px-3 text-[15px] text-[#00246D] transition-colors hover:bg-[#F6F9FE]"
                  >
                    <Pencil className="h-4 w-4" aria-hidden="true" />
                    Editează
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDuplicate(quote)}
                    aria-label={`Duplică oferta ${quote.quoteNumber}`}
                    title="Duplică"
                    className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border-2 border-[#B8CAE6] bg-white text-[#00246D] transition-colors hover:border-[#00246D]"
                  >
                    <Copy className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setQuoteToDelete(quote)}
                    aria-label={`Șterge oferta ${quote.quoteNumber}`}
                    title="Șterge"
                    className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border-2 border-[#B8CAE6] bg-white text-[#BA1A1A] transition-colors hover:border-[#BA1A1A] hover:bg-[#FFDAD6]/40"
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
        className="math-paper m-auto w-[calc(100%-2rem)] max-w-sm rounded-xl border-2 border-[#00246D] bg-white p-5 text-[#0F214D]"
      >
        <h1 id={deleteTitleId} className="font-display text-[28px] leading-tight text-[#00246D]">
          Ștergi oferta?
        </h1>
        <p className="font-body mt-2 text-[16px] text-[#4A5D8A]">
          Oferta{' '}
          <strong className="font-num text-[#00246D]">
            {quoteToDelete?.quoteNumber}
          </strong>{' '}
          pentru {quoteToDelete?.clientName} va fi ștearsă definitiv din caiet.
        </p>
        <div className="mt-5 flex gap-2 border-t border-dashed border-[#B8CAE6] pt-4">
          <button
            type="button"
            autoFocus
            onClick={() => setQuoteToDelete(null)}
            className="font-label min-h-11 flex-1 rounded-xl border-2 border-[#3B5598] bg-white px-4 text-[16px] text-[#00246D] hover:bg-[#F6F9FE]"
          >
            Anulează
          </button>
          <button
            type="button"
            onClick={handleConfirmDelete}
            className="font-label min-h-11 flex-1 rounded-xl border-2 border-[#BA1A1A] bg-[#BA1A1A] px-4 text-[16px] text-white hover:bg-[#93000A]"
          >
            Șterge
          </button>
        </div>
      </dialog>
    </section>
  );
}
