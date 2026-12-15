import { useEffect, useState } from 'react';
import { Eye, LoaderCircle, RotateCcw, Search } from 'lucide-react';
import BookingDetailsDialog from '../components/BookingDetailsDialog';
import BookingStatusDialog from '../components/BookingStatusDialog';
import { getErrorMessage } from '../services/publicService';
import { getAdminBookingById, getAdminBookings, updateAdminBookingStatus } from '../services/adminBookingService';

const STATUS_OPTIONS = ['Pending', 'Confirmed', 'Cancelled'];
const formatDate = (value) => {
  if (!value) return '—';
  const date = new Date(value + 'T00:00:00');
  return Number.isNaN(date.valueOf()) ? value : new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' }).format(date);
};

export default function AdminBookingsPage() {
  const [bookingId, setBookingId] = useState('');
  const [status, setStatus] = useState('');
  const [appliedFilters, setAppliedFilters] = useState({});
  const [reload, setReload] = useState(0);
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [validationError, setValidationError] = useState('');
  const [operationError, setOperationError] = useState('');
  const [message, setMessage] = useState('');
  const [detailState, setDetailState] = useState(null);
  const [pendingUpdate, setPendingUpdate] = useState(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    getAdminBookings(appliedFilters)
      .then((items) => { if (active) { setBookings(items); setError(''); } })
      .catch((requestError) => { if (active) setError(getErrorMessage(requestError)); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [appliedFilters, reload]);

  function refresh() {
    setLoading(true);
    setReload((value) => value + 1);
  }

  function applyFilters(event) {
    event.preventDefault();
    if (bookingId && (!/^\d+$/.test(bookingId) || Number(bookingId) < 1 || Number(bookingId) > 2147483647)) {
      setValidationError('Enter a valid positive Booking ID.');
      return;
    }
    setValidationError('');
    setError('');
    setLoading(true);
    setAppliedFilters({ bookingId: bookingId.trim(), status });
  }

  function clearFilters() {
    setBookingId('');
    setStatus('');
    setValidationError('');
    setError('');
    setLoading(true);
    setAppliedFilters({});
  }

  async function openDetails(booking) {
    setDetailState({ booking, loading: true, error: '' });
    try {
      const detail = await getAdminBookingById(booking.bookingId);
      setDetailState({ booking: detail, loading: false, error: '' });
    } catch (requestError) {
      setDetailState({ booking, loading: false, error: getErrorMessage(requestError) });
    }
  }

  async function confirmStatusUpdate(nextStatus) {
    setSaving(true);
    setOperationError('');
    try {
      const updated = await updateAdminBookingStatus(pendingUpdate.bookingId, nextStatus);
      setMessage('Booking #' + updated.bookingId + ' was marked ' + updated.status + '.');
      setPendingUpdate(null);
      if (detailState?.booking.bookingId === updated.bookingId) setDetailState({ booking: updated, loading: false, error: '' });
      refresh();
    } catch (requestError) {
      setOperationError(getErrorMessage(requestError));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="workspace-page admin-bookings-page">
      <div className="workspace-page__eyebrow">ADMINISTRATION <span /> BOOKING RECORDS</div>
      <header className="admin-tours-heading">
        <div><p className="section-kicker"><span /> MOUNTAINMATE OPERATIONS</p><h1>Bookings.</h1><p>Review customer requests, payment records and booking status.</p></div>
      </header>
      {message && <div className="admin-tours-success" role="status">{message}<button type="button" aria-label="Dismiss message" onClick={() => setMessage('')}>×</button></div>}
      {operationError && !pendingUpdate && <div className="form-alert admin-tours-alert" role="alert">{operationError}</div>}

      <section className="admin-tours-filter-panel" aria-label="Search and filter bookings">
        <form className="admin-booking-filters" onSubmit={applyFilters}>
          <label className="admin-tour-search" htmlFor="admin-booking-id"><Search size={16} /><input id="admin-booking-id" type="search" inputMode="numeric" value={bookingId} onChange={(event) => { setBookingId(event.target.value); setValidationError(''); }} placeholder="Search by booking ID" /></label>
          <label><span>Booking status</span><select value={status} onChange={(event) => setStatus(event.target.value)}><option value="">All statuses</option>{STATUS_OPTIONS.map((item) => <option key={item} value={item}>{item}</option>)}</select></label>
          <button className="admin-tour-filter-button" type="submit">Apply filters</button>
          <button className="admin-tour-clear-button" type="button" onClick={clearFilters}>Clear</button>
        </form>
        {validationError && <p className="admin-booking-validation" role="alert">{validationError}</p>}
      </section>

      <section className="admin-tours-list" aria-labelledby="admin-bookings-list-title">
        <div className="admin-tours-list-heading"><div><h2 id="admin-bookings-list-title">Booking records</h2><p>{loading ? 'Loading records…' : bookings.length + ' ' + (bookings.length === 1 ? 'booking' : 'bookings')}</p></div><button className="admin-tour-refresh-button" type="button" onClick={refresh} disabled={loading} aria-label="Refresh booking data"><RotateCcw size={15} /> Refresh</button></div>
        {loading ? <div className="workspace-loading"><LoaderCircle size={19} /> Loading bookings…</div> : error ? <div className="workspace-error" role="alert"><p>{error}</p><button type="button" onClick={refresh}>Try again</button></div> : bookings.length === 0 ? <div className="workspace-empty workspace-empty--panel">No bookings match these filters.</div> : (
          <div className="workspace-panel workspace-table-panel admin-bookings-table-panel">
            <div className="workspace-table-wrap"><table className="workspace-table admin-bookings-table"><thead><tr><th>Reference</th><th>Customer</th><th>Tour</th><th>Booking date</th><th>Persons</th><th>Status</th><th>Payment records</th><th>Actions</th></tr></thead><tbody>
              {bookings.map((booking) => (
                <tr key={booking.bookingId}>
                  <td><strong>#{booking.bookingId}</strong></td>
                  <td><strong>{booking.customer.customerName || 'Customer'}</strong><small>{booking.customer.email || 'Email unavailable'}</small></td>
                  <td><strong>{booking.tourName || 'Tour unavailable'}</strong><small>Tour ID #{booking.tourId}</small></td>
                  <td>{formatDate(booking.bookingDate)}</td>
                  <td>{booking.numPersons ?? '—'}</td>
                  <td><span className={'admin-booking-status admin-booking-status--' + booking.status?.toLowerCase()}>{booking.status || '—'}</span></td>
                  <td>{booking.payments.length ? <div className="admin-booking-payment-summary"><strong>{booking.payments.length} {booking.payments.length === 1 ? 'record' : 'records'}</strong>{[...new Set(booking.payments.map((payment) => payment.payStatus).filter(Boolean))].map((paymentStatus) => <small key={paymentStatus}>{paymentStatus}</small>)}</div> : <span className="admin-tours-muted">None</span>}</td>
                  <td><div className="admin-booking-actions"><button className="admin-booking-view-button" type="button" onClick={() => openDetails(booking)} aria-label={'View booking ' + booking.bookingId}><Eye size={15} /> Details</button>{booking.status === 'Pending' && <><button type="button" className="admin-booking-confirm-button" onClick={() => { setOperationError(''); setPendingUpdate({ bookingId: booking.bookingId, tourName: booking.tourName, status: 'Confirmed' }); }}>Confirm</button><button type="button" className="admin-booking-cancel-button" onClick={() => { setOperationError(''); setPendingUpdate({ bookingId: booking.bookingId, tourName: booking.tourName, status: 'Cancelled' }); }}>Cancel</button></>}</div></td>
                </tr>
              ))}
            </tbody></table></div>
          </div>
        )}
      </section>
      {detailState && <BookingDetailsDialog booking={detailState.booking} loading={detailState.loading} error={detailState.error} onClose={() => setDetailState(null)} />}
      {pendingUpdate && <BookingStatusDialog booking={pendingUpdate} status={pendingUpdate.status} isSaving={saving} error={operationError} onClose={() => { if (!saving) { setPendingUpdate(null); setOperationError(''); } }} onConfirm={confirmStatusUpdate} />}
    </div>
  );
}
