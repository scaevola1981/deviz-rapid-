import type { ReactNode } from 'react';
import { Building2, FileText, Package, Plus } from 'lucide-react';
import { useAppStore, type AppTab } from '../store/useAppStore';

interface LayoutProps {
  children: ReactNode;
}

interface NavItem {
  id: AppTab;
  label: string;
  icon: typeof FileText;
  isPrimary?: boolean;
}

const NAV_ITEMS: NavItem[] = [
  { id: 'oferte', label: 'Oferte', icon: FileText },
  { id: 'oferta-noua', label: '+ Ofertă', icon: Plus, isPrimary: true },
  { id: 'catalog', label: 'Catalog', icon: Package },
  { id: 'firma', label: 'Firmă', icon: Building2 },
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
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A]">
      <header className="no-print sticky top-0 z-30 border-b border-[#E2E8F0] bg-white/95 backdrop-blur">
        <div className="mx-auto flex w-full max-w-3xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#2563EB] text-white">
              <FileText className="h-4 w-4" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-bold leading-tight tracking-tight text-[#0F172A]">
                DevizRapid
              </p>
              <p className="truncate text-[11px] text-[#64748B]">
                Calculator Rapid de Devize și Oferte
              </p>
            </div>
          </div>

          <span
            className={`shrink-0 rounded-md border px-2 py-0.5 text-[11px] font-medium ${
              company.isVatPayer
                ? 'border-emerald-200 bg-emerald-50 text-[#059669]'
                : 'border-[#E2E8F0] bg-[#F8FAFC] text-[#64748B]'
            }`}
          >
            {company.isVatPayer ? `TVA ${company.vatRate}%` : 'Neplătitor TVA'}
          </span>
        </div>
      </header>

      <main className="mx-auto w-full max-w-3xl px-3 pt-4 pb-36 sm:px-6 sm:pt-6">
        {children}
      </main>

      <nav
        aria-label="Navigare principală"
        className="no-print fixed inset-x-0 bottom-0 z-30 border-t border-[#E2E8F0] bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur"
      >
        <div className="mx-auto grid w-full max-w-3xl grid-cols-4 gap-1 px-2 py-1.5 sm:px-6">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavClick(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`relative flex min-h-12 flex-col items-center justify-center gap-0.5 rounded-lg px-1 py-1 text-[11px] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB] ${
                  isActive
                    ? 'bg-blue-50/80 text-[#2563EB] font-semibold'
                    : item.isPrimary
                      ? 'text-[#0F172A] hover:bg-[#F8FAFC]'
                      : 'text-[#64748B] hover:bg-[#F8FAFC] hover:text-[#0F172A]'
                }`}
              >
                <span className="relative inline-flex items-center justify-center">
                  <Icon className="h-[18px] w-[18px]" aria-hidden="true" />
                  {item.id === 'oferte' && quotesCount > 0 && (
                    <span
                      className={`font-num absolute -top-1.5 -right-3 flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[9px] font-semibold leading-none ${
                        isActive
                          ? 'bg-[#2563EB] text-white'
                          : 'bg-[#E2E8F0] text-[#0F172A]'
                      }`}
                    >
                      {quotesCount > 99 ? '99+' : quotesCount}
                    </span>
                  )}
                </span>
                <span className="max-w-full truncate">{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
