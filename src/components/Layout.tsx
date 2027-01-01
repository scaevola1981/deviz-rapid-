import type { ReactNode } from 'react';
import { Building2, FileText, Package, PlusCircle, Wrench } from 'lucide-react';
import { useAppStore, type AppTab } from '../store/useAppStore';

interface LayoutProps {
  children: ReactNode;
}

interface NavItem {
  id: AppTab;
  label: string;
  shortLabel: string;
  icon: typeof FileText;
  isPrimary?: boolean;
}

const NAV_ITEMS: NavItem[] = [
  { id: 'oferte', label: 'Oferte', shortLabel: 'Oferte', icon: FileText },
  {
    id: 'oferta-noua',
    label: '+ Ofertă Nouă',
    shortLabel: 'Ofertă Nouă',
    icon: PlusCircle,
    isPrimary: true,
  },
  { id: 'catalog', label: 'Catalog', shortLabel: 'Catalog', icon: Package },
  { id: 'firma', label: 'Firmă', shortLabel: 'Firmă', icon: Building2 },
];

export function Layout({ children }: LayoutProps) {
  const activeTab = useAppStore((state) => state.activeTab);
  const setActiveTab = useAppStore((state) => state.setActiveTab);
  const startNewQuote = useAppStore((state) => state.startNewQuote);
  const company = useAppStore((state) => state.company);
  const quotesCount = useAppStore((state) => state.quotes.length);

  const handleNavClick = (tab: AppTab) => {
    if (tab === 'oferta-noua') {
      startNewQuote();
      return;
    }
    setActiveTab(tab);
  };

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900">
      <header className="sticky top-0 z-30 border-b border-slate-800 bg-slate-900 text-white shadow-sm">
        <div className="mx-auto flex w-full max-w-2xl items-center justify-between gap-3 px-4 py-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-500 text-slate-950 shadow-sm">
              <Wrench className="h-5 w-5" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <p className="truncate text-base font-bold leading-tight tracking-tight">
                DevizRapid
              </p>
              <p className="truncate text-xs text-slate-300">
                {company.name || 'Configurează datele firmei'}
              </p>
            </div>
          </div>

          <span
            className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold ${
              company.isVatPayer
                ? 'bg-emerald-500/20 text-emerald-200 ring-1 ring-emerald-400/40'
                : 'bg-slate-800 text-slate-200 ring-1 ring-slate-600'
            }`}
          >
            {company.isVatPayer ? `TVA ${company.vatRate}%` : 'Neplătitor TVA'}
          </span>
        </div>
      </header>

      <main className="mx-auto w-full max-w-2xl px-4 pt-4 pb-28">
        {children}
      </main>

      <nav
        aria-label="Navigare principală"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white/95 pb-[env(safe-area-inset-bottom)] shadow-[0_-4px_16px_rgba(15,23,42,0.06)] backdrop-blur"
      >
        <div className="mx-auto grid w-full max-w-2xl grid-cols-4 gap-1 px-2 py-1.5">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavClick(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`relative flex min-h-14 flex-col items-center justify-center gap-1 rounded-xl px-1 py-1.5 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 ${
                  item.isPrimary
                    ? isActive
                      ? 'bg-blue-700 text-white shadow-sm'
                      : 'bg-blue-50 text-blue-800 hover:bg-blue-100'
                    : isActive
                      ? 'bg-slate-900 text-white'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <span className="relative inline-flex items-center justify-center">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                  {item.id === 'oferte' && quotesCount > 0 && (
                    <span
                      className={`absolute -top-1.5 -right-3 flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[10px] font-bold leading-none ${
                        isActive
                          ? 'bg-amber-400 text-slate-950'
                          : 'bg-slate-800 text-white'
                      }`}
                    >
                      {quotesCount > 99 ? '99+' : quotesCount}
                    </span>
                  )}
                </span>
                <span className="max-w-full truncate">{item.isPrimary ? '+ Ofertă' : item.shortLabel}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
