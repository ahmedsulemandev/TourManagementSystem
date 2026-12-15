import { LoaderCircle, X } from 'lucide-react';

export default function CustomerDetailsDialog({ customer, loading, error, onClose, onEdit }) {
  return (
    <div className="admin-tour-dialog-shade" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <section className="admin-tour-dialog admin-customer-dialog" role="dialog" aria-modal="true" aria-labelledby="customer-details-title">
        <header className="admin-tour-dialog__header">
          <div><p className="section-kicker"><span /> CUSTOMER RECORD · #{customer.customerId}</p><h2 id="customer-details-title">Customer details</h2></div>
          <button className="admin-tour-icon-button" type="button" aria-label="Close customer details" onClick={onClose}><X size={19} /></button>
        </header>
        {loading ? <div className="workspace-loading"><LoaderCircle size={18} /> Loading customer details…</div> : error ? <div className="form-alert" role="alert">{error}</div> : (
          <dl className="admin-customer-details">
            <div><dt>Customer ID</dt><dd>#{customer.customerId}</dd></div>
            <div><dt>Full name</dt><dd>{customer.customerName || '—'}</dd></div>
            <div><dt>Email</dt><dd>{customer.email || '—'}</dd></div>
            <div><dt>Phone</dt><dd>{customer.customerPhone || '—'}</dd></div>
            <div><dt>City</dt><dd>{customer.city || '—'}</dd></div>
          </dl>
        )}
        <div className="admin-tour-dialog__actions"><button className="admin-tour-cancel-button" type="button" onClick={onClose}>Close</button>{!loading && !error && <button className="button-primary" type="button" onClick={() => onEdit(customer)}>Edit customer</button>}</div>
      </section>
    </div>
  );
}
