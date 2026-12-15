import { useEffect, useState } from 'react';
import { ArrowRight, LoaderCircle, Pencil, Plus, RotateCcw, Search, Trash2 } from 'lucide-react';
import TourDeleteDialog from '../components/TourDeleteDialog';
import TourFormDialog from '../components/TourFormDialog';
import { getErrorMessage } from '../services/publicService';
import { createAdminTour, deleteAdminTour, getAdminTours, getTourLookups, updateAdminTour } from '../services/adminTourService';

const emptyFilters = { search: '', destinationId: '', minPrice: '', maxPrice: '', duration: '' };
const formatPrice = (value) => value === null || value === undefined ? 'Not listed' : Number(value).toLocaleString('en-US', { maximumFractionDigits: 2 });

export default function AdminToursPage() {
  const [filters, setFilters] = useState(emptyFilters);
  const [appliedFilters, setAppliedFilters] = useState({});
  const [reload, setReload] = useState(0);
  const [tours, setTours] = useState([]);
  const [lookups, setLookups] = useState(null);
  const [loading, setLoading] = useState(true);
  const [lookupLoading, setLookupLoading] = useState(true);
  const [listError, setListError] = useState('');
  const [lookupError, setLookupError] = useState('');
  const [operationError, setOperationError] = useState('');
  const [message, setMessage] = useState('');
  const [editingTour, setEditingTour] = useState(null);
  const [deletingTour, setDeletingTour] = useState(null);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    let active = true;
    getAdminTours(appliedFilters)
      .then((result) => { if (active) { setTours(result); setListError(''); } })
      .catch((error) => { if (active) setListError(getErrorMessage(error)); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [appliedFilters, reload]);

  useEffect(() => {
    let active = true;
    getTourLookups()
      .then((result) => { if (active) { setLookups(result); setLookupError(''); } })
      .catch((error) => { if (active) setLookupError(getErrorMessage(error)); })
      .finally(() => { if (active) setLookupLoading(false); });
    return () => { active = false; };
  }, [reload]);

  function applyFilters(event) {
    event.preventDefault();
    setLoading(true);
    setListError('');
    setAppliedFilters({ ...filters });
  }

  function clearFilters() {
    setFilters({ ...emptyFilters });
    setAppliedFilters({});
    setLoading(true);
    setListError('');
  }

  function refresh() {
    setLoading(true);
    setLookupLoading(true);
    setReload((value) => value + 1);
  }

  function openCreate() {
    setOperationError('');
    setMessage('');
    setEditingTour(false);
  }

  async function saveTour(payload) {
    setSaving(true);
    setOperationError('');
    try {
      if (editingTour) {
        await updateAdminTour(editingTour.tourId, payload);
        setMessage(`${editingTour.tourName} was updated.`);
      } else {
        const created = await createAdminTour(payload);
        setMessage(`${created.tourName} was created.`);
      }
      setEditingTour(null);
      refresh();
    } catch (error) {
      setOperationError(getErrorMessage(error));
    } finally {
      setSaving(false);
    }
  }

  async function confirmDelete() {
    setDeleting(true);
    setOperationError('');
    try {
      await deleteAdminTour(deletingTour.tourId);
      setMessage(`${deletingTour.tourName} was deleted.`);
      setDeletingTour(null);
      refresh();
    } catch (error) {
      setOperationError(getErrorMessage(error));
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="workspace-page admin-tours-page">
      <div className="workspace-page__eyebrow">ADMINISTRATION <span /> TOUR CATALOGUE</div>
      <header className="admin-tours-heading">
        <div><p className="section-kicker"><span /> MOUNTAINMATE COLLECTION</p><h1>Tours.</h1><p>Manage the journeys and their destination order.</p></div>
        <button className="button-primary admin-tours-add-button" type="button" onClick={openCreate} disabled={!lookups || lookupLoading}><Plus size={16} /> Add tour</button>
      </header>

      {message && <div className="admin-tours-success" role="status">{message}<button type="button" aria-label="Dismiss message" onClick={() => setMessage('')}>×</button></div>}
      {operationError && editingTour === null && deletingTour === null && <div className="form-alert admin-tours-alert" role="alert">{operationError}</div>}

      <section className="admin-tours-filter-panel" aria-label="Search and filter tours">
        <form className="admin-tours-filters" onSubmit={applyFilters}>
          <label className="admin-tour-search" htmlFor="admin-tour-search"><Search size={16} /><input id="admin-tour-search" type="search" value={filters.search} onChange={(event) => setFilters((current) => ({ ...current, search: event.target.value }))} placeholder="Search tour names" /></label>
          <label><span>Destination</span><select value={filters.destinationId} onChange={(event) => setFilters((current) => ({ ...current, destinationId: event.target.value }))}><option value="">All destinations</option>{(lookups?.destinations || []).map((destination) => <option key={destination.destId} value={destination.destId}>{destination.destName}</option>)}</select></label>
          <label><span>Minimum listed price</span><input type="number" min="0" step="0.01" value={filters.minPrice} onChange={(event) => setFilters((current) => ({ ...current, minPrice: event.target.value }))} placeholder="Any" /></label>
          <label><span>Maximum listed price</span><input type="number" min="0" step="0.01" value={filters.maxPrice} onChange={(event) => setFilters((current) => ({ ...current, maxPrice: event.target.value }))} placeholder="Any" /></label>
          <label><span>Duration value</span><input type="number" min="0" step="1" value={filters.duration} onChange={(event) => setFilters((current) => ({ ...current, duration: event.target.value }))} placeholder="Any" /></label>
          <button className="admin-tour-filter-button" type="submit"><span>Apply filters</span><ArrowRight size={15} /></button>
          <button className="admin-tour-clear-button" type="button" onClick={clearFilters}><RotateCcw size={14} /> Clear</button>
        </form>
        {lookupError && <div className="workspace-error admin-tours-lookup-error" role="alert"><p>{lookupError}</p><button type="button" onClick={refresh}>Retry lookups</button></div>}
        {lookupLoading && <p className="admin-tours-lookup-loading"><LoaderCircle size={14} /> Loading relationship choices…</p>}
      </section>

      <section className="admin-tours-list" aria-labelledby="admin-tours-list-title">
        <div className="admin-tours-list-heading"><div><h2 id="admin-tours-list-title">Tour records</h2><p>{loading ? 'Loading records…' : `${tours.length} ${tours.length === 1 ? 'tour' : 'tours'}`}</p></div><button className="admin-tour-refresh-button" type="button" onClick={refresh} disabled={loading} aria-label="Refresh tour data"><RotateCcw size={15} /> Refresh</button></div>
        {loading ? (
          <div className="workspace-loading"><LoaderCircle size={19} /> Loading tours…</div>
        ) : listError ? (
          <div className="workspace-error" role="alert"><p>{listError}</p><button type="button" onClick={refresh}>Try again</button></div>
        ) : tours.length === 0 ? (
          <div className="workspace-empty workspace-empty--panel">No tours match these filters.</div>
        ) : (
          <div className="workspace-panel workspace-table-panel admin-tours-table-panel">
            <div className="workspace-table-wrap"><table className="workspace-table admin-tours-table"><thead><tr><th>Tour</th><th>Duration value</th><th>Listed price</th><th>Destinations in visit order</th><th>Guide</th><th>Hotel</th><th>Vehicle</th><th>Discount</th><th>Actions</th></tr></thead><tbody>
              {tours.map((tour) => (
                <tr key={tour.tourId}>
                  <td><strong>{tour.tourName}</strong><small>Tour ID #{tour.tourId}</small></td>
                  <td>{tour.duration ?? '—'}</td>
                  <td>{formatPrice(tour.tourPrice)}</td>
                  <td>{tour.destinations.length ? <ol className="admin-tours-destination-display">{tour.destinations.map((item) => <li key={item.destId}><span>{item.visitOrder}.</span> {item.destName || `Destination #${item.destId}`}</li>)}</ol> : <span className="admin-tours-muted">None selected</span>}</td>
                  <td>{tour.guideName || (tour.guideId ? `Guide #${tour.guideId}` : '—')}</td>
                  <td>{tour.hotelName || (tour.hotelId ? `Hotel #${tour.hotelId}` : '—')}</td>
                  <td>{tour.vehicleType || (tour.vehicleId ? `Vehicle #${tour.vehicleId}` : '—')}</td>
                  <td>{tour.discountTitle || (tour.discountId ? `Discount #${tour.discountId}` : '—')}</td>
                  <td><div className="admin-tours-row-actions"><button type="button" onClick={() => { setOperationError(''); setMessage(''); setEditingTour(tour); }} aria-label={`Edit ${tour.tourName}`} disabled={!lookups}><Pencil size={15} /></button><button type="button" onClick={() => { setOperationError(''); setDeletingTour(tour); }} aria-label={`Delete ${tour.tourName}`}><Trash2 size={15} /></button></div></td>
                </tr>
              ))}
            </tbody></table></div>
          </div>
        )}
      </section>

      {editingTour !== null && lookups && <TourFormDialog key={editingTour === false ? 'new-tour' : editingTour.tourId} tour={editingTour || null} lookups={lookups} isSaving={saving} error={operationError} onClose={() => { if (!saving) { setEditingTour(null); setOperationError(''); } }} onSubmit={saveTour} />}
      {deletingTour && <TourDeleteDialog tour={deletingTour} isDeleting={deleting} error={operationError} onCancel={() => { if (!deleting) { setDeletingTour(null); setOperationError(''); } }} onConfirm={confirmDelete} />}
    </div>
  );
}
