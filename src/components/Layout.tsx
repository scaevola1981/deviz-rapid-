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
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A]">
      <header className="sticky top-0 z-30 border-b border-[#E2E8F0] bg-white">
        <div className="mx-auto flex w-full max-w-2xl items-center justify-between gap-3 px-4 py-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#E2E8F0] bg-white text-[#0F172A]">
              <Wrench className="h-4 w-4" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-bold leading-tight tracking-tight text-[#0F172A]">
                DevizRapid
              </p>
              <p className="truncate text-xs text-[#64748B]">
                {company.name || 'Configurează datele firmei'}
              </p>
            </div>
          </div>

          <span className="shrink-0 rounded-full border border-[#E2E8F0] bg-[#F1F5F9] px-2.5 py-1 text-xs font-medium text-[#475569]">
            {company.isVatPayer ? (
              <>
                TVA <span className="font-num">{company.vatRate}%</span>
              </>
            ) : (
              'Neplătitor TVA'
            )}
          </span>
        </div>
      </header>

      <main className="mx-auto w-full max-w-2xl px-4 pt-5 pb-32">
        {children}
      </main>

      <nav
        aria-label="Navigare principală"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-[#E2E8F0] bg-white pb-[env(safe-area-inset-bottom)]"
      >
        <div className="mx-auto grid w-full max-w-2xl grid-cols-4 px-2">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavClick(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`relative flex min-h-14 flex-col items-center justify-center gap-1 px-1 py-2 text-xs transition-colors focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#2563EB] ${
                  isActive
                    ? 'font-semibold text-[#2563EB]'
                    : 'font-medium text-[#64748B] hover:text-[#0F172A]'
                }`}
              >
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-3 top-0 h-[2px] bg-[#2563EB]"
                  />
                )}
                <span className="relative inline-flex items-center justify-center">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                  {item.id === 'oferte' && quotesCount > 0 && (
                    <span
                      className={`font-num absolute -top-1.5 -right-3 flex h-4 min-w-4 items-center justify-center rounded-full border px-1 text-[10px] font-semibold leading-none ${
                        isActive
                          ? 'border-[#2563EB] bg-white text-[#2563EB]'
                          : 'border-[#E2E8F0] bg-[#F1F5F9] text-[#475569]'
                      }`}
                    >
                      {quotesCount > 99 ? '99+' : quotesCount}
                    </span>
                  )}
                </span>
                <span className="max-w-full truncate">
                  {item.isPrimary ? '+ Ofertă' : item.shortLabel}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
