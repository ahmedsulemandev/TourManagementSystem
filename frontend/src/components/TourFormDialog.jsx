import { useEffect, useState } from 'react';
import { LoaderCircle, Plus, X } from 'lucide-react';

const initialValues = (tour) => ({
  tourName: tour?.tourName || '',
  duration: tour?.duration ?? '',
  tourPrice: tour?.tourPrice ?? '',
  description: tour?.description || '',
  guideId: tour?.guideId ?? '',
  hotelId: tour?.hotelId ?? '',
  vehicleId: tour?.vehicleId ?? '',
  discountId: tour?.discountId ?? '',
});

export default function TourFormDialog({ tour, lookups, isSaving, error, onClose, onSubmit }) {
  const [values, setValues] = useState(() => initialValues(tour));
  const [destinations, setDestinations] = useState(() => (tour?.destinations || [])
    .map(({ destId, destName, visitOrder }) => ({ destId, destName, visitOrder: String(visitOrder ?? '') }))
    .sort((left, right) => Number(left.visitOrder) - Number(right.visitOrder)));
  const [newDestinationId, setNewDestinationId] = useState('');
  const [formError, setFormError] = useState('');

  useEffect(() => {
    const handleKey = (event) => { if (event.key === 'Escape' && !isSaving) onClose(); };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isSaving, onClose]);

  function updateField(event) {
    const { name, value } = event.target;
    setValues((current) => ({ ...current, [name]: value }));
    setFormError('');
  }

  function addDestination() {
    if (!newDestinationId) return;
    const destination = lookups.destinations.find((item) => String(item.destId) === newDestinationId);
    if (!destination || destinations.some((item) => item.destId === destination.destId)) return;
    setDestinations((current) => [...current, {
      destId: destination.destId,
      destName: destination.destName,
      visitOrder: String(current.length + 1)
    }]);
    setNewDestinationId('');
    setFormError('');
  }

  function removeDestination(destinationId) {
    setDestinations((current) => current
      .filter((item) => item.destId !== destinationId)
      .map((item, index) => ({ ...item, visitOrder: String(index + 1) })));
  }

  function handleSubmit(event) {
    event.preventDefault();
    const name = values.tourName.trim();
    if (!name || [...name].length > 60) return setFormError('Enter a tour name of at most 60 characters.');
    if (values.duration !== '' && (!Number.isInteger(Number(values.duration)) || Number(values.duration) < 0)) {
      return setFormError('Duration must be a non-negative whole number.');
    }
    if (values.tourPrice !== '' && (!/^\d+(?:\.\d{1,2})?$/.test(values.tourPrice) || Number(values.tourPrice) > 99999999.99)) {
      return setFormError('Enter a listed price with up to two decimal places.');
    }
    const normalizedDestinations = destinations.map((destination) => ({
      destId: Number(destination.destId),
      visitOrder: Number(destination.visitOrder)
    }));
    const orders = normalizedDestinations.map(({ visitOrder }) => visitOrder);
    if (normalizedDestinations.some(({ visitOrder }) => !Number.isInteger(visitOrder) || visitOrder < 1 || visitOrder > normalizedDestinations.length) ||
        new Set(orders).size !== orders.length) {
      return setFormError('Visit order must use each number once, from 1 through the number of selected destinations.');
    }
    if (new TextEncoder().encode(values.description).length > 65535) return setFormError('Description is too long for the database field.');

    onSubmit({
      tourName: name,
      duration: values.duration === '' ? null : Number(values.duration),
      tourPrice: values.tourPrice === '' ? null : Number(values.tourPrice),
      description: values.description.trim() || null,
      guideId: values.guideId === '' ? null : Number(values.guideId),
      hotelId: values.hotelId === '' ? null : Number(values.hotelId),
      vehicleId: values.vehicleId === '' ? null : Number(values.vehicleId),
      discountId: values.discountId === '' ? null : Number(values.discountId),
      destinations: normalizedDestinations
    });
  }

  const availableDestinations = lookups.destinations.filter((item) => !destinations.some((selected) => selected.destId === item.destId));

  return (
    <div className="admin-tour-dialog-shade" onMouseDown={(event) => { if (event.target === event.currentTarget && !isSaving) onClose(); }}>
      <section className="admin-tour-dialog" role="dialog" aria-modal="true" aria-labelledby="tour-form-title">
        <header className="admin-tour-dialog__header">
          <div><p className="section-kicker"><span /> TOUR CATALOGUE</p><h2 id="tour-form-title">{tour ? 'Edit tour' : 'Create a tour'}</h2></div>
          <button className="admin-tour-icon-button" type="button" aria-label="Close tour form" onClick={onClose} disabled={isSaving}><X size={19} /></button>
        </header>
        <form className="admin-tour-form" onSubmit={handleSubmit} noValidate>
          <div className="admin-tour-form__grid">
            <label className="admin-tour-field admin-tour-field--wide"><span>Tour name <b>*</b></span><input name="tourName" value={values.tourName} onChange={updateField} maxLength={60} autoFocus required /></label>
            <label className="admin-tour-field"><span>Duration <small>Optional</small></span><input name="duration" type="number" min="0" step="1" value={values.duration} onChange={updateField} /></label>
            <label className="admin-tour-field"><span>Listed price <small>Optional</small></span><input name="tourPrice" type="number" min="0" max="99999999.99" step="0.01" value={values.tourPrice} onChange={updateField} /></label>
            <label className="admin-tour-field admin-tour-field--wide"><span>Description <small>Optional</small></span><textarea name="description" value={values.description} onChange={updateField} rows="4" /></label>
            <label className="admin-tour-field"><span>Guide <small>Optional</small></span><select name="guideId" value={values.guideId} onChange={updateField}><option value="">No guide selected</option>{lookups.guides.map((item) => <option key={item.guideId} value={item.guideId}>{item.guideName || `Guide #${item.guideId}`} · #{item.guideId}</option>)}</select></label>
            <label className="admin-tour-field"><span>Hotel <small>Optional</small></span><select name="hotelId" value={values.hotelId} onChange={updateField}><option value="">No hotel selected</option>{lookups.hotels.map((item) => <option key={item.hotelId} value={item.hotelId}>{item.hotelName || `Hotel #${item.hotelId}`} · #{item.hotelId}</option>)}</select></label>
            <label className="admin-tour-field"><span>Vehicle <small>Optional</small></span><select name="vehicleId" value={values.vehicleId} onChange={updateField}><option value="">No vehicle selected</option>{lookups.vehicles.map((item) => <option key={item.vehicleId} value={item.vehicleId}>{item.vehicleType || `Vehicle #${item.vehicleId}`} · #{item.vehicleId}</option>)}</select></label>
            <label className="admin-tour-field"><span>Discount <small>Optional</small></span><select name="discountId" value={values.discountId} onChange={updateField}><option value="">No discount selected</option>{lookups.discounts.map((item) => <option key={item.discountId} value={item.discountId}>{item.discountTitle || `Discount #${item.discountId}`} · #{item.discountId}</option>)}</select></label>
          </div>

          <fieldset className="admin-tour-destination-fieldset">
            <legend>Destinations and visit order</legend>
            <div className="admin-tour-add-destination">
              <label className="admin-tour-field" htmlFor="tour-add-destination"><span>Add a destination</span><select id="tour-add-destination" value={newDestinationId} onChange={(event) => setNewDestinationId(event.target.value)}><option value="">Choose a destination</option>{availableDestinations.map((item) => <option key={item.destId} value={item.destId}>{item.destName || `Destination #${item.destId}`} · #{item.destId}</option>)}</select></label>
              <button className="admin-tour-secondary-button" type="button" onClick={addDestination} disabled={!newDestinationId}><Plus size={15} /> Add</button>
            </div>
            {destinations.length === 0 ? <p className="admin-tour-no-destinations">No destinations selected.</p> : (
              <ol className="admin-tour-destination-list">
                {destinations.map((destination) => (
                  <li key={destination.destId}>
                    <span className="admin-tour-destination-name">{destination.destName || `Destination #${destination.destId}`}</span>
                    <label><span>Visit order</span><input type="number" min="1" max={destinations.length} value={destination.visitOrder} onChange={(event) => { const { value } = event.target; setDestinations((current) => current.map((item) => item.destId === destination.destId ? { ...item, visitOrder: value } : item)); setFormError(''); }} /></label>
                    <button className="admin-tour-remove-destination" type="button" aria-label={`Remove ${destination.destName} from tour`} onClick={() => removeDestination(destination.destId)}><X size={15} /></button>
                  </li>
                ))}
              </ol>
            )}
          </fieldset>

          <p className="admin-tour-form-note">Duration and listed price are stored as provided; the form does not assign units or currency.</p>
          {(formError || error) && <div className="form-alert" role="alert">{formError || error}</div>}
          <footer className="admin-tour-dialog__actions"><button className="admin-tour-cancel-button" type="button" onClick={onClose} disabled={isSaving}>Cancel</button><button className="button-primary" type="submit" disabled={isSaving}>{isSaving ? <><LoaderCircle size={16} className="button-spinner" /> Saving…</> : tour ? 'Save changes' : 'Create tour'}</button></footer>
        </form>
      </section>
    </div>
  );
}
