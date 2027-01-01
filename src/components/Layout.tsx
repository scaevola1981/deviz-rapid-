import type { ReactNode } from 'react';
import { useAppStore, type AppTab } from '../store/useAppStore';

interface LayoutProps {
  children: ReactNode;
}

interface NavItem {
  id: AppTab;
  label: string;
}

const NAV_ITEMS: NavItem[] = [
  { id: 'oferta-noua', label: 'Deviz' },
  { id: 'oferte', label: 'Oferte' },
  { id: 'catalog', label: 'Catalog' },
  { id: 'firma', label: 'Firmă' },
];

export function Layout({ children }: LayoutProps) {
  const activeTab = useAppStore((state) => state.activeTab);
  const setActiveTab = useAppStore((state) => state.setActiveTab);
  const quotesCount = useAppStore((state) => state.quotes.length);

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A]">
      <header className="no-print sticky top-0 z-30 border-b border-[#E2E8F0] bg-[#F8FAFC]/90 backdrop-blur">
        <div className="mx-auto flex w-full max-w-3xl items-center justify-between gap-4 px-4 sm:px-6">
          <button
            type="button"
            onClick={() => setActiveTab('oferta-noua')}
            className="shrink-0 py-3.5 text-sm font-semibold tracking-tight text-[#0F172A] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB]"
          >
            DevizRapid
          </button>

          <nav aria-label="Navigare principală" className="flex items-center gap-4 sm:gap-6">
            {NAV_ITEMS.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`relative whitespace-nowrap py-3.5 text-[13px] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB] ${
                    isActive
                      ? 'font-semibold text-[#0F172A]'
                      : 'font-medium text-[#64748B] hover:text-[#0F172A]'
                  }`}
                >
                  {item.id === 'oferte' ? (
                    <span>
                      Oferte{' '}
                      <span className="font-num text-[11px] text-[#64748B]">
                        ({quotesCount})
                      </span>
                    </span>
                  ) : (
                    item.label
                  )}
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className="absolute inset-x-0 bottom-0 h-[2px] bg-[#2563EB]"
                    />
                  )}
                </button>
              );
            })}
          </nav>
        </div>
      </header>

      <main className="mx-auto w-full max-w-3xl px-3 pt-4 pb-28 sm:px-6 sm:pt-7">
        {children}
      </main>
    </div>
  );
}
