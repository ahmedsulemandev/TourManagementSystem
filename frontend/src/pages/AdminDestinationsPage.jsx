import { useEffect, useState } from 'react';
import { ImageOff, LoaderCircle, MapPin, Pencil, Plus, RotateCcw, Search, Trash2 } from 'lucide-react';
import DestinationDeleteDialog from '../components/DestinationDeleteDialog';
import DestinationFormDialog from '../components/DestinationFormDialog';
import { destinationImages } from '../data/destinationImages';
import { getErrorMessage } from '../services/publicService';
import { createAdminDestination, deleteAdminDestination, getAdminDestinations, updateAdminDestination } from '../services/adminDestinationService';

export default function AdminDestinationsPage() {
  const [search, setSearch] = useState('');
  const [appliedSearch, setAppliedSearch] = useState('');
  const [reload, setReload] = useState(0);
  const [destinations, setDestinations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [listError, setListError] = useState('');
  const [operationError, setOperationError] = useState('');
  const [message, setMessage] = useState('');
  const [editingDestination, setEditingDestination] = useState(null);
  const [deletingDestination, setDeletingDestination] = useState(null);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    let active = true;
    getAdminDestinations(appliedSearch)
      .then((items) => { if (active) { setDestinations(items); setListError(''); } })
      .catch((error) => { if (active) setListError(getErrorMessage(error)); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [appliedSearch, reload]);

  function refresh() {
    setLoading(true);
    setReload((value) => value + 1);
  }

  function applySearch(event) {
    event.preventDefault();
    setLoading(true);
    setListError('');
    setAppliedSearch(search.trim());
  }

  async function saveDestination(payload) {
    setSaving(true);
    setOperationError('');
    try {
      if (editingDestination) {
        await updateAdminDestination(editingDestination.destId, payload);
        setMessage(`${editingDestination.destName} was updated.`);
      } else {
        const created = await createAdminDestination(payload);
        setMessage(`${created.destName} was created.`);
      }
      setEditingDestination(null);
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
      await deleteAdminDestination(deletingDestination.destId);
      setMessage(`${deletingDestination.destName} was deleted.`);
      setDeletingDestination(null);
      refresh();
    } catch (error) {
      setOperationError(getErrorMessage(error));
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="workspace-page admin-destinations-page">
      <div className="workspace-page__eyebrow">ADMINISTRATION <span /> DESTINATION CATALOGUE</div>
      <header className="admin-tours-heading">
        <div><p className="section-kicker"><span /> MOUNTAINMATE COLLECTION</p><h1>Destinations.</h1><p>Keep the places and regions in your tour catalogue up to date.</p></div>
        <button className="button-primary admin-tours-add-button" type="button" onClick={() => { setOperationError(''); setMessage(''); setEditingDestination(false); }}><Plus size={16} /> Add destination</button>
      </header>

      {message && <div className="admin-tours-success" role="status">{message}<button type="button" aria-label="Dismiss message" onClick={() => setMessage('')}>×</button></div>}
      {operationError && editingDestination === null && deletingDestination === null && <div className="form-alert admin-tours-alert" role="alert">{operationError}</div>}

      <section className="admin-tours-filter-panel" aria-label="Search destinations">
        <form className="admin-destinations-search-form" onSubmit={applySearch}>
          <label className="admin-tour-search" htmlFor="admin-destination-search"><Search size={16} /><input id="admin-destination-search" type="search" maxLength={60} value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search destination or region" /></label>
          <button className="admin-tour-filter-button" type="submit">Search</button>
          <button className="admin-tour-clear-button" type="button" onClick={() => { setSearch(''); setAppliedSearch(''); setLoading(true); setListError(''); }}>Clear</button>
        </form>
      </section>

      <section className="admin-tours-list" aria-labelledby="admin-destinations-list-title">
        <div className="admin-tours-list-heading"><div><h2 id="admin-destinations-list-title">Destination records</h2><p>{loading ? 'Loading records…' : `${destinations.length} ${destinations.length === 1 ? 'destination' : 'destinations'}`}</p></div><button className="admin-tour-refresh-button" type="button" onClick={refresh} disabled={loading} aria-label="Refresh destination data"><RotateCcw size={15} /> Refresh</button></div>
        {loading ? (
          <div className="workspace-loading"><LoaderCircle size={19} /> Loading destinations…</div>
        ) : listError ? (
          <div className="workspace-error" role="alert"><p>{listError}</p><button type="button" onClick={refresh}>Try again</button></div>
        ) : destinations.length === 0 ? (
          <div className="workspace-empty workspace-empty--panel">No destinations match this search.</div>
        ) : (
          <div className="admin-destination-grid">
            {destinations.map((destination) => {
              const image = destinationImages[destination.destId];
              return (
                <article className="admin-destination-card" key={destination.destId}>
                  <div className="admin-destination-card__image">
                    {image ? <img src={image} alt={`${destination.destName} landscape`} loading="lazy" /> : <span><ImageOff size={22} /> No image assigned</span>}
                    <span className="admin-destination-card__id">ID #{destination.destId}</span>
                  </div>
                  <div className="admin-destination-card__body">
                    <p className="admin-destination-card__region"><MapPin size={13} /> {destination.region || 'Region not listed'}</p>
                    <h3>{destination.destName || 'Unnamed destination'}</h3>
                    <div className="admin-destination-card__footer"><span>{destination.tourCount} linked {destination.tourCount === 1 ? 'tour' : 'tours'}</span><div className="admin-tours-row-actions"><button type="button" onClick={() => { setOperationError(''); setMessage(''); setEditingDestination(destination); }} aria-label={`Edit ${destination.destName}`}><Pencil size={15} /></button><button type="button" onClick={() => { setOperationError(''); setDeletingDestination(destination); }} aria-label={`Delete ${destination.destName}`}><Trash2 size={15} /></button></div></div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {editingDestination !== null && <DestinationFormDialog key={editingDestination === false ? 'new-destination' : editingDestination.destId} destination={editingDestination || null} isSaving={saving} error={operationError} onClose={() => { if (!saving) { setEditingDestination(null); setOperationError(''); } }} onSubmit={saveDestination} />}
      {deletingDestination && <DestinationDeleteDialog destination={deletingDestination} isDeleting={deleting} error={operationError} onCancel={() => { if (!deleting) { setDeletingDestination(null); setOperationError(''); } }} onConfirm={confirmDelete} />}
    </div>
  );
}
