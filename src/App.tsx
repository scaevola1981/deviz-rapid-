import { CatalogScreen } from './components/CatalogScreen';
import { CompanyScreen } from './components/CompanyScreen';
import { Layout } from './components/Layout';
import { NewQuotePlaceholder } from './components/NewQuotePlaceholder';
import { QuotesPlaceholder } from './components/QuotesPlaceholder';
import { useAppStore } from './store/useAppStore';

function App() {
  const activeTab = useAppStore((state) => state.activeTab);

  return (
    <Layout>
      {activeTab === 'oferte' && <QuotesPlaceholder />}
      {activeTab === 'oferta-noua' && <NewQuotePlaceholder />}
      {activeTab === 'catalog' && <CatalogScreen />}
      {activeTab === 'firma' && <CompanyScreen />}
    </Layout>
  );
}

export default App;
