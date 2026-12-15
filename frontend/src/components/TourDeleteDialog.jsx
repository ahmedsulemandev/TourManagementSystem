import { LoaderCircle, X } from 'lucide-react';

export default function TourDeleteDialog({ tour, isDeleting, error, onCancel, onConfirm }) {
  return (
    <div className="admin-tour-dialog-shade" onMouseDown={(event) => { if (event.target === event.currentTarget && !isDeleting) onCancel(); }}>
      <section className="admin-tour-delete-dialog" role="alertdialog" aria-modal="true" aria-labelledby="tour-delete-title" aria-describedby="tour-delete-description">
        <button className="admin-tour-icon-button admin-tour-delete-dialog__close" type="button" aria-label="Close deletion confirmation" onClick={onCancel} disabled={isDeleting}><X size={19} /></button>
        <p className="section-kicker"><span /> CONFIRM ACTION</p>
        <h2 id="tour-delete-title">Delete this tour?</h2>
        <p id="tour-delete-description"><strong>{tour.tourName}</strong> will be removed if it has no booking or review history. Existing historical records are never removed.</p>
        {error && <div className="form-alert" role="alert">{error}</div>}
        <div className="admin-tour-dialog__actions"><button className="admin-tour-cancel-button" type="button" onClick={onCancel} disabled={isDeleting}>Keep tour</button><button className="admin-tour-danger-button" type="button" onClick={onConfirm} disabled={isDeleting}>{isDeleting ? <><LoaderCircle size={16} className="button-spinner" /> Deleting…</> : 'Delete tour'}</button></div>
      </section>
    </div>
  );
}
