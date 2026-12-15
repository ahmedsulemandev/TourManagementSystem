import { useEffect, useState } from 'react';
import { Eye, LoaderCircle, RotateCcw, Search, Star } from 'lucide-react';
import StaffRecordDetailsDialog from '../components/StaffRecordDetailsDialog';
import { getErrorMessage } from '../services/publicService';
import { getStaffReviewById, getStaffReviewFilters, getStaffReviews } from '../services/staffWorkspaceService';

const dateLabel = (value) => {
  if (!value) return '—';
  const date = new Date(`${value}T00:00:00`);
  return Number.isNaN(date.valueOf()) ? value : new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' }).format(date);
};
const preview = (text) => !text ? 'No written comment' : text.length > 130 ? `${text.slice(0, 127).trimEnd()}…` : text;

export default function StaffReviewsPage() {
  const [search, setSearch] = useState('');
  const [rating, setRating] = useState('');
  const [tourId, setTourId] = useState('');
  const [applied, setApplied] = useState({});
  const [items, setItems] = useState([]);
  const [options, setOptions] = useState({ ratings: [], tours: [] });
  const [loading, setLoading] = useState(true);
  const [optionsLoading, setOptionsLoading] = useState(true);
  const [error, setError] = useState('');
  const [optionsError, setOptionsError] = useState('');
  const [reload, setReload] = useState(0);
  const [detail, setDetail] = useState(null);

  useEffect(() => {
    let active = true;
    getStaffReviews(applied).then((rows) => { if (active) { setItems(rows); setError(''); } })
      .catch((err) => { if (active) setError(getErrorMessage(err)); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [applied, reload]);
  useEffect(() => {
    let active = true;
    getStaffReviewFilters().then((value) => { if (active) { setOptions(value); setOptionsError(''); } })
      .catch((err) => { if (active) setOptionsError(getErrorMessage(err)); })
      .finally(() => { if (active) setOptionsLoading(false); });
    return () => { active = false; };
  }, [reload]);

  const refresh = () => { setLoading(true); setOptionsLoading(true); setReload((value) => value + 1); };
  async function showDetails(item) {
    setDetail({ record: item, loading: true, error: '' });
    try { setDetail({ record: await getStaffReviewById(item.reviewId), loading: false, error: '' }); }
    catch (err) { setDetail({ record: item, loading: false, error: getErrorMessage(err) }); }
  }

  return <div className="workspace-page staff-records-page">
    <div className="workspace-page__eyebrow">STAFF WORKSPACE <span /> TOUR FEEDBACK</div>
    <header className="admin-tours-heading"><div><p className="section-kicker"><span /> MOUNTAINMATE OPERATIONS</p><h1>Reviews.</h1><p>Read guest feedback alongside its associated tour.</p></div></header>
    <section className="admin-tours-filter-panel" aria-label="Search and filter reviews"><form className="staff-review-filters" onSubmit={(event) => { event.preventDefault(); setLoading(true); setApplied({ search: search.trim(), rating, tourId }); }}>
      <label className="admin-tour-search" htmlFor="staff-review-search"><Search size={16} /><input id="staff-review-search" type="search" maxLength={100} value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search review ID or tour name" /></label>
      <label><span>Rating value</span><select value={rating} onChange={(event) => setRating(event.target.value)}><option value="">All ratings</option>{options.ratings.map((value) => <option key={String(value)} value={value}>{value}</option>)}</select></label>
      <label><span>Tour</span><select value={tourId} onChange={(event) => setTourId(event.target.value)}><option value="">All tours</option>{options.tours.map((tour) => <option key={tour.tourId} value={tour.tourId}>{tour.tourName} · #{tour.tourId}</option>)}</select></label>
      <button className="admin-tour-filter-button" type="submit" disabled={optionsLoading}>Apply filters</button><button className="admin-tour-clear-button" type="button" onClick={() => { setSearch(''); setRating(''); setTourId(''); setApplied({}); setLoading(true); }}>Clear</button>
    </form>{optionsLoading && <p className="admin-reviews-options-loading"><LoaderCircle size={14} /> Loading available filters…</p>}{optionsError && <div className="workspace-error staff-record-filter-error" role="alert"><p>{optionsError}</p><button type="button" onClick={refresh}>Retry filters</button></div>}</section>
    <section className="admin-tours-list"><div className="admin-tours-list-heading"><div><h2>Review records</h2><p>{loading ? 'Loading records…' : `${items.length} ${items.length === 1 ? 'review' : 'reviews'}`}</p></div><button className="admin-tour-refresh-button" type="button" onClick={refresh} disabled={loading}><RotateCcw size={15} /> Refresh</button></div>
      {loading ? <div className="workspace-loading"><LoaderCircle size={19} /> Loading reviews…</div> : error ? <div className="workspace-error" role="alert"><p>{error}</p><button type="button" onClick={refresh}>Try again</button></div> : items.length === 0 ? <div className="workspace-empty workspace-empty--panel">No reviews match these filters.</div> :
        <div className="workspace-panel workspace-table-panel staff-record-table-panel"><div className="workspace-table-wrap"><table className="workspace-table staff-review-table"><thead><tr><th>Review ID</th><th>Tour</th><th>Rating</th><th>Comment preview</th><th>Review date</th><th>Details</th></tr></thead><tbody>{items.map((item) => <tr key={item.reviewId}><td><strong>#{item.reviewId}</strong></td><td><strong>{item.tourName || 'Tour unavailable'}</strong><small>Tour ID #{item.tourId}</small></td><td><span className="admin-review-rating"><Star size={13} /> {item.reviewRating ?? '—'}</span></td><td><span className="admin-review-preview">{preview(item.comment)}</span></td><td>{dateLabel(item.reviewDate)}</td><td><button className="admin-review-details-button" type="button" onClick={() => showDetails(item)} aria-label={`View review ${item.reviewId}`}><Eye size={15} /> Details</button></td></tr>)}</tbody></table></div></div>}
    </section>
    {detail && <StaffRecordDetailsDialog type="review" record={detail.record} loading={detail.loading} error={detail.error} onClose={() => setDetail(null)} />}
  </div>;
}
