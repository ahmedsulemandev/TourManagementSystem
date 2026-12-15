import { useEffect, useState } from 'react';
import { Eye, LoaderCircle, RotateCcw, Search } from 'lucide-react';
import StaffRecordDetailsDialog from '../components/StaffRecordDetailsDialog';
import { getErrorMessage } from '../services/publicService';
import { getStaffBookingById, getStaffBookingFilters, getStaffBookings } from '../services/staffWorkspaceService';

const dateLabel = (value) => {
  if (!value) return '—';
  const date = new Date(`${value}T00:00:00`);
  return Number.isNaN(date.valueOf()) ? value : new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' }).format(date);
};

export default function StaffBookingsPage() {
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [applied, setApplied] = useState({});
  const [items, setItems] = useState([]);
  const [statuses, setStatuses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterError, setFilterError] = useState('');
  const [error, setError] = useState('');
  const [reload, setReload] = useState(0);
  const [detail, setDetail] = useState(null);

  useEffect(() => {
    let active = true;
    getStaffBookings(applied).then((rows) => { if (active) { setItems(rows); setError(''); } })
      .catch((err) => { if (active) setError(getErrorMessage(err)); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [applied, reload]);
  useEffect(() => {
    let active = true;
    getStaffBookingFilters().then(({ statuses: values }) => { if (active) setStatuses(values); })
      .catch((err) => { if (active) setFilterError(getErrorMessage(err)); });
    return () => { active = false; };
  }, [reload]);

  const refresh = () => { setLoading(true); setReload((value) => value + 1); };
  async function showDetails(item) {
    setDetail({ record: item, loading: true, error: '' });
    try { setDetail({ record: await getStaffBookingById(item.bookingId), loading: false, error: '' }); }
    catch (err) { setDetail({ record: item, loading: false, error: getErrorMessage(err) }); }
  }

  return <div className="workspace-page staff-records-page">
    <div className="workspace-page__eyebrow">STAFF WORKSPACE <span /> BOOKING RECORDS</div>
    <header className="admin-tours-heading"><div><p className="section-kicker"><span /> MOUNTAINMATE OPERATIONS</p><h1>Bookings.</h1><p>Review booking details and their current status.</p></div></header>
    <section className="admin-tours-filter-panel" aria-label="Search and filter bookings"><form className="staff-record-filters" onSubmit={(event) => { event.preventDefault(); setLoading(true); setApplied({ search: search.trim(), status }); }}>
      <label className="admin-tour-search" htmlFor="staff-booking-search"><Search size={16} /><input id="staff-booking-search" type="search" maxLength={100} value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search booking ID or tour name" /></label>
      <label><span>Booking status</span><select value={status} onChange={(event) => setStatus(event.target.value)}><option value="">All statuses</option>{statuses.map((value) => <option key={value} value={value}>{value}</option>)}</select></label>
      <button className="admin-tour-filter-button" type="submit">Apply filters</button><button className="admin-tour-clear-button" type="button" onClick={() => { setSearch(''); setStatus(''); setApplied({}); setLoading(true); }}>Clear</button>
    </form>{filterError && <p className="staff-record-filter-error" role="status">Status options unavailable: {filterError}</p>}</section>
    <section className="admin-tours-list"><div className="admin-tours-list-heading"><div><h2>Booking records</h2><p>{loading ? 'Loading records…' : `${items.length} ${items.length === 1 ? 'booking' : 'bookings'}`}</p></div><button className="admin-tour-refresh-button" type="button" onClick={refresh} disabled={loading}><RotateCcw size={15} /> Refresh</button></div>
      {loading ? <div className="workspace-loading"><LoaderCircle size={19} /> Loading bookings…</div> : error ? <div className="workspace-error" role="alert"><p>{error}</p><button type="button" onClick={refresh}>Try again</button></div> : items.length === 0 ? <div className="workspace-empty workspace-empty--panel">No bookings match these filters.</div> :
        <div className="workspace-panel workspace-table-panel staff-record-table-panel"><div className="workspace-table-wrap"><table className="workspace-table staff-record-table"><thead><tr><th>Booking ID</th><th>Tour</th><th>Booking date</th><th>Persons</th><th>Status</th><th>Details</th></tr></thead><tbody>{items.map((item) => <tr key={item.bookingId}><td><strong>#{item.bookingId}</strong></td><td><strong>{item.tourName || 'Tour unavailable'}</strong><small>Tour ID #{item.tourId}</small></td><td>{dateLabel(item.bookingDate)}</td><td>{item.numPersons ?? '—'}</td><td><span className="workspace-status">{item.status || '—'}</span></td><td><button className="admin-review-details-button" type="button" onClick={() => showDetails(item)} aria-label={`View booking ${item.bookingId}`}><Eye size={15} /> Details</button></td></tr>)}</tbody></table></div></div>}
    </section>
    {detail && <StaffRecordDetailsDialog type="booking" record={detail.record} loading={detail.loading} error={detail.error} onClose={() => setDetail(null)} />}
  </div>;
}
