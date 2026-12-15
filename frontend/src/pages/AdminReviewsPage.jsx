import { useEffect, useState } from 'react';
import { Eye, LoaderCircle, RotateCcw, Search, Star } from 'lucide-react';
import ReviewDetailsDialog from '../components/ReviewDetailsDialog';
import { getErrorMessage } from '../services/publicService';
import { getAdminReviewById, getAdminReviewFilters, getAdminReviews } from '../services/adminReviewService';

const emptyFilters = { search: '', rating: '', tourId: '', customerId: '' };
const formatDate = (value) => {
  if (!value) return '—';
  const date = new Date(value + 'T00:00:00');
  return Number.isNaN(date.valueOf()) ? value : new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' }).format(date);
};
const commentPreview = (comment) => {
  if (!comment) return 'No written comment';
  return comment.length > 150 ? comment.slice(0, 147).trimEnd() + '…' : comment;
};

export default function AdminReviewsPage() {
  const [filters, setFilters] = useState(emptyFilters);
  const [appliedFilters, setAppliedFilters] = useState({});
  const [reload, setReload] = useState(0);
  const [reviews, setReviews] = useState([]);
  const [filterOptions, setFilterOptions] = useState({ ratings: [], tours: [], customers: [] });
  const [loading, setLoading] = useState(true);
  const [optionsLoading, setOptionsLoading] = useState(true);
  const [error, setError] = useState('');
  const [optionsError, setOptionsError] = useState('');
  const [detailState, setDetailState] = useState(null);

  useEffect(() => {
    let active = true;
    getAdminReviews(appliedFilters)
      .then((items) => { if (active) { setReviews(items); setError(''); } })
      .catch((requestError) => { if (active) setError(getErrorMessage(requestError)); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [appliedFilters, reload]);

  useEffect(() => {
    let active = true;
    getAdminReviewFilters()
      .then((items) => { if (active) { setFilterOptions(items); setOptionsError(''); } })
      .catch((requestError) => { if (active) setOptionsError(getErrorMessage(requestError)); })
      .finally(() => { if (active) setOptionsLoading(false); });
    return () => { active = false; };
  }, [reload]);

  function refresh() {
    setLoading(true);
    setOptionsLoading(true);
    setReload((value) => value + 1);
  }

  function applyFilters(event) {
    event.preventDefault();
    setLoading(true);
    setError('');
    setAppliedFilters({ ...filters });
  }

  function clearFilters() {
    setFilters({ ...emptyFilters });
    setAppliedFilters({});
    setLoading(true);
    setError('');
  }

  async function openDetails(review) {
    setDetailState({ review, loading: true, error: '' });
    try {
      const fullReview = await getAdminReviewById(review.reviewId);
      setDetailState({ review: fullReview, loading: false, error: '' });
    } catch (requestError) {
      setDetailState({ review, loading: false, error: getErrorMessage(requestError) });
    }
  }

  return (
    <div className="workspace-page admin-reviews-page">
      <div className="workspace-page__eyebrow">ADMINISTRATION <span /> CUSTOMER FEEDBACK</div>
      <header className="admin-tours-heading">
        <div><p className="section-kicker"><span /> MOUNTAINMATE COLLECTION</p><h1>Reviews.</h1><p>Read customer feedback alongside its tour and customer record.</p></div>
      </header>

      <section className="admin-tours-filter-panel" aria-label="Search and filter reviews">
        <form className="admin-reviews-filters" onSubmit={applyFilters}>
          <label className="admin-tour-search" htmlFor="admin-review-search"><Search size={16} /><input id="admin-review-search" type="search" maxLength={100} value={filters.search} onChange={(event) => setFilters((current) => ({ ...current, search: event.target.value }))} placeholder="Search review ID, customer, or tour" /></label>
          <label><span>Rating value</span><select value={filters.rating} onChange={(event) => setFilters((current) => ({ ...current, rating: event.target.value }))}><option value="">All ratings</option>{filterOptions.ratings.map((rating) => <option key={String(rating)} value={rating}>{rating}</option>)}</select></label>
          <label><span>Tour</span><select value={filters.tourId} onChange={(event) => setFilters((current) => ({ ...current, tourId: event.target.value }))}><option value="">All tours</option>{filterOptions.tours.map((tour) => <option key={tour.tourId} value={tour.tourId}>{tour.tourName} · #{tour.tourId}</option>)}</select></label>
          <label><span>Customer</span><select value={filters.customerId} onChange={(event) => setFilters((current) => ({ ...current, customerId: event.target.value }))}><option value="">All customers</option>{filterOptions.customers.map((customer) => <option key={customer.customerId} value={customer.customerId}>{customer.customerName} · #{customer.customerId}</option>)}</select></label>
          <button className="admin-tour-filter-button" type="submit" disabled={optionsLoading}>Apply filters</button>
          <button className="admin-tour-clear-button" type="button" onClick={clearFilters}>Clear</button>
        </form>
        {optionsLoading && <p className="admin-reviews-options-loading"><LoaderCircle size={14} /> Loading available filters…</p>}
        {optionsError && <div className="workspace-error admin-reviews-options-error" role="alert"><p>{optionsError}</p><button type="button" onClick={refresh}>Retry filters</button></div>}
      </section>

      <section className="admin-tours-list" aria-labelledby="admin-reviews-list-title">
        <div className="admin-tours-list-heading"><div><h2 id="admin-reviews-list-title">Review records</h2><p>{loading ? 'Loading records…' : reviews.length + ' ' + (reviews.length === 1 ? 'review' : 'reviews')}</p></div><button className="admin-tour-refresh-button" type="button" onClick={refresh} disabled={loading} aria-label="Refresh review data"><RotateCcw size={15} /> Refresh</button></div>
        {loading ? <div className="workspace-loading"><LoaderCircle size={19} /> Loading reviews…</div> : error ? <div className="workspace-error" role="alert"><p>{error}</p><button type="button" onClick={refresh}>Try again</button></div> : reviews.length === 0 ? <div className="workspace-empty workspace-empty--panel">No reviews match these filters.</div> : (
          <div className="workspace-panel workspace-table-panel admin-reviews-table-panel">
            <div className="workspace-table-wrap"><table className="workspace-table admin-reviews-table"><thead><tr><th>Review</th><th>Customer</th><th>Tour</th><th>Rating value</th><th>Comment preview</th><th>Review date</th><th>Details</th></tr></thead><tbody>
              {reviews.map((review) => (
                <tr key={review.reviewId}>
                  <td><strong>#{review.reviewId}</strong></td>
                  <td><strong>{review.customerName || 'Name unavailable'}</strong><small>Customer ID #{review.customerId}</small></td>
                  <td><strong>{review.tourName || 'Tour unavailable'}</strong><small>Tour ID #{review.tourId}</small></td>
                  <td><span className="admin-review-rating"><Star size={13} /> {review.reviewRating ?? '—'}</span></td>
                  <td><span className="admin-review-preview">{commentPreview(review.comment)}</span></td>
                  <td>{formatDate(review.reviewDate)}</td>
                  <td><button className="admin-review-details-button" type="button" onClick={() => openDetails(review)} aria-label={'View review ' + review.reviewId}><Eye size={15} /> View</button></td>
                </tr>
              ))}
            </tbody></table></div>
          </div>
        )}
      </section>
      {detailState && <ReviewDetailsDialog review={detailState.review} loading={detailState.loading} error={detailState.error} onClose={() => setDetailState(null)} />}
    </div>
  );
}
