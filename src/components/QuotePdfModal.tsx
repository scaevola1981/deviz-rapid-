import { useEffect, useId, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Download,
  ExternalLink,
  EyeOff,
  FileText,
  Loader2,
  Send,
  Share2,
  ShieldCheck,
  X,
} from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import type { Quote } from '../types';
import { calculateQuoteTotals, formatCurrency } from '../utils/calculations';
import {
  buildShareMessageText,
  buildWhatsAppMessageUrl,
  downloadPdfBlob,
  shareQuotePdf,
} from '../utils/sharePdf';

interface QuotePdfModalProps {
  quoteId: string | null;
  onClose: () => void;
}

export function QuotePdfModal({ quoteId, onClose }: QuotePdfModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const hideSwitchId = useId();

  const quotes = useAppStore((state) => state.quotes);
  const company = useAppStore((state) => state.company);
  const updateQuote = useAppStore((state) => state.updateQuote);
  const updateQuoteStatus = useAppStore((state) => state.updateQuoteStatus);

  const quote: Quote | null = useMemo(
    () => (quoteId ? quotes.find((item) => item.id === quoteId) ?? null : null),
    [quoteId, quotes],
  );

  const totals = useMemo(() => {
    if (!quote) return null;
    return calculateQuoteTotals(quote.items, {
      isVatPayer: company.isVatPayer,
      vatRate: company.vatRate,
    });
  }, [quote, company.isVatPayer, company.vatRate]);

  const [busyAction, setBusyAction] = useState<'download' | 'share' | null>(null);
  const [feedback, setFeedback] = useState<{
    kind: 'success' | 'info' | 'error';
    message: string;
    showWhatsAppFallback?: boolean;
  } | null>(null);
  const [didExport, setDidExport] = useState(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (quote) {
      setFeedback(null);
      setDidExport(false);
      setBusyAction(null);
      if (!dialog.open) {
        dialog.showModal();
      }
    } else if (dialog.open) {
      dialog.close();
    }
  }, [quote?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleClose = () => {
    if (dialogRef.current) {
      dialogRef.current.returnValue = '';
    }
    onClose();
  };

  const handleToggleHidePrices = (checked: boolean) => {
    if (!quote) return;
    updateQuote(quote.id, { hideUnitPrices: checked });
    setFeedback(null);
  };

  const handleDownload = async () => {
    if (!quote || busyAction) return;
    setBusyAction('download');
    setFeedback(null);

    try {
      const { generateQuotePdfBlob } = await import('../pdf/generateQuotePdf');
      const { blob, filename } = generateQuotePdfBlob(quote, company);
      downloadPdfBlob(blob, filename);
      setDidExport(true);
      setFeedback({
        kind: 'success',
        message: `PDF descărcat: ${filename}`,
      });
    } catch (error) {
      setFeedback({
        kind: 'error',
        message:
          error instanceof Error
            ? `Nu am putut genera PDF-ul: ${error.message}`
            : 'Nu am putut genera PDF-ul.',
      });
    } finally {
      setBusyAction(null);
    }
  };

  const handleShare = async () => {
    if (!quote || !totals || busyAction) return;
    setBusyAction('share');
    setFeedback(null);

    try {
      const { generateQuotePdfBlob } = await import('../pdf/generateQuotePdf');
      const { blob, filename } = generateQuotePdfBlob(quote, company);
      const totalFormatted = formatCurrency(totals.total);

      const outcome = await shareQuotePdf({
        blob,
        filename,
        quote,
        company,
        totalFormatted,
      });

      if (outcome === 'shared') {
        setDidExport(true);
        setFeedback({
          kind: 'success',
          message: 'Oferta PDF a fost partajată cu succes.',
        });
      } else if (outcome === 'downloaded') {
        setDidExport(true);
        setFeedback({
          kind: 'info',
          message:
            'Browserul nu suportă partajarea directă de fișiere — PDF-ul a fost descărcat ca să îl poți atașa pe WhatsApp.',
          showWhatsAppFallback: true,
        });
      }
    } catch (error) {
      setFeedback({
        kind: 'error',
        message:
          error instanceof Error
            ? `Nu am putut partaja PDF-ul: ${error.message}`
            : 'Nu am putut partaja PDF-ul.',
      });
    } finally {
      setBusyAction(null);
    }
  };

  const handleMarkSent = () => {
    if (!quote) return;
    updateQuoteStatus(quote.id, 'trimisa');
    setFeedback({
      kind: 'success',
      message: `Oferta ${quote.quoteNumber} a fost marcată ca Trimisă.`,
    });
  };

  const whatsAppUrl =
    quote && totals
      ? buildWhatsAppMessageUrl(
          quote.clientPhone,
          buildShareMessageText(quote, company, formatCurrency(totals.total)),
        )
      : '';

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onClose={handleClose}
      className="math-paper m-auto w-[calc(100%-1.5rem)] max-w-md rounded-xl border-2 border-[#00246D] bg-[#FDFEFF] p-0 text-[#0F214D] shadow-none"
    >
      {quote && totals && (
        <div>
          <div className="flex items-center justify-between border-b-2 border-dashed border-[#B8CAE6] bg-white/85 px-5 py-3.5">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl border-2 border-[#3B5598] bg-[#F6F9FE] text-[#00246D]">
                <FileText className="h-4 w-4" aria-hidden="true" />
              </div>
              <div>
                <h1 id={titleId} className="font-display text-[26px] leading-none font-bold text-[#00246D]">
                  Exportă și trimite PDF
                </h1>
                <p className="font-num mt-0.5 text-xs text-[#4A5D8A]">
                  {quote.quoteNumber} • {quote.clientName}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleClose}
              aria-label="Închide"
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl border-2 border-transparent text-[#4A5D8A] transition-colors hover:border-[#B8CAE6] hover:bg-[#E4EBFA] hover:text-[#00246D]"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>

          <div className="space-y-4 p-5">
            <dl className="space-y-1.5 rounded-xl border-2 border-[#B8CAE6] bg-white/90 p-3.5 text-sm">
              <div className="flex items-center justify-between">
                <dt className="text-[#4A5D8A]">Materiale</dt>
                <dd className="font-num text-[#0F214D]">
                  {formatCurrency(totals.materialsSubtotal)}
                </dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-[#4A5D8A]">Manoperă</dt>
                <dd className="font-num text-[#0F214D]">
                  {formatCurrency(totals.laborSubtotal)}
                </dd>
              </div>
              {totals.isVatPayer && (
                <div className="flex items-center justify-between">
                  <dt className="text-[#4A5D8A]">TVA ({totals.vatRate}%)</dt>
                  <dd className="font-num text-[#0F214D]">
                    {formatCurrency(totals.vatAmount)}
                  </dd>
                </div>
              )}
              <div className="flex items-center justify-between border-t-2 border-dashed border-[#B8CAE6] pt-2">
                <dt className="text-[#00246D]">Total client</dt>
                <dd className="font-num text-lg text-[#00246D]">
                  {formatCurrency(totals.total)}
                </dd>
              </div>
            </dl>

            <div className="flex min-h-14 items-center justify-between gap-3 rounded-xl border-2 border-[#B8CAE6] bg-white/95 px-3.5 py-2.5">
              <label htmlFor={hideSwitchId} className="flex-1 cursor-pointer">
                <span className="flex items-center gap-1.5 text-sm text-[#00246D]">
                  <EyeOff className="h-4 w-4 text-[#4A5D8A]" aria-hidden="true" />
                  Ascunde prețurile unitare în PDF
                </span>
                <span className="block text-xs text-[#4A5D8A]">
                  {quote.hideUnitPrices
                    ? 'Se afișează doar totalul pe Materiale și Manoperă.'
                    : 'Se afișează prețul unitar și totalul fiecărei linii.'}
                </span>
              </label>
              <input
                id={hideSwitchId}
                type="checkbox"
                checked={quote.hideUnitPrices}
                onChange={(e) => handleToggleHidePrices(e.target.checked)}
                className="h-6 w-11 shrink-0"
                {...({ switch: '' } as Record<string, string>)}
              />
            </div>

            <div className="flex items-start gap-2 rounded-xl border-2 border-dashed border-[#1E6B43] bg-[#F6F9FE] px-3 py-2.5 text-xs text-[#1E6B43]">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#1E6B43]" aria-hidden="true" />
              <p>
                <span>Adaos protejat:</span> PDF-ul include doar prețurile finale pentru client. Prețul de achiziție și procentul de adaos nu apar niciodată în document.
              </p>
            </div>

            <div className="space-y-2.5">
              <button
                type="button"
                disabled={busyAction !== null}
                onClick={handleShare}
                className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl border-2 border-[#00246D] bg-[#00246D] px-4 text-sm text-white transition-colors hover:bg-[#1B3B8B] disabled:opacity-60"
              >
                {busyAction === 'share' ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Share2 className="h-4 w-4" aria-hidden="true" />
                )}
                Trimite pe WhatsApp / Share
              </button>

              <button
                type="button"
                disabled={busyAction !== null}
                onClick={handleDownload}
                className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl border-2 border-[#3B5598] bg-white px-4 text-sm text-[#00246D] transition-colors hover:bg-[#E4EBFA] disabled:opacity-60"
              >
                {busyAction === 'download' ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Download className="h-4 w-4 text-[#3B5598]" aria-hidden="true" />
                )}
                Descarcă PDF
              </button>
            </div>

            <div aria-live="polite" className="space-y-2">
              {feedback && (
                <div
                  role="status"
                  className={`rounded-xl border-2 px-3.5 py-2.5 text-sm ${
                    feedback.kind === 'error'
                      ? 'border-[#BA1A1A] bg-[#BA1A1A]/5 text-[#BA1A1A]'
                      : feedback.kind === 'info'
                        ? 'border-[#3B5598] bg-[#E4EBFA] text-[#00246D]'
                        : 'border-[#1E6B43] bg-[#F6F9FE] text-[#1E6B43]'
                  }`}
                >
                  <p className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{feedback.message}</span>
                  </p>
                  {feedback.showWhatsAppFallback && (
                    <a
                      href={whatsAppUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-2 inline-flex min-h-10 items-center gap-1.5 rounded-xl border-2 border-[#1E6B43] bg-[#1E6B43] px-3 text-xs text-white hover:opacity-90"
                    >
                      <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                      Deschide WhatsApp către client
                    </a>
                  )}
                </div>
              )}

              {didExport && quote.status === 'ciorna' && (
                <button
                  type="button"
                  onClick={handleMarkSent}
                  className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border-2 border-[#3B5598] bg-[#E4EBFA] px-4 text-sm text-[#00246D] hover:bg-[#D4E4F4]"
                >
                  <Send className="h-4 w-4" aria-hidden="true" />
                  Marchează oferta ca Trimisă
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </dialog>
  );
}
