import { useEffect, useState } from 'react';
import { Eye, LoaderCircle, Pencil, Plus, RotateCcw, Search, Trash2 } from 'lucide-react';
import PaymentDetailsDialog from '../components/PaymentDetailsDialog';
import PaymentFormDialog from '../components/PaymentFormDialog';
import { getErrorMessage } from '../services/publicService';
import { createAdminPayment, deleteAdminPayment, getAdminPayments, updateAdminPayment } from '../services/adminPaymentService';
import { getAdminBookings } from '../services/adminBookingService';

const formatDate = (value) => {
  if (!value) return '—';
  const date = new Date(value + 'T00:00:00');
  return Number.isNaN(date.valueOf()) ? value : new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' }).format(date);
};
const displayAmount = (value) => value === null || value === undefined ? '—' : Number(value).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export default function AdminPaymentsPage() {
  const [filters, setFilters] = useState({ search: '', payStatus: '', method: '', bookingId: '' });
  const [appliedFilters, setAppliedFilters] = useState({});
  const [reload, setReload] = useState(0);
  const [payments, setPayments] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [bookingError, setBookingError] = useState('');
  const [validationError, setValidationError] = useState('');
  const [formState, setFormState] = useState(null);
  const [detail, setDetail] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [saving, setSaving] = useState(false);
  const [operationError, setOperationError] = useState('');
  const [message, setMessage] = useState('');

  useEffect(() => {
    let active = true;
    Promise.allSettled([getAdminPayments(appliedFilters), getAdminBookings()])
      .then(([paymentResult, bookingResult]) => {
        if (!active) return;
        if (paymentResult.status === 'fulfilled') { setPayments(paymentResult.value); setError(''); }
        else setError(getErrorMessage(paymentResult.reason));
        if (bookingResult.status === 'fulfilled') { setBookings(bookingResult.value); setBookingError(''); }
        else setBookingError(getErrorMessage(bookingResult.reason));
      })
      .catch((requestError) => { if (active) setError(getErrorMessage(requestError)); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [appliedFilters, reload]);

  function refresh() { setLoading(true); setReload((value) => value + 1); }
  function applyFilters(event) {
    event.preventDefault();
    if (filters.bookingId && (!/^\d+$/.test(filters.bookingId) || Number(filters.bookingId) < 1 || Number(filters.bookingId) > 2147483647)) return setValidationError('Enter a valid positive Booking ID.');
    setValidationError(''); setError(''); setLoading(true); setAppliedFilters({ ...filters });
  }
  function clearFilters() { setFilters({ search: '', payStatus: '', method: '', bookingId: '' }); setAppliedFilters({}); setValidationError(''); setLoading(true); }

  async function savePayment(payload) {
    setSaving(true); setOperationError('');
    try {
      if (formState?.payment) {
        await updateAdminPayment(formState.payment.paymentId, payload);
        setMessage(`Payment #${formState.payment.paymentId} was updated.`);
      } else {
        const created = await createAdminPayment(payload);
        setMessage(`Payment #${created.paymentId} was added.`);
      }
      setFormState(null); refresh();
    } catch (requestError) { setOperationError(getErrorMessage(requestError)); }
    finally { setSaving(false); }
  }

  async function confirmDelete() {
    setSaving(true); setOperationError('');
    try {
      await deleteAdminPayment(deleting.paymentId);
      setMessage(`Payment #${deleting.paymentId} was deleted.`); setDeleting(null); refresh();
    } catch (requestError) { setOperationError(getErrorMessage(requestError)); }
    finally { setSaving(false); }
  }

  return (
    <div className="workspace-page admin-payments-page">
      <div className="workspace-page__eyebrow">ADMINISTRATION <span /> PAYMENT RECORDS</div>
      <header className="admin-tours-heading"><div><p className="section-kicker"><span /> MOUNTAINMATE OPERATIONS</p><h1>Payments.</h1><p>Manage manual payment records linked to customer bookings.</p></div><button className="button-primary payment-add-button" type="button" onClick={() => { setOperationError(''); setFormState({ payment: null }); }}><Plus size={16} /> Add payment</button></header>
      {message && <div className="admin-tours-success" role="status">{message}<button type="button" aria-label="Dismiss message" onClick={() => setMessage('')}>×</button></div>}
      {bookingError && <div className="form-alert admin-tours-alert" role="alert">Could not load bookings for the payment form. <button type="button" onClick={refresh}>Try again</button> {bookingError}</div>}
      <section className="admin-tours-filter-panel" aria-label="Search and filter payments"><form className="admin-payment-filters" onSubmit={applyFilters}>
        <label className="admin-tour-search" htmlFor="payment-search"><Search size={16} /><input id="payment-search" type="search" value={filters.search} onChange={(event) => setFilters((current) => ({ ...current, search: event.target.value }))} placeholder="Search payment, booking, customer or tour" /></label>
        <label><span>Payment status</span><input value={filters.payStatus} maxLength={30} onChange={(event) => setFilters((current) => ({ ...current, payStatus: event.target.value }))} placeholder="Any status" /></label>
        <label><span>Method</span><input value={filters.method} maxLength={30} onChange={(event) => setFilters((current) => ({ ...current, method: event.target.value }))} placeholder="Any method" /></label>
        <label><span>Booking ID</span><input inputMode="numeric" value={filters.bookingId} onChange={(event) => setFilters((current) => ({ ...current, bookingId: event.target.value }))} placeholder="Any booking" /></label>
        <button className="admin-tour-filter-button" type="submit">Apply</button><button className="admin-tour-clear-button" type="button" onClick={clearFilters}>Clear</button>
      </form>{validationError && <p className="admin-booking-validation" role="alert">{validationError}</p>}</section>
      <section className="admin-tours-list" aria-labelledby="admin-payments-list-title"><div className="admin-tours-list-heading"><div><h2 id="admin-payments-list-title">Payment records</h2><p>{loading ? 'Loading records…' : `${payments.length} ${payments.length === 1 ? 'payment' : 'payments'}`}</p></div><button className="admin-tour-refresh-button" type="button" onClick={refresh} disabled={loading} aria-label="Refresh payments"><RotateCcw size={15} /> Refresh</button></div>
        {loading ? <div className="workspace-loading"><LoaderCircle size={19} /> Loading payments…</div> : error ? <div className="workspace-error" role="alert"><p>{error}</p><button type="button" onClick={refresh}>Try again</button></div> : payments.length === 0 ? <div className="workspace-empty workspace-empty--panel">No payment records match these filters.</div> : <div className="workspace-panel workspace-table-panel admin-payments-table-panel"><div className="workspace-table-wrap"><table className="workspace-table admin-payments-table"><thead><tr><th>Payment</th><th>Booking</th><th>Customer</th><th>Tour</th><th>Amount</th><th>Method</th><th>Payment date</th><th>Status</th><th>Actions</th></tr></thead><tbody>{payments.map((payment) => <tr key={payment.paymentId}><td><strong>#{payment.paymentId}</strong></td><td>#{payment.bookingId}</td><td>{payment.customer?.customerName || '—'}</td><td>{payment.tour?.tourName || '—'}</td><td>{displayAmount(payment.amount)}</td><td>{payment.method || '—'}</td><td>{formatDate(payment.paymentDate)}</td><td><span className="admin-booking-status">{payment.payStatus || '—'}</span></td><td><div className="admin-payment-actions"><button type="button" aria-label={`View payment ${payment.paymentId}`} onClick={() => setDetail(payment)}><Eye size={15} /> Details</button><button type="button" aria-label={`Edit payment ${payment.paymentId}`} onClick={() => { setOperationError(''); setFormState({ payment }); }}><Pencil size={14} /> Edit</button><button type="button" aria-label={`Delete payment ${payment.paymentId}`} onClick={() => { setOperationError(''); setDeleting(payment); }}><Trash2 size={14} /> Delete</button></div></td></tr>)}</tbody></table></div></div>}
      </section>
      {formState && <PaymentFormDialog payment={formState.payment} bookings={bookings} isSaving={saving} error={operationError} onClose={() => { if (!saving) { setFormState(null); setOperationError(''); } }} onSubmit={savePayment} />}
      {detail && <PaymentDetailsDialog payment={detail} onClose={() => setDetail(null)} />}
      {deleting && <div className="admin-tour-dialog-shade"><section className="admin-tour-delete-dialog" role="alertdialog" aria-modal="true" aria-labelledby="payment-delete-title"><button className="admin-tour-icon-button admin-tour-delete-dialog__close" type="button" aria-label="Close confirmation" onClick={() => { if (!saving) { setDeleting(null); setOperationError(''); } }}><span aria-hidden="true">×</span></button><p className="section-kicker"><span /> CONFIRM ACTION</p><h2 id="payment-delete-title">Delete payment record?</h2><p>This will remove payment <strong>#{deleting.paymentId}</strong> from its booking record.</p>{operationError && <div className="form-alert" role="alert">{operationError}</div>}<div className="admin-tour-dialog__actions"><button className="admin-tour-cancel-button" type="button" onClick={() => { setDeleting(null); setOperationError(''); }} disabled={saving}>Keep payment</button><button className="admin-tour-danger-button" type="button" onClick={confirmDelete} disabled={saving}>{saving ? <><LoaderCircle size={15} /> Deleting…</> : <><Trash2 size={15} /> Delete payment</>}</button></div></section></div>}
    </div>
  );
}
