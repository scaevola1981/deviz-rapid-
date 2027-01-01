import { useEffect, useId, useMemo, useRef } from 'react';
import { FileDown, Printer, X } from 'lucide-react';
import type { CompanyProfile, Quote } from '../types';
import {
  buildQuotePdfDataSummary,
  formatQuantity,
} from '../utils/pdfSummary';
import { formatCurrency } from '../utils/calculations';

interface QuotePreviewModalProps {
  isOpen: boolean;
  quote: Quote;
  company: CompanyProfile;
  onClose: () => void;
  onGeneratePdf: () => void;
}

export function QuotePreviewModal({
  isOpen,
  quote,
  company,
  onClose,
  onGeneratePdf,
}: QuotePreviewModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (isOpen && !dialog.open) {
      dialog.showModal();
    } else if (!isOpen && dialog.open) {
      dialog.close();
    }
  }, [isOpen]);

  const summary = useMemo(
    () => buildQuotePdfDataSummary(quote, company),
    [quote, company],
  );

  const handleClose = () => {
    if (dialogRef.current) {
      dialogRef.current.returnValue = '';
    }
    onClose();
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onClose={handleClose}
      className="m-auto w-[calc(100%-1rem)] max-w-3xl rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-0 text-[#0F172A] shadow-xl"
    >
      <div className="no-print flex items-center justify-between border-b border-[#E2E8F0] bg-white px-5 py-3.5">
        <div>
          <h1 id={titleId} className="text-base font-bold text-[#0F172A]">
            Previzualizare client
          </h1>
          <p className="text-xs text-[#64748B]">
            Calculul intern și adaosul sunt ascunse complet. Exact așa vede clientul oferta.
          </p>
        </div>
        <button
          type="button"
          onClick={handleClose}
          aria-label="Închide previzualizarea"
          className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-[#64748B] hover:bg-[#F1F5F9] hover:text-[#0F172A]"
        >
          <X className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>

      <div className="max-h-[75dvh] overflow-y-auto p-3 sm:p-6">
        <article className="paper-sheet mx-auto max-w-2xl rounded-lg p-5 sm:p-8">
          <div className="mb-5 h-0.5 w-full bg-[#2563EB]" aria-hidden="true" />

          <div className="flex flex-col justify-between gap-4 border-b border-[#E2E8F0] pb-5 sm:flex-row">
            <div className="flex items-start gap-3">
              {company.logoDataUrl && (
                <img
                  src={company.logoDataUrl}
                  alt={`Logo ${company.name}`}
                  className="h-12 w-12 shrink-0 rounded-md object-contain"
                />
              )}
              <div className="space-y-0.5">
                <p className="text-lg font-bold tracking-tight text-[#0F172A]">
                  {company.name || 'DevizRapid'}
                </p>
                {company.cui && (
                  <p className="text-xs text-[#64748B]">
                    CUI / CIF: <span className="font-num">{company.cui}</span>
                  </p>
                )}
                <p className="text-xs text-[#64748B]">
                  Tel: <span className="font-num">{company.phone}</span>
                  {company.email ? ` • ${company.email}` : ''}
                </p>
              </div>
            </div>

            <div className="sm:text-right">
              <p className="text-xs font-bold tracking-[0.08em] text-[#2563EB] uppercase">
                OFERTĂ DE PREȚ
              </p>
              <p className="font-num mt-0.5 text-base font-semibold text-[#0F172A]">
                #{quote.quoteNumber}
              </p>
              <p className="mt-1 text-xs text-[#64748B]">
                Data emiterii:{' '}
                <span className="font-num text-[#0F172A]">
                  {summary.issuedDateFormatted}
                </span>
              </p>
              <p className="text-xs text-[#64748B]">
                Valabilă până la:{' '}
                <span className="font-num font-medium text-[#0F172A]">
                  {summary.validUntilFormatted}
                </span>{' '}
                ({quote.validityDays} zile)
              </p>
            </div>
          </div>

          <div className="mt-5 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3">
            <p className="text-[10px] font-bold tracking-[0.08em] text-[#64748B] uppercase">
              Client
            </p>
            <p className="mt-0.5 text-sm font-semibold text-[#0F172A]">
              {quote.clientName || '—'}
            </p>
            <p className="text-xs text-[#64748B]">
              Tel: <span className="font-num">{quote.clientPhone || '—'}</span>
              {quote.clientAddress ? ` • ${quote.clientAddress}` : ''}
            </p>
          </div>

          {summary.materials.length > 0 && (
            <div className="mt-6">
              <h2 className="mb-2 text-xs font-bold tracking-[0.06em] text-[#0F172A] uppercase">
                Materiale
              </h2>
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-y border-[#E2E8F0] bg-[#F8FAFC] text-[11px] font-semibold text-[#64748B]">
                      <th className="py-2 pr-2 font-medium">Denumire</th>
                      <th className="px-2 py-2 text-center font-medium">U.M.</th>
                      <th className="px-2 py-2 text-right font-medium">Cant.</th>
                      {!quote.hideUnitPrices && (
                        <>
                          <th className="px-2 py-2 text-right font-medium">Preț unitar</th>
                          <th className="py-2 pl-2 text-right font-medium">Total</th>
                        </>
                      )}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E2E8F0]">
                    {summary.materials.map((row) => (
                      <tr key={`mat-${row.index}`}>
                        <td className="py-2 pr-2 text-[#0F172A]">{row.name}</td>
                        <td className="px-2 py-2 text-center text-[#64748B]">
                          {row.unitLabel}
                        </td>
                        <td className="font-num px-2 py-2 text-right text-[#0F172A]">
                          {formatQuantity(row.quantity)}
                        </td>
                        {!quote.hideUnitPrices && (
                          <>
                            <td className="font-num px-2 py-2 text-right text-[#64748B]">
                              {formatCurrency(row.clientUnitPrice)}
                            </td>
                            <td className="font-num py-2 pl-2 text-right font-medium text-[#0F172A]">
                              {formatCurrency(row.clientTotal)}
                            </td>
                          </>
                        )}
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr className="border-t border-[#E2E8F0] bg-[#F8FAFC]">
                      <td
                        colSpan={quote.hideUnitPrices ? 2 : 4}
                        className="py-2 pr-2 text-right font-semibold text-[#64748B]"
                      >
                        Subtotal Materiale
                      </td>
                      <td className="font-num py-2 pl-2 text-right font-bold text-[#0F172A]">
                        {formatCurrency(summary.totals.materialsSubtotal)}
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </div>
          )}

          {summary.labor.length > 0 && (
            <div className="mt-6">
              <h2 className="mb-2 text-xs font-bold tracking-[0.06em] text-[#0F172A] uppercase">
                Manoperă
              </h2>
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-y border-[#E2E8F0] bg-[#F8FAFC] text-[11px] font-semibold text-[#64748B]">
                      <th className="py-2 pr-2 font-medium">Descriere lucrare</th>
                      <th className="px-2 py-2 text-center font-medium">U.M.</th>
                      <th className="px-2 py-2 text-right font-medium">Cant.</th>
                      {!quote.hideUnitPrices && (
                        <>
                          <th className="px-2 py-2 text-right font-medium">Tarif</th>
                          <th className="py-2 pl-2 text-right font-medium">Total</th>
                        </>
                      )}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E2E8F0]">
                    {summary.labor.map((row) => (
                      <tr key={`lab-${row.index}`}>
                        <td className="py-2 pr-2 text-[#0F172A]">{row.name}</td>
                        <td className="px-2 py-2 text-center text-[#64748B]">
                          {row.unitLabel}
                        </td>
                        <td className="font-num px-2 py-2 text-right text-[#0F172A]">
                          {formatQuantity(row.quantity)}
                        </td>
                        {!quote.hideUnitPrices && (
                          <>
                            <td className="font-num px-2 py-2 text-right text-[#64748B]">
                              {formatCurrency(row.clientUnitPrice)}
                            </td>
                            <td className="font-num py-2 pl-2 text-right font-medium text-[#0F172A]">
                              {formatCurrency(row.clientTotal)}
                            </td>
                          </>
                        )}
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr className="border-t border-[#E2E8F0] bg-[#F8FAFC]">
                      <td
                        colSpan={quote.hideUnitPrices ? 2 : 4}
                        className="py-2 pr-2 text-right font-semibold text-[#64748B]"
                      >
                        Subtotal Manoperă
                      </td>
                      <td className="font-num py-2 pl-2 text-right font-bold text-[#0F172A]">
                        {formatCurrency(summary.totals.laborSubtotal)}
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </div>
          )}

          <div className="mt-6 flex justify-end">
            <dl className="w-full max-w-xs space-y-1.5 text-xs">
              <div className="flex justify-between">
                <dt className="text-[#64748B]">Subtotal Materiale</dt>
                <dd className="font-num font-medium text-[#0F172A]">
                  {formatCurrency(summary.totals.materialsSubtotal)}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[#64748B]">Subtotal Manoperă</dt>
                <dd className="font-num font-medium text-[#0F172A]">
                  {formatCurrency(summary.totals.laborSubtotal)}
                </dd>
              </div>
              {summary.totals.isVatPayer && (
                <>
                  <div className="flex justify-between border-t border-[#E2E8F0] pt-1.5">
                    <dt className="text-[#64748B]">Subtotal fără TVA</dt>
                    <dd className="font-num font-medium text-[#0F172A]">
                      {formatCurrency(summary.totals.subtotal)}
                    </dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-[#64748B]">TVA ({summary.totals.vatRate}%)</dt>
                    <dd className="font-num font-medium text-[#0F172A]">
                      {formatCurrency(summary.totals.vatAmount)}
                    </dd>
                  </div>
                </>
              )}
              <div className="flex items-center justify-between border-t-2 border-[#2563EB] bg-blue-50/50 px-3 py-2.5">
                <dt className="text-xs font-bold text-[#0F172A]">
                  {summary.totals.isVatPayer ? 'TOTAL (TVA inclus)' : 'TOTAL DE PLATĂ'}
                </dt>
                <dd className="font-num text-base font-bold text-[#2563EB]">
                  {formatCurrency(summary.totals.total)}
                </dd>
              </div>
            </dl>
          </div>

          {(quote.terms.trim() || quote.notes.trim()) && (
            <div className="mt-6 space-y-2 border-t border-[#E2E8F0] pt-4 text-xs text-[#64748B]">
              {quote.terms.trim() && (
                <p>
                  <strong className="font-semibold text-[#0F172A]">Condiții de plată:</strong>{' '}
                  {quote.terms.trim()}
                </p>
              )}
              {quote.notes.trim() && (
                <p>
                  <strong className="font-semibold text-[#0F172A]">Observații:</strong>{' '}
                  {quote.notes.trim()}
                </p>
              )}
            </div>
          )}

          <p className="mt-6 border-t border-[#E2E8F0] pt-3 text-center text-[11px] text-[#64748B]">
            Ofertă valabilă până la data de{' '}
            <span className="font-num font-medium text-[#0F172A]">
              {summary.validUntilFormatted}
            </span>
          </p>
        </article>
      </div>

      <div className="no-print flex flex-wrap items-center justify-end gap-2 border-t border-[#E2E8F0] bg-white px-5 py-3.5">
        <button
          type="button"
          onClick={handleClose}
          className="min-h-11 rounded-lg border border-[#E2E8F0] bg-white px-4 text-sm font-medium text-[#0F172A] hover:bg-[#F8FAFC]"
        >
          Închide
        </button>
        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-white px-4 text-sm font-medium text-[#0F172A] hover:bg-[#F8FAFC]"
        >
          <Printer className="h-4 w-4" aria-hidden="true" />
          Tipărește
        </button>
        <button
          type="button"
          onClick={() => {
            handleClose();
            onGeneratePdf();
          }}
          className="inline-flex min-h-11 items-center gap-1.5 rounded-lg bg-[#2563EB] px-4 text-sm font-semibold text-white hover:bg-blue-700"
        >
          <FileDown className="h-4 w-4" aria-hidden="true" />
          Generează PDF
        </button>
      </div>
    </dialog>
  );
}
