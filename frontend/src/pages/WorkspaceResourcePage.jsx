import { useEffect, useState } from 'react';
import { LoaderCircle } from 'lucide-react';
import { getWorkspaceResource } from '../services/workspaceService';
import { getErrorMessage } from '../services/publicService';

const pageInfo = {
  tours: { title: 'Tours', subtitle: 'Tours currently listed in the MountainMate catalogue.', columns: [
    { label: 'Tour', value: (item) => <><strong>{item.tourName || 'Untitled tour'}</strong><small>Tour ID #{item.tourId}</small></> },
    { label: 'Duration', value: (item) => item.duration ?? '—' },
    { label: 'Listed price', value: (item) => item.tourPrice === null ? 'Not listed' : Number(item.tourPrice).toLocaleString() },
    { label: 'Description', value: (item) => <span className="workspace-cell-description">{item.description || 'No description provided'}</span> },
  ] },
  destinations: { title: 'Destinations', subtitle: 'Places available across the destination catalogue.', columns: [
    { label: 'Destination', value: (item) => <><strong>{item.destName || 'Unnamed destination'}</strong><small>Destination ID #{item.destId}</small></> },
    { label: 'Region', value: (item) => item.region || '—' },
  ] },
  bookings: { title: 'Bookings', subtitle: 'Booking records with their associated tour.', columns: [
    { label: 'Reference', value: (item) => `#${item.bookingId}` },
    { label: 'Tour', value: (item) => item.tourName || '—' },
    { label: 'Booking date', value: (item) => formatDate(item.bookingDate) },
    { label: 'Persons', value: (item) => item.numPersons ?? '—' },
    { label: 'Status', value: (item) => <span className="workspace-status">{item.status || '—'}</span> },
  ] },
  customers: { title: 'Customers', subtitle: 'Customer records linked to MountainMate accounts.', columns: [
    { label: 'Customer', value: (item) => <><strong>{item.customerName || 'Name not provided'}</strong><small>Customer ID #{item.customerId}</small></> },
    { label: 'Email', value: (item) => item.email || '—' },
    { label: 'City', value: (item) => item.city || '—' },
  ] },
  reviews: { title: 'Reviews', subtitle: 'Customer feedback associated with listed tours.', columns: [
    { label: 'Tour', value: (item) => item.tourName || '—' },
    { label: 'Rating', value: (item) => item.reviewRating ?? '—' },
    { label: 'Review', value: (item) => <span className="workspace-cell-description">{item.comment || 'No written comment'}</span> },
    { label: 'Date', value: (item) => formatDate(item.reviewDate) },
  ] },
};

function formatDate(value) {
  if (!value) return '—';
  const date = new Date(`${value}T00:00:00`);
  return Number.isNaN(date.valueOf()) ? value : new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' }).format(date);
}

export default function WorkspaceResourcePage({ resource, role }) {
  const info = pageInfo[resource];
  const [result, setResult] = useState({ resource: null, items: [], error: null, loading: true });
  const [reload, setReload] = useState(0);

  useEffect(() => {
    let active = true;
    getWorkspaceResource(role, resource)
      .then((items) => { if (active) setResult({ resource, items, error: null, loading: false }); })
      .catch((error) => { if (active) setResult({ resource, items: [], error, loading: false }); });
    return () => { active = false; };
  }, [resource, role, reload]);

  const isCurrent = result.resource === resource;
  const loading = !isCurrent || result.loading;
  const error = isCurrent ? result.error : null;
  const items = isCurrent ? result.items : [];
  const retry = () => { setResult({ resource: null, items: [], error: null, loading: true }); setReload((value) => value + 1); };

  return (
    <div className="workspace-page workspace-list-page">
      <div className="workspace-page__eyebrow">{role === 'Admin' ? 'ADMINISTRATION' : 'STAFF WORKSPACE'} <span /> RECORDS</div>
      <header className="workspace-list-heading"><div><p className="section-kicker"><span /> {role === 'Admin' ? 'MOUNTAINMATE COLLECTION' : 'OPERATIONS'}</p><h1>{info.title}.</h1><p>{info.subtitle}</p></div><span className="workspace-list-count">{loading ? '…' : `${items.length} ${items.length === 1 ? 'record' : 'records'}`}</span></header>

      {loading ? (
        <div className="workspace-loading"><LoaderCircle size={19} /> Loading {info.title.toLowerCase()}…</div>
      ) : error ? (
        <div className="workspace-error" role="alert"><p>{getErrorMessage(error)}</p><button type="button" onClick={retry}>Try again</button></div>
      ) : items.length === 0 ? (
        <div className="workspace-empty workspace-empty--panel">No {info.title.toLowerCase()} are available.</div>
      ) : (
        <div className="workspace-panel workspace-table-panel">
          <div className="workspace-table-wrap"><table className="workspace-table"><thead><tr>{info.columns.map((column) => <th key={column.label}>{column.label}</th>)}</tr></thead><tbody>
            {items.map((item, index) => <tr key={item.tourId || item.destId || item.bookingId || item.customerId || item.reviewId || index}>{info.columns.map((column) => <td key={column.label}>{column.value(item)}</td>)}</tr>)}
          </tbody></table></div>
        </div>
      )}
    </div>
  );
}
