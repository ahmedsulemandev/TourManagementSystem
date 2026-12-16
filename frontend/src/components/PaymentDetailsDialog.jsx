import { X } from 'lucide-react';

const formatDate = (value) => {
  if (!value) return '—';
  const date = new Date(value + 'T00:00:00');
  return Number.isNaN(date.valueOf()) ? value : new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' }).format(date);
};
const displayAmount = (value) => value === null || value === undefined ? 'Not recorded' : Number(value).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export default function PaymentDetailsDialog({ payment, onClose }) {
  return (
    <div className="admin-tour-dialog-shade" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <section className="admin-tour-dialog admin-payment-details" role="dialog" aria-modal="true" aria-labelledby="payment-details-title">
        <header className="admin-tour-dialog__header"><div><p className="section-kicker"><span /> PAYMENT RECORD · #{payment.paymentId}</p><h2 id="payment-details-title">Payment details</h2></div><button className="admin-tour-icon-button" type="button" aria-label="Close payment details" onClick={onClose}><X size={19} /></button></header>
        <dl className="admin-payment-details__grid"><div><dt>Amount</dt><dd>{displayAmount(payment.amount)}</dd></div><div><dt>Method</dt><dd>{payment.method || '—'}</dd></div><div><dt>Payment date</dt><dd>{formatDate(payment.paymentDate)}</dd></div><div><dt>Payment status</dt><dd>{payment.payStatus || '—'}</dd></div><div><dt>Booking</dt><dd>#{payment.bookingId} · {payment.tour?.tourName || 'Tour unavailable'}</dd></div><div><dt>Customer</dt><dd>{payment.customer?.customerName || '—'} · #{payment.customer?.customerId ?? '—'}</dd></div><div><dt>Booking status</dt><dd>{payment.booking?.status || '—'}</dd></div><div><dt>Booking date</dt><dd>{formatDate(payment.booking?.bookingDate)}</dd></div></dl>
        <div className="admin-tour-dialog__actions"><button className="admin-tour-cancel-button" type="button" onClick={onClose}>Close</button></div>
      </section>
    </div>
  );
}
