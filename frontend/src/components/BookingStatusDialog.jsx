import { LoaderCircle, X } from 'lucide-react';

export default function BookingStatusDialog({ booking, status, isSaving, error, onClose, onConfirm }) {
  return (
    <div className="admin-tour-dialog-shade" onMouseDown={(event) => { if (event.target === event.currentTarget && !isSaving) onClose(); }}>
      <section className="admin-tour-delete-dialog" role="alertdialog" aria-modal="true" aria-labelledby="booking-status-title" aria-describedby="booking-status-description">
        <button className="admin-tour-icon-button admin-tour-delete-dialog__close" type="button" aria-label="Close status confirmation" onClick={onClose} disabled={isSaving}><X size={19} /></button>
        <p className="section-kicker"><span /> BOOKING STATUS</p>
        <h2 id="booking-status-title">{status === 'Confirmed' ? 'Confirm this booking?' : 'Cancel this booking?'}</h2>
        <p id="booking-status-description">Booking <strong>#{booking.bookingId}</strong> for <strong>{booking.tourName}</strong> will be marked <strong>{status}</strong>. This action only changes the booking status; payment records are not changed.</p>
        {error && <div className="form-alert" role="alert">{error}</div>}
        <div className="admin-tour-dialog__actions"><button className="admin-tour-cancel-button" type="button" onClick={onClose} disabled={isSaving}>Go back</button><button className={status === 'Confirmed' ? 'button-primary' : 'admin-tour-danger-button'} type="button" onClick={() => onConfirm(status)} disabled={isSaving}>{isSaving ? <><LoaderCircle size={16} className="button-spinner" /> Saving…</> : status === 'Confirmed' ? 'Confirm booking' : 'Cancel booking'}</button></div>
      </section>
    </div>
  );
}
