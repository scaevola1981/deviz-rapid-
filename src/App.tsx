import { useState } from 'react';
import { CatalogScreen } from './components/CatalogScreen';
import { CompanyScreen } from './components/CompanyScreen';
import { Layout } from './components/Layout';
import { QuoteBuilderScreen } from './components/QuoteBuilderScreen';
import { QuotesScreen } from './components/QuotesScreen';
import { useAppStore } from './store/useAppStore';
import type { Quote } from './types';

function App() {
  const activeTab = useAppStore((state) => state.activeTab);
  const editingQuoteId = useAppStore((state) => state.editingQuoteId);
  const setActiveTab = useAppStore((state) => state.setActiveTab);

  const [flashMessage, setFlashMessage] = useState<string | null>(null);
  const [initialPdfQuoteId, setInitialPdfQuoteId] = useState<string | null>(null);

  const handleQuoteSaved = (
    quote: Quote,
    isEdit: boolean,
    options?: { openPdf?: boolean },
  ) => {
    setFlashMessage(
      isEdit
        ? `Oferta ${quote.quoteNumber} a fost actualizată.`
        : `Oferta ${quote.quoteNumber} a fost salvată.`,
    );
    setInitialPdfQuoteId(options?.openPdf ? quote.id : null);
    setActiveTab('oferte');
  };

  return (
    <Layout>
      {activeTab === 'oferte' && (
        <QuotesScreen
          flashMessage={flashMessage}
          onDismissFlash={() => setFlashMessage(null)}
          initialPdfQuoteId={initialPdfQuoteId}
          onClearInitialPdfQuote={() => setInitialPdfQuoteId(null)}
        />
      )}
      {activeTab === 'oferta-noua' && (
        <QuoteBuilderScreen
          key={editingQuoteId ?? 'new'}
          onQuoteSaved={handleQuoteSaved}
        />
      )}
      {activeTab === 'catalog' && <CatalogScreen />}
      {activeTab === 'firma' && <CompanyScreen />}
    </Layout>
  );
}

export default App;
