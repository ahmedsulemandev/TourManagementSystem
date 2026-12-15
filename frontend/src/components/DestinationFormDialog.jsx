import { useState } from 'react';
import { LoaderCircle, X } from 'lucide-react';

export default function DestinationFormDialog({ destination, isSaving, error, onClose, onSubmit }) {
  const [destName, setDestName] = useState(destination?.destName || '');
  const [region, setRegion] = useState(destination?.region || '');
  const [validationError, setValidationError] = useState('');
  const isEditing = Boolean(destination);

  function submit(event) {
    event.preventDefault();
    const name = destName.trim();
    const regionName = region.trim();
    if (!name) return setValidationError('Enter a destination name.');
    if ([...name].length > 60) return setValidationError('Destination name must be at most 60 characters.');
    if (!regionName) return setValidationError('Enter a region.');
    if ([...regionName].length > 50) return setValidationError('Region must be at most 50 characters.');
    setValidationError('');
    onSubmit({ destName: name, region: regionName });
  }

  return (
    <div className="admin-tour-dialog-shade" onMouseDown={(event) => { if (event.target === event.currentTarget && !isSaving) onClose(); }}>
      <section className="admin-tour-dialog admin-destination-dialog" role="dialog" aria-modal="true" aria-labelledby="destination-form-title">
        <header className="admin-tour-dialog__header">
          <div><p className="section-kicker"><span /> DESTINATION RECORD</p><h2 id="destination-form-title">{isEditing ? 'Edit destination' : 'Add destination'}</h2></div>
          <button className="admin-tour-icon-button" type="button" aria-label="Close destination form" onClick={onClose} disabled={isSaving}><X size={19} /></button>
        </header>
        <form className="admin-tour-form" onSubmit={submit} noValidate>
          <div className="admin-tour-form__grid">
            <label className="admin-tour-field" htmlFor="destination-name"><span>Destination name <b aria-hidden="true">*</b></span><input id="destination-name" autoFocus maxLength={60} required value={destName} onChange={(event) => { setDestName(event.target.value); setValidationError(''); }} aria-invalid={Boolean(validationError)} /></label>
            <label className="admin-tour-field" htmlFor="destination-region"><span>Region <b aria-hidden="true">*</b></span><input id="destination-region" maxLength={50} required value={region} onChange={(event) => { setRegion(event.target.value); setValidationError(''); }} aria-invalid={Boolean(validationError)} /></label>
          </div>
          <p className="admin-tour-form-note">Limits follow the existing database fields: name up to 60 characters and region up to 50.</p>
          {(validationError || error) && <div className="form-alert" role="alert">{validationError || error}</div>}
          <div className="admin-tour-dialog__actions"><button className="admin-tour-cancel-button" type="button" onClick={onClose} disabled={isSaving}>Cancel</button><button className="button-primary" type="submit" disabled={isSaving}>{isSaving ? <><LoaderCircle size={15} className="button-spinner" /> Saving…</> : isEditing ? 'Save changes' : 'Create destination'}</button></div>
        </form>
      </section>
    </div>
  );
}
