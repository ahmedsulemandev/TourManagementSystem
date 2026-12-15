import { LoaderCircle, X } from 'lucide-react';

const dateLabel = (value) => {
  if (!value) return 'Not recorded';
  const date = new Date(`${value}T00:00:00`);
  return Number.isNaN(date.valueOf()) ? value : new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' }).format(date);
};

export default function StaffRecordDetailsDialog({ type, record, loading, error, onClose }) {
  const isBooking = type === 'booking';
  const id = isBooking ? record.bookingId : record.reviewId;
  return (
    <div className="admin-tour-dialog-shade" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <section className="admin-tour-dialog staff-record-dialog" role="dialog" aria-modal="true" aria-labelledby="staff-record-title">
        <header className="admin-tour-dialog__header">
          <div><p className="section-kicker"><span /> {isBooking ? 'BOOKING RECORD' : 'REVIEW RECORD'} · #{id}</p><h2 id="staff-record-title">{isBooking ? 'Booking details' : 'Review details'}</h2></div>
          <button className="admin-tour-icon-button" type="button" aria-label="Close details" onClick={onClose}><X size={19} /></button>
        </header>
        {loading ? <div className="workspace-loading"><LoaderCircle size={18} /> Loading details…</div> : error ? <div className="form-alert" role="alert">{error}</div> : isBooking ? (
          <dl className="staff-record-fields">
            <div><dt>Booking ID</dt><dd>#{record.bookingId}</dd></div><div><dt>Tour</dt><dd>{record.tourName || 'Tour unavailable'} · #{record.tourId}</dd></div>
            <div><dt>Booking date</dt><dd>{dateLabel(record.bookingDate)}</dd></div><div><dt>Number of persons</dt><dd>{record.numPersons ?? 'Not recorded'}</dd></div>
            <div><dt>Status</dt><dd>{record.status || 'Not recorded'}</dd></div>
          </dl>
        ) : (
          <div className="admin-review-details staff-review-details">
            <dl><div><dt>Review ID</dt><dd>#{record.reviewId}</dd></div><div><dt>Rating</dt><dd>{record.reviewRating ?? 'Not recorded'}</dd></div><div><dt>Review date</dt><dd>{dateLabel(record.reviewDate)}</dd></div><div><dt>Tour</dt><dd>{record.tourName || 'Tour unavailable'} · #{record.tourId}</dd></div></dl>
            <section className="admin-review-comment"><h3>Comment</h3><p>{record.comment || 'No written comment was provided.'}</p></section>
          </div>
        )}
        <div className="admin-tour-dialog__actions"><button className="admin-tour-cancel-button" type="button" onClick={onClose}>Close</button></div>
      </section>
    </div>
  );
}
