import { useState } from 'react';
import { LoaderCircle, X } from 'lucide-react';

export default function CustomerFormDialog({ customer, isSaving, error, onClose, onSubmit }) {
  const [values, setValues] = useState({
    customerName: customer.customerName || '',
    email: customer.email || '',
    customerPhone: customer.customerPhone || '',
    city: customer.city || ''
  });
  const [validationError, setValidationError] = useState('');

  function updateField(event) {
    const { name, value } = event.target;
    setValues((current) => ({ ...current, [name]: value }));
    setValidationError('');
  }

  function submit(event) {
    event.preventDefault();
    const payload = {
      customerName: values.customerName.trim(),
      email: values.email.trim(),
      customerPhone: values.customerPhone.trim(),
      city: values.city.trim()
    };
    if (!payload.customerName || payload.customerName.length > 50) return setValidationError('Name is required and must be at most 50 characters.');
    if (!payload.email || payload.email.length > 60 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(payload.email)) return setValidationError('Enter a valid email address of at most 60 characters.');
    if (payload.customerPhone.length > 20) return setValidationError('Phone must be at most 20 characters.');
    if (payload.city.length > 50) return setValidationError('City must be at most 50 characters.');
    setValidationError('');
    onSubmit(payload);
  }

  return (
    <div className="admin-tour-dialog-shade" onMouseDown={(event) => { if (event.target === event.currentTarget && !isSaving) onClose(); }}>
      <section className="admin-tour-dialog admin-customer-dialog" role="dialog" aria-modal="true" aria-labelledby="customer-form-title">
        <header className="admin-tour-dialog__header">
          <div><p className="section-kicker"><span /> CUSTOMER RECORD · #{customer.customerId}</p><h2 id="customer-form-title">Edit customer</h2></div>
          <button className="admin-tour-icon-button" type="button" aria-label="Close customer form" onClick={onClose} disabled={isSaving}><X size={19} /></button>
        </header>
        <form className="admin-tour-form" onSubmit={submit} noValidate>
          <div className="admin-tour-form__grid">
            <label className="admin-tour-field" htmlFor="customer-name"><span>Full name <b aria-hidden="true">*</b></span><input id="customer-name" name="customerName" autoFocus maxLength={50} required value={values.customerName} onChange={updateField} /></label>
            <label className="admin-tour-field" htmlFor="customer-email"><span>Email <b aria-hidden="true">*</b></span><input id="customer-email" name="email" type="email" autoComplete="email" maxLength={60} required value={values.email} onChange={updateField} /><small>For linked Customer accounts, this updates the account email too.</small></label>
            <label className="admin-tour-field" htmlFor="customer-phone"><span>Phone</span><input id="customer-phone" name="customerPhone" type="tel" autoComplete="tel" maxLength={20} value={values.customerPhone} onChange={updateField} /></label>
            <label className="admin-tour-field" htmlFor="customer-city"><span>City</span><input id="customer-city" name="city" autoComplete="address-level2" maxLength={50} value={values.city} onChange={updateField} /></label>
          </div>
          <p className="admin-tour-form-note">Customer ID, role, password, and account status are not editable here.</p>
          {(validationError || error) && <div className="form-alert" role="alert">{validationError || error}</div>}
          <div className="admin-tour-dialog__actions"><button className="admin-tour-cancel-button" type="button" onClick={onClose} disabled={isSaving}>Cancel</button><button className="button-primary" type="submit" disabled={isSaving}>{isSaving ? <><LoaderCircle size={15} className="button-spinner" /> Saving…</> : 'Save changes'}</button></div>
        </form>
      </section>
    </div>
  );
}
