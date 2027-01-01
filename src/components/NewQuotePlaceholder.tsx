import { useId } from 'react';
import { Building2, Package, PlusCircle } from 'lucide-react';
import { useAppStore } from '../store/useAppStore';

export function NewQuotePlaceholder() {
  const catalogCount = useAppStore((state) => state.catalog.length);
  const company = useAppStore((state) => state.company);
  const setActiveTab = useAppStore((state) => state.setActiveTab);
  const headingId = useId();

  return (
    <section aria-labelledby={headingId} className="space-y-4">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-sm">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-50 text-blue-700">
          <PlusCircle className="h-7 w-7" aria-hidden="true" />
        </div>
        <h1 id={headingId} className="mt-4 text-xl font-bold text-slate-900">
          Constructor Ofertă Nouă
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          Acest ecran va fi implementat în <strong>Faza 3</strong> (date client, adăugare rapidă din catalog sau manual, adaos global pe materiale și rezumat live).
        </p>

        <div className="mt-5 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          <button
            type="button"
            onClick={() => setActiveTab('catalog')}
            className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-slate-300 bg-slate-50 px-4 text-sm font-semibold text-slate-900 hover:bg-slate-100"
          >
            <Package className="h-4 w-4" aria-hidden="true" />
            Catalog ({catalogCount} repere)
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('firma')}
            className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-slate-300 bg-slate-50 px-4 text-sm font-semibold text-slate-900 hover:bg-slate-100"
          >
            <Building2 className="h-4 w-4" aria-hidden="true" />
            Firmă ({company.isVatPayer ? `TVA ${company.vatRate}%` : 'Fără TVA'})
          </button>
        </div>
      </div>
    </section>
  );
}
