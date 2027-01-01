import { useId } from 'react';
import { CalendarDays, FileText, MapPin, Phone } from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import { calculateQuoteTotals, formatCurrency } from '../utils/calculations';
import { STATUS_BADGE_CLASSES, STATUS_LABELS } from '../utils/labels';

export function QuotesPlaceholder() {
  const quotes = useAppStore((state) => state.quotes);
  const company = useAppStore((state) => state.company);
  const setActiveTab = useAppStore((state) => state.setActiveTab);
  const headingId = useId();

  return (
    <section aria-labelledby={headingId} className="space-y-4">
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h1 id={headingId} className="text-xl font-bold tracking-tight text-slate-900">
              Oferte & Devize
            </h1>
            <p className="mt-0.5 text-sm text-slate-600">
              {quotes.length} {quotes.length === 1 ? 'ofertă salvată' : 'oferte salvate'} local.
            </p>
          </div>
          <span className="rounded-full bg-amber-100 px-2.5 py-1 text-xs font-semibold text-amber-800">
            Faza 3 urmează
          </span>
        </div>
      </div>

      <div className="space-y-3">
        {quotes.map((quote) => {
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
            <article
              key={quote.id}
              className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 text-sm font-bold text-slate-900">
                      <FileText className="h-4 w-4 text-blue-700" aria-hidden="true" />
                      {quote.quoteNumber}
                    </span>
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${STATUS_BADGE_CLASSES[quote.status]}`}
                    >
                      {STATUS_LABELS[quote.status]}
                    </span>
                  </div>
                  <h2 className="mt-1.5 text-lg font-bold text-slate-900">
                    {quote.clientName}
                  </h2>
                </div>
                <div className="shrink-0 text-right">
                  <p className="text-xs font-medium text-slate-500">Total client</p>
                  <p className="text-lg font-bold text-slate-900">
                    {formatCurrency(totals.total)}
                  </p>
                </div>
              </div>

              <dl className="mt-3 grid grid-cols-1 gap-1.5 border-t border-slate-100 pt-3 text-sm text-slate-600 sm:grid-cols-2">
                <div className="flex items-center gap-2">
                  <Phone className="h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
                  <dt className="sr-only">Telefon client</dt>
                  <dd>{quote.clientPhone}</dd>
                </div>
                <div className="flex items-center gap-2">
                  <CalendarDays className="h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
                  <dt className="sr-only">Data ofertei</dt>
                  <dd>
                    {formattedDate} • valabilă {quote.validityDays} zile
                  </dd>
                </div>
                {quote.clientAddress && (
                  <div className="flex items-center gap-2 sm:col-span-2">
                    <MapPin className="h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
                    <dt className="sr-only">Adresă lucrare</dt>
                    <dd>{quote.clientAddress}</dd>
                  </div>
                )}
              </dl>

              <div className="mt-3 grid grid-cols-3 gap-2 rounded-xl bg-slate-50 p-2.5 text-center text-xs">
                <div>
                  <p className="text-slate-500">Materiale</p>
                  <p className="mt-0.5 font-bold text-slate-900">
                    {formatCurrency(totals.materialsSubtotal)}
                  </p>
                </div>
                <div>
                  <p className="text-slate-500">Manoperă</p>
                  <p className="mt-0.5 font-bold text-slate-900">
                    {formatCurrency(totals.laborSubtotal)}
                  </p>
                </div>
                <div>
                  <p className="text-emerald-700">Profit adaos</p>
                  <p className="mt-0.5 font-bold text-emerald-700">
                    {formatCurrency(totals.estimatedMarkupProfit)}
                  </p>
                </div>
              </div>
            </article>
          );
        })}
      </div>

      <div className="rounded-2xl border border-blue-200 bg-blue-50 p-4 text-sm text-blue-900">
        <p className="font-semibold">Faza 2 activă: Catalog și Firmă sunt complet funcționale.</p>
        <p className="mt-1 text-blue-800">
          Schimbarea rapidă de status, duplicarea, constructorul complet de devize și editarea ofertelor vin în <strong>Faza 3</strong>.
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setActiveTab('catalog')}
            className="min-h-11 rounded-xl bg-blue-700 px-4 text-sm font-bold text-white hover:bg-blue-800"
          >
            Deschide Catalogul
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('firma')}
            className="min-h-11 rounded-xl border border-blue-300 bg-white px-4 text-sm font-semibold text-blue-900 hover:bg-blue-100"
          >
            Configurează Firma
          </button>
        </div>
      </div>
    </section>
  );
}
