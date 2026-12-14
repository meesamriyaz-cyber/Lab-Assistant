import { useState } from 'react';
import { formatCurrency, formatDateTime } from '../../config/ui.js';
import Button from '../common/Button.jsx';
import ErrorBanner from '../common/ErrorBanner.jsx';
import StatusBadge from '../common/StatusBadge.jsx';
import BillingTransactionForm from './BillingTransactionForm.jsx';

function refundedFor(invoice, paymentId) {
  return (invoice.billing.transactions || [])
    .filter(transaction => String(transaction.againstTransaction) === String(paymentId) && ['refund', 'reversal'].includes(transaction.type))
    .reduce((total, transaction) => total + transaction.amount, 0);
}

export default function BillingDetail({ invoice, canManage, canReverse, busy = false, error = '', onPayment, onRefund, onReverse }) {
  const [formType, setFormType] = useState('');
  const { billing } = invoice;
  const activePayments = billing.transactions.filter(transaction => transaction.type === 'payment');
  const canAcceptPayment = canManage && billing.balanceDue > 0 && billing.status !== 'void';
  const canRefund = canManage && activePayments.some(payment => payment.amount - refundedFor(invoice, payment._id) > 0.001);

  async function submit(payload) {
    const success = formType === 'payment' ? await onPayment(payload) : await onRefund(payload);
    if (success) setFormType('');
  }

  return (
    <div className="billing-detail">
      <ErrorBanner>{error}</ErrorBanner>
      <div className="billing-detail-head">
        <div><p className="eyebrow">INVOICE · {invoice.orderNumber}</p><h3>{billing.invoiceNumber}</h3><small>Issued {formatDateTime(billing.issuedAt)} · Patient {invoice.patientSnapshot?.patientCode}</small></div>
        <StatusBadge status={billing.status} />
      </div>
      <div className="billing-stat-grid">
        <div><span>Invoice total</span><b>{formatCurrency(billing.totalAmount)}</b></div>
        <div><span>Net received</span><b>{formatCurrency(billing.paidAmount - billing.refundedAmount)}</b></div>
        <div><span>Balance due</span><b>{formatCurrency(billing.balanceDue)}</b></div>
      </div>
      <section className="billing-detail-section">
        <div className="billing-subheading"><div><p className="eyebrow">PRICE SNAPSHOT</p><h4>Invoice items</h4></div><Button variant="outline" onClick={() => window.print()}>Print invoice</Button></div>
        <div className="billing-lines">{billing.lines.map((line, index) => <div className="billing-line" key={`${line.code}-${index}`}><span><b>{line.code}</b> · {line.name}</span><b>{formatCurrency(line.amount)}</b></div>)}</div>
        <div className="billing-total-line"><span>Total</span><b>{formatCurrency(billing.totalAmount)}</b></div>
      </section>
      <section className="billing-detail-section">
        <div className="billing-subheading"><div><p className="eyebrow">APPEND-ONLY LEDGER</p><h4>Receipts and adjustments <span className="count-chip">{billing.transactions.length}</span></h4></div>
          <div className="billing-action-row">
            {canAcceptPayment && <Button variant="outline" onClick={() => setFormType(formType === 'payment' ? '' : 'payment')}>Record payment</Button>}
            {canRefund && <Button variant="quiet" onClick={() => setFormType(formType === 'refund' ? '' : 'refund')}>Record refund</Button>}
          </div>
        </div>
        {formType && <BillingTransactionForm type={formType} invoice={invoice} onSubmit={submit} onCancel={() => setFormType('')} busy={busy} />}
        {billing.transactions.length ? <div className="billing-ledger">
          {billing.transactions.map(transaction => {
            const availableToRefund = transaction.type === 'payment' && transaction.amount - refundedFor(invoice, transaction._id) > 0.001;
            const reversalAlreadyRecorded = billing.transactions.some(item => String(item.againstTransaction) === String(transaction._id));
            return <article className="billing-ledger-row" key={transaction._id}>
              <div className="billing-ledger-icon" data-kind={transaction.type}>{transaction.type === 'payment' ? '+' : '−'}</div>
              <div className="billing-ledger-copy"><b>{transaction.receiptNumber} <span className="billing-event-type">{transaction.type}</span></b><small>{formatDateTime(transaction.recordedAt)} · {transaction.method.replace('_', ' ')} · {transaction.recordedBy?.name || 'Staff'} · {transaction.reference || 'No reference'}</small>{transaction.note && <small>{transaction.note}</small>}</div>
              <div className="billing-ledger-amount"><b>{transaction.type === 'payment' ? '+' : '−'}{formatCurrency(transaction.amount)}</b>{canReverse && availableToRefund && !reversalAlreadyRecorded && <Button variant="quiet" onClick={() => onReverse(transaction)}>Reverse receipt</Button>}</div>
            </article>;
          })}
        </div> : <p className="quiet-text billing-empty-ledger">No payment activity recorded.</p>}
      </section>
    </div>
  );
}
