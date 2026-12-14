import { useCallback, useEffect, useState } from 'react';
import { api, errorMessage } from '../api.js';
import BillingDetail from '../components/billing/BillingDetail.jsx';
import BillingTable from '../components/billing/BillingTable.jsx';
import ErrorBanner from '../components/common/ErrorBanner.jsx';
import Modal from '../components/common/Modal.jsx';
import PageHeading from '../components/common/PageHeading.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { uiConfig } from '../config/ui.js';

export default function BillingPage() {
  const { user } = useAuth();
  const canManage = uiConfig.permissions.billingManage.includes(user.role);
  const canReverse = uiConfig.permissions.billingReverse.includes(user.role);
  const [items, setItems] = useState([]);
  const [invoice, setInvoice] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [detailError, setDetailError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api('/billing/invoices');
      setItems(data.items);
    } catch (requestError) {
      setError(errorMessage(requestError));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  async function openInvoice(orderId) {
    setDetailError('');
    try {
      const data = await api(`/billing/invoices/${orderId}`);
      setInvoice(data.item);
    } catch (requestError) {
      setError(errorMessage(requestError));
    }
  }

  async function updateTransaction(path, payload) {
    if (!invoice) return false;
    setBusy(true);
    setDetailError('');
    try {
      const data = await api(`/billing/invoices/${invoice._id}/${path}`, { method: 'POST', body: JSON.stringify(payload) });
      setInvoice(data.item);
      await load();
      return true;
    } catch (requestError) {
      setDetailError(errorMessage(requestError));
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function reverse(transaction) {
    const reason = window.prompt(`Reason for reversing receipt ${transaction.receiptNumber}:`);
    if (!reason || reason.trim().length < 3) return;
    await updateTransaction('reversals', { paymentId: transaction._id, reason: reason.trim() });
  }

  return (
    <>
      <PageHeading eyebrow="FINANCE · FRONT DESK" title="Billing" description="Review invoice snapshots, collect payments, and record refunds or receipt reversals." />
      <ErrorBanner>{error}</ErrorBanner>
      <section className="panel">
        <div className="panel-heading panel-heading-table"><div><p className="eyebrow">INVOICE REGISTER</p><h2>Lab order invoices <span className="count-chip">{items.length}</span></h2></div></div>
        <BillingTable items={items} loading={loading} onOpen={openInvoice} />
      </section>
      {invoice && <Modal title="Invoice details" eyebrow="KASHMIR DIAGNOSTIC LAB · BILLING" onClose={() => setInvoice(null)} size="large">
        <BillingDetail
          invoice={invoice}
          canManage={canManage}
          canReverse={canReverse}
          busy={busy}
          error={detailError}
          onPayment={payload => updateTransaction('payments', payload)}
          onRefund={payload => updateTransaction('refunds', payload)}
          onReverse={reverse}
        />
      </Modal>}
    </>
  );
}
