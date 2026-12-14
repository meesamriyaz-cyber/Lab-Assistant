import Button from '../common/Button.jsx';
import { formatCurrency } from '../../config/ui.js';

function refundedFor(invoice, paymentId) {
  return (invoice.billing.transactions || [])
    .filter(transaction => String(transaction.againstTransaction) === String(paymentId) && ['refund', 'reversal'].includes(transaction.type))
    .reduce((total, transaction) => total + transaction.amount, 0);
}

export default function BillingTransactionForm({ type, invoice, onSubmit, onCancel, busy = false }) {
  const payments = (invoice.billing.transactions || []).filter(transaction => transaction.type === 'payment');
  const refundable = payments.filter(payment => payment.amount - refundedFor(invoice, payment._id) > 0.001);

  function submit(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const payload = {
      amount: Number(form.get('amount')),
      method: form.get('method'),
      reference: form.get('reference') || ''
    };
    if (type === 'payment') payload.note = form.get('note') || '';
    else {
      payload.paymentId = form.get('paymentId');
      payload.reason = form.get('reason');
    }
    onSubmit(payload);
  }

  return (
    <form className="form-grid billing-transaction-form" onSubmit={submit}>
      {type === 'refund' && <label className="field-span-two">Original receipt
        <select name="paymentId" required defaultValue="">
          <option value="">Choose a payment</option>
          {refundable.map(payment => <option key={payment._id} value={payment._id}>{payment.receiptNumber} · {payment.method} · refundable {formatCurrency(payment.amount - refundedFor(invoice, payment._id))}</option>)}
        </select>
      </label>}
      <label>Amount<input name="amount" type="number" min="0.01" max={type === 'payment' ? invoice.billing.balanceDue : undefined} step="0.01" defaultValue={type === 'payment' ? invoice.billing.balanceDue : undefined} required /></label>
      <label>{type === 'payment' ? 'Payment method' : 'Refund method'}
        <select name="method" required defaultValue="cash">
          <option value="cash">Cash</option><option value="card">Card</option><option value="upi">UPI</option><option value="bank_transfer">Bank transfer</option><option value="other">Other</option>
        </select>
      </label>
      <label>Reference<input name="reference" maxLength="120" placeholder="Transaction or bank reference" /></label>
      {type === 'payment'
        ? <label>Note<input name="note" maxLength="500" placeholder="Optional note" /></label>
        : <label className="field-span-two">Reason<textarea name="reason" minLength="3" maxLength="500" required rows="2" /></label>}
      <div className="form-actions field-span-two">
        <Button type="button" variant="quiet" onClick={onCancel}>Cancel</Button>
        <Button type="submit" busy={busy} disabled={type === 'refund' && refundable.length === 0}>{type === 'payment' ? 'Record payment' : 'Record refund'}</Button>
      </div>
    </form>
  );
}
