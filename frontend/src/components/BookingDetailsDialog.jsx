import { LoaderCircle, X } from 'lucide-react';

const formatAmount = (value) => value === null || value === undefined ? 'Not recorded' : Number(value).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const formatDate = (value) => {
  if (!value) return 'Not recorded';
  const date = new Date(value + 'T00:00:00');
  return Number.isNaN(date.valueOf()) ? value : new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' }).format(date);
};

export default function BookingDetailsDialog({ booking, loading, error, onClose }) {
  return (
    <div className="admin-tour-dialog-shade" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <section className="admin-tour-dialog admin-booking-details" role="dialog" aria-modal="true" aria-labelledby="booking-details-title">
        <header className="admin-tour-dialog__header">
          <div><p className="section-kicker"><span /> BOOKING RECORD · #{booking.bookingId}</p><h2 id="booking-details-title">Booking details</h2></div>
          <button className="admin-tour-icon-button" type="button" aria-label="Close booking details" onClick={onClose}><X size={19} /></button>
        </header>
        {loading ? <div className="workspace-loading"><LoaderCircle size={18} /> Loading booking details…</div> : error ? <div className="form-alert" role="alert">{error}</div> : (
          <div className="admin-booking-details__content">
            <section><h3>Booking</h3><dl><div><dt>Tour</dt><dd>{booking.tourName || '—'}</dd></div><div><dt>Booking date</dt><dd>{formatDate(booking.bookingDate)}</dd></div><div><dt>Number of persons</dt><dd>{booking.numPersons ?? '—'}</dd></div><div><dt>Status</dt><dd><span className={'admin-booking-status admin-booking-status--' + booking.status?.toLowerCase()}>{booking.status || '—'}</span></dd></div></dl></section>
            <section><h3>Customer</h3><dl><div><dt>Name</dt><dd>{booking.customer?.customerName || '—'}</dd></div><div><dt>Customer ID</dt><dd>#{booking.customer?.customerId ?? '—'}</dd></div><div><dt>Email</dt><dd>{booking.customer?.email || '—'}</dd></div><div><dt>Phone</dt><dd>{booking.customer?.phone || '—'}</dd></div><div><dt>City</dt><dd>{booking.customer?.city || '—'}</dd></div></dl></section>
            <section className="admin-booking-payments"><h3>Payment records</h3>{booking.payments?.length ? <div className="admin-booking-payment-list">{booking.payments.map((payment) => <article key={payment.paymentId}><div><strong>Payment #{payment.paymentId}</strong><span>{formatDate(payment.paymentDate)}</span></div><dl><div><dt>Amount</dt><dd>{formatAmount(payment.amount)}</dd></div><div><dt>Method</dt><dd>{payment.method || '—'}</dd></div><div><dt>Status</dt><dd>{payment.payStatus || '—'}</dd></div></dl></article>)}</div> : <p className="admin-booking-no-payments">No payment records are associated with this booking.</p>}</section>
          </div>
        )}
        <div className="admin-tour-dialog__actions"><button className="admin-tour-cancel-button" type="button" onClick={onClose}>Close</button></div>
      </section>
    </div>
  );
}
