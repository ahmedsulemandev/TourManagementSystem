import { useEffect, useMemo, useState } from 'react';
import { LoaderCircle, X } from 'lucide-react';

const today = () => {
  const date = new Date();
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
};

const initialValues = (payment) => ({
  bookingId: payment?.bookingId ? String(payment.bookingId) : '',
  amount: payment?.amount ?? '',
  method: payment?.method ?? '',
  paymentDate: payment?.paymentDate || today(),
  payStatus: payment?.payStatus ?? ''
});

export default function PaymentFormDialog({ payment, bookings, isSaving, error, onClose, onSubmit }) {
  const [values, setValues] = useState(() => initialValues(payment));
  const [formError, setFormError] = useState('');
  const selectedBooking = useMemo(() => bookings.find((item) => String(item.bookingId) === values.bookingId), [bookings, values.bookingId]);

  useEffect(() => {
    const handleKey = (event) => { if (event.key === 'Escape' && !isSaving) onClose(); };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isSaving, onClose]);

  function updateField(event) {
    const { name, value } = event.target;
    setValues((current) => ({ ...current, [name]: value }));
    setFormError('');
  }

  function submit(event) {
    event.preventDefault();
    if (!values.bookingId || !selectedBooking) return setFormError('Select an existing booking.');
    if (values.amount === '' || !/^\d+(?:\.\d{1,2})?$/.test(String(values.amount)) || Number(values.amount) > 99999999.99) return setFormError('Enter an amount up to 99,999,999.99 with no more than two decimal places.');
    if (!values.method.trim() || [...values.method.trim()].length > 30) return setFormError('Enter a method of at most 30 characters.');
    if (!values.payStatus.trim() || [...values.payStatus.trim()].length > 30) return setFormError('Enter a payment status of at most 30 characters.');
    const dateParts = values.paymentDate.split('-').map(Number);
    const parsedDate = /^\d{4}-\d{2}-\d{2}$/.test(values.paymentDate) ? new Date(Date.UTC(dateParts[0], dateParts[1] - 1, dateParts[2])) : null;
    if (!parsedDate || parsedDate.getUTCFullYear() !== dateParts[0] || parsedDate.getUTCMonth() !== dateParts[1] - 1 || parsedDate.getUTCDate() !== dateParts[2]) return setFormError('Select a valid payment date.');
    onSubmit({ bookingId: Number(values.bookingId), amount: Number(values.amount), method: values.method.trim(), paymentDate: values.paymentDate, payStatus: values.payStatus.trim() });
  }

  return (
    <div className="admin-tour-dialog-shade" onMouseDown={(event) => { if (event.target === event.currentTarget && !isSaving) onClose(); }}>
      <section className="admin-tour-dialog payment-dialog" role="dialog" aria-modal="true" aria-labelledby="payment-form-title">
        <header className="admin-tour-dialog__header"><div><p className="section-kicker"><span /> PAYMENT RECORD</p><h2 id="payment-form-title">{payment ? 'Edit payment' : 'Add payment'}</h2></div><button className="admin-tour-icon-button" type="button" aria-label="Close payment form" onClick={onClose} disabled={isSaving}><X size={19} /></button></header>
        <form className="admin-tour-form" onSubmit={submit} noValidate>
          <div className="admin-tour-form__grid">
            <label className="admin-tour-field admin-tour-field--wide"><span>Booking <b>*</b></span><select name="bookingId" value={values.bookingId} onChange={updateField} required><option value="">Select a booking</option>{bookings.map((booking) => <option key={booking.bookingId} value={booking.bookingId}>#{booking.bookingId} · {booking.tourName || 'Tour unavailable'} · {booking.customer.customerName || 'Customer'}</option>)}</select></label>
            {selectedBooking && <div className="payment-booking-context admin-tour-field--wide"><strong>Booking #{selectedBooking.bookingId}</strong><span>{selectedBooking.customer.customerName || 'Customer'} · {selectedBooking.tourName || 'Tour unavailable'}</span><small>{selectedBooking.customer.email || 'Email unavailable'} · {selectedBooking.numPersons ?? '—'} persons · {selectedBooking.status || 'Status unavailable'}</small></div>}
            <label className="admin-tour-field"><span>Amount <b>*</b></span><input name="amount" type="number" min="0" max="99999999.99" step="0.01" value={values.amount} onChange={updateField} required /></label>
            <label className="admin-tour-field"><span>Method <b>*</b></span><input name="method" maxLength={30} value={values.method} onChange={updateField} required /></label>
            <label className="admin-tour-field"><span>Payment date <b>*</b></span><input name="paymentDate" type="date" value={values.paymentDate} onChange={updateField} required /></label>
            <label className="admin-tour-field"><span>Payment status <b>*</b></span><input name="payStatus" maxLength={30} value={values.payStatus} onChange={updateField} required /></label>
          </div>
          {(formError || error) && <div className="form-alert admin-tours-alert" role="alert">{formError || error}</div>}
          <div className="admin-tour-dialog__actions"><button className="admin-tour-cancel-button" type="button" onClick={onClose} disabled={isSaving}>Cancel</button><button className="button-primary" type="submit" disabled={isSaving}>{isSaving ? <><LoaderCircle size={15} /> Saving…</> : payment ? 'Save changes' : 'Add payment'}</button></div>
        </form>
      </section>
    </div>
  );
}
