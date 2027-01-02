import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import {
  Building2,
  CheckCircle2,
  FileText,
  MessageSquarePlus,
  Package,
  PlusCircle,
  Sparkles,
  Wrench,
} from 'lucide-react';
import { LATEST_RELEASE_VERSION } from '../data/releases';
import { useAppStore, type AppTab } from '../store/useAppStore';
import { TEST_AREAS } from '../utils/feedback';
import { usePwaUpdates } from '../utils/pwaUpdates';
import { FeedbackModal } from './FeedbackModal';
import { UpdatesModal } from './UpdatesModal';

const LayoutBottomBarContext = createContext<HTMLDivElement | null>(null);

export function useLayoutBottomBarHost(): HTMLDivElement | null {
  return useContext(LayoutBottomBarContext);
}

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
  const editingQuoteId = useAppStore((state) => state.editingQuoteId);
  const setActiveTab = useAppStore((state) => state.setActiveTab);
  const startNewQuote = useAppStore((state) => state.startNewQuote);
  const company = useAppStore((state) => state.company);
  const quotesCount = useAppStore((state) => state.quotes.length);
  const lastSeenVersion = useAppStore((state) => state.lastSeenVersion);
  const markUpdatesSeen = useAppStore((state) => state.markUpdatesSeen);
  const testedAreas = useAppStore((state) => state.testedAreas);
  const feedbackSubmissionsCount = useAppStore(
    (state) => state.feedbackSubmissionsCount,
  );
  const { needRefresh } = usePwaUpdates();

  const mainRef = useRef<HTMLElement>(null);
  const [bottomBarHost, setBottomBarHost] = useState<HTMLDivElement | null>(null);
  const [isUpdatesOpen, setIsUpdatesOpen] = useState(false);
  const [isFeedbackOpen, setIsFeedbackOpen] = useState(false);
  const hasUnreadUpdates =
    lastSeenVersion !== LATEST_RELEASE_VERSION || needRefresh;

  useEffect(() => {
    mainRef.current?.scrollTo({ top: 0 });
  }, [activeTab, editingQuoteId]);

  const handleCloseUpdates = () => {
    markUpdatesSeen(LATEST_RELEASE_VERSION);
    setIsUpdatesOpen(false);
  };

  const handleNavClick = (tab: AppTab) => {
    if (tab === 'oferta-noua') {
      startNewQuote();
      return;
    }
    setActiveTab(tab);
  };

  return (
    <LayoutBottomBarContext.Provider value={bottomBarHost}>
      <div className="h-dvh w-full overflow-hidden bg-[#EDF3FC]">
        <div className="math-paper relative mx-auto flex h-full w-full max-w-md flex-col overflow-hidden border-x border-[#B8CAE6]/60 shadow-xs">
          <header className="z-20 flex shrink-0 items-center justify-between gap-2 border-b-2 border-[#B8CAE6] bg-white/95 px-4 pt-[max(0.75rem,env(safe-area-inset-top))] pb-3 backdrop-blur">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border-2 border-[#3B5598] bg-[#F6F9FE] text-[#00246D]">
              <Wrench className="h-5 w-5" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <p className="font-headline truncate text-[24px] leading-none text-[#00246D]">
                DevizRapid
              </p>
              <p className="font-label truncate text-[14px] leading-tight text-[#4A5D8A]">
                {company.name || 'Configurează datele firmei'}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={() => setIsUpdatesOpen(true)}
              aria-label={
                needRefresh
                  ? 'Actualizare nouă disponibilă — deschide noutățile'
                  : hasUnreadUpdates
                    ? 'Noutăți noi — deschide actualizările'
                    : 'Actualizări și noutăți'
              }
              className={`relative inline-flex h-9 shrink-0 items-center gap-1 rounded-full border-2 px-2.5 text-[13px] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3B5598] ${
                hasUnreadUpdates
                  ? 'border-[#00246D] bg-[#E4EBFA] text-[#00246D]'
                  : 'border-[#B8CAE6] bg-[#F6F9FE] text-[#4A5D8A] hover:border-[#00246D] hover:text-[#00246D]'
              }`}
            >
              <Sparkles className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span className="font-label whitespace-nowrap">
                {needRefresh ? 'Update' : 'Noutăți'}
              </span>
              {hasUnreadUpdates && (
                <span
                  aria-hidden="true"
                  className="absolute -top-1 -right-1 h-3 w-3 rounded-full border-2 border-white bg-[#BA1A1A]"
                />
              )}
            </button>

            <span className="font-label shrink-0 whitespace-nowrap rounded-full border-2 border-[#B8CAE6] bg-[#F6F9FE] px-2.5 py-0.5 text-[13px] text-[#4A5D8A]">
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

        <div className="flex shrink-0 items-center justify-between gap-2 border-b border-dashed border-[#B8CAE6] bg-[#F6F9FE]/95 px-4 py-1.5">
          <p className="font-label flex min-w-0 items-center gap-1.5 truncate text-[12px] text-[#4A5D8A]">
            {feedbackSubmissionsCount > 0 && (
              <CheckCircle2
                className="h-3.5 w-3.5 shrink-0 text-[#1E6B43]"
                aria-hidden="true"
              />
            )}
            <span className="truncate">
              Mod testare •{' '}
              <span className="font-num text-[#00246D]">
                {testedAreas.length}/{TEST_AREAS.length}
              </span>{' '}
              verificate
            </span>
          </p>

          <button
            type="button"
            onClick={() => setIsFeedbackOpen(true)}
            className="font-label inline-flex min-h-7 shrink-0 items-center gap-1 rounded-full border border-[#3B5598] bg-white px-2.5 py-0.5 text-[12px] text-[#00246D] transition-colors hover:bg-[#E4EBFA] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3B5598]"
          >
            <MessageSquarePlus className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>Trimite feedback</span>
          </button>
        </div>

        <main
          ref={mainRef}
          className="min-h-0 flex-1 overflow-y-auto overscroll-y-contain px-4 py-4 pb-6"
        >
          {children}
        </main>

        <div ref={setBottomBarHost} className="z-20 shrink-0" />

        <nav
          aria-label="Navigare principală"
          className="z-30 grid w-full shrink-0 grid-cols-4 border-t-2 border-[#B8CAE6] bg-white pb-[env(safe-area-inset-bottom)]"
        >
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavClick(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`relative flex min-h-[60px] flex-col items-center justify-center px-1 py-1.5 transition-colors focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#3B5598] ${
                  isActive
                    ? 'text-[#00246D]'
                    : 'text-[#4A5D8A]/85 hover:text-[#00246D]'
                }`}
              >
                <span className="relative flex h-[48px] w-full max-w-[86px] flex-col items-center justify-center gap-0.5 px-1.5">
                  {isActive && (
                    <svg
                      aria-hidden="true"
                      viewBox="0 0 96 48"
                      preserveAspectRatio="none"
                      className="pointer-events-none absolute inset-0 h-full w-full overflow-visible"
                    >
                      <path
                        d="M 15 10 C 34 2, 74 3, 86 13 C 95 22, 91 39, 73 43 C 51 47, 17 45, 9 35 C 2 26, 6 11, 24 7"
                        fill="#E4EBFA"
                        fillOpacity="0.7"
                        stroke="#00246D"
                        strokeWidth="2.4"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                      <path
                        d="M 18 8 C 38 3, 66 4, 83 11"
                        fill="none"
                        stroke="#00246D"
                        strokeWidth="1.5"
                        strokeOpacity="0.6"
                        strokeLinecap="round"
                      />
                    </svg>
                  )}
                  <span className="relative z-10 inline-flex items-center justify-center">
                    <Icon
                      className="h-5 w-5"
                      strokeWidth={isActive ? 2.4 : 1.8}
                      aria-hidden="true"
                    />
                    {item.id === 'oferte' && quotesCount > 0 && (
                      <span
                        className={`font-label font-num absolute -top-1.5 -right-3 z-20 rounded-full border bg-white px-1.5 text-[11px] leading-tight ${
                          isActive
                            ? 'border-[#00246D] text-[#00246D]'
                            : 'border-[#B8CAE6] text-[#4A5D8A]'
                        }`}
                      >
                        {quotesCount > 99 ? '99+' : quotesCount}
                      </span>
                    )}
                  </span>
                  <span
                    className={`font-label relative z-10 max-w-full truncate text-[12px] leading-tight ${
                      isActive ? 'font-bold text-[#00246D]' : ''
                    }`}
                  >
                    {item.isPrimary ? '+ Ofertă' : item.shortLabel}
                  </span>
                </span>
              </button>
            );
          })}
        </nav>

        <UpdatesModal
          isOpen={isUpdatesOpen}
          onClose={handleCloseUpdates}
        />

        <FeedbackModal
          isOpen={isFeedbackOpen}
          onClose={() => setIsFeedbackOpen(false)}
          currentTab={activeTab}
        />
      </div>
    </div>
    </LayoutBottomBarContext.Provider>
  );
}
