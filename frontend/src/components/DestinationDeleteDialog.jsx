import { LoaderCircle, X } from 'lucide-react';

export default function DestinationDeleteDialog({ destination, isDeleting, error, onCancel, onConfirm }) {
  return (
    <div className="admin-tour-dialog-shade" onMouseDown={(event) => { if (event.target === event.currentTarget && !isDeleting) onCancel(); }}>
      <section className="admin-tour-delete-dialog" role="alertdialog" aria-modal="true" aria-labelledby="destination-delete-title" aria-describedby="destination-delete-description">
        <button className="admin-tour-icon-button admin-tour-delete-dialog__close" type="button" aria-label="Close deletion confirmation" onClick={onCancel} disabled={isDeleting}><X size={19} /></button>
        <p className="section-kicker"><span /> CONFIRM ACTION</p>
        <h2 id="destination-delete-title">Delete this destination?</h2>
        <p id="destination-delete-description"><strong>{destination.destName}</strong> can only be removed when no tours are linked to it. Existing tour relationships will be preserved.</p>
        {error && <div className="form-alert" role="alert">{error}</div>}
        <div className="admin-tour-dialog__actions"><button className="admin-tour-cancel-button" type="button" onClick={onCancel} disabled={isDeleting}>Keep destination</button><button className="admin-tour-danger-button" type="button" onClick={onConfirm} disabled={isDeleting}>{isDeleting ? <><LoaderCircle size={16} className="button-spinner" /> Deleting…</> : 'Delete destination'}</button></div>
      </section>
    </div>
  );
}
