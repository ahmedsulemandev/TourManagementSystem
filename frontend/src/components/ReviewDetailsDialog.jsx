import { LoaderCircle, X } from 'lucide-react';

const formatDate = (value) => {
  if (!value) return 'Not recorded';
  const date = new Date(value + 'T00:00:00');
  return Number.isNaN(date.valueOf()) ? value : new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' }).format(date);
};

export default function ReviewDetailsDialog({ review, loading, error, onClose }) {
  return (
    <div className="admin-tour-dialog-shade" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <section className="admin-tour-dialog admin-review-details-dialog" role="dialog" aria-modal="true" aria-labelledby="admin-review-details-title">
        <header className="admin-tour-dialog__header">
          <div><p className="section-kicker"><span /> REVIEW RECORD · #{review.reviewId}</p><h2 id="admin-review-details-title">Review details</h2></div>
          <button className="admin-tour-icon-button" type="button" aria-label="Close review details" onClick={onClose}><X size={19} /></button>
        </header>
        {loading ? <div className="workspace-loading"><LoaderCircle size={18} /> Loading review details…</div> : error ? <div className="form-alert" role="alert">{error}</div> : (
          <div className="admin-review-details">
            <dl>
              <div><dt>Review ID</dt><dd>#{review.reviewId}</dd></div>
              <div><dt>Rating value</dt><dd>{review.reviewRating ?? 'Not recorded'}</dd></div>
              <div><dt>Customer</dt><dd>{review.customerName || 'Name not available'} · #{review.customerId}</dd></div>
              <div><dt>Tour</dt><dd>{review.tourName || 'Tour not available'} · #{review.tourId}</dd></div>
              <div><dt>Review date</dt><dd>{formatDate(review.reviewDate)}</dd></div>
            </dl>
            <section className="admin-review-comment">
              <h3>Customer comment</h3>
              <p>{review.comment || 'No written comment was provided.'}</p>
            </section>
          </div>
        )}
        <div className="admin-tour-dialog__actions"><button className="admin-tour-cancel-button" type="button" onClick={onClose}>Close</button></div>
      </section>
    </div>
  );
}
