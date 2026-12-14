import { useCallback, useEffect, useState } from 'react';
import ErrorBanner from '../components/common/ErrorBanner.jsx';
import PageHeading from '../components/common/PageHeading.jsx';
import ResultsQueueTable from '../components/results/ResultsQueueTable.jsx';
import { api, errorMessage } from '../api.js';

export default function ResultsPage() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setError('');
      const data = await api('/results');
      setItems(data.items);
    } catch (requestError) {
      setError(errorMessage(requestError));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  return (
    <>
      <PageHeading eyebrow="LAB WORKFLOW · RESULTS" title="Result workbench" description="Enter and review the configured parameters for received specimens." />
      <ErrorBanner>{error}</ErrorBanner>
      <section className="panel">
        <div className="panel-heading panel-heading-table"><div><p className="eyebrow">PROCESSING QUEUE</p><h2>Orders in the lab <span className="count-chip">{items.length}</span></h2></div></div>
        <ResultsQueueTable items={items} loading={loading} />
      </section>
    </>
  );
}
