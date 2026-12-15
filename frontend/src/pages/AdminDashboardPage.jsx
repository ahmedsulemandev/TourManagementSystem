import { useEffect, useState } from 'react';
import { ArrowRight, ArrowUpRight, CalendarDays, LoaderCircle, Map, Mountain, Star, Users } from 'lucide-react';
import { Link } from 'react-router-dom';
import { getAdminDashboard } from '../services/workspaceService';
import { getErrorMessage } from '../services/publicService';

const summaryCards = [
  { key: 'tours', label: 'Tours listed', icon: Mountain, to: '/admin/tours' },
  { key: 'destinations', label: 'Destinations', icon: Map, to: '/admin/destinations' },
  { key: 'bookings', label: 'Bookings', icon: CalendarDays, to: '/admin/bookings' },
  { key: 'customers', label: 'Customers', icon: Users, to: '/admin/customers' },
  { key: 'reviews', label: 'Reviews', icon: Star, to: '/admin/reviews' },
];

const quickLinks = [
  { label: 'Manage tours', detail: 'Review the tour catalogue', to: '/admin/tours', icon: Mountain },
  { label: 'Browse destinations', detail: 'Explore listed destinations', to: '/admin/destinations', icon: Map },
  { label: 'View bookings', detail: 'Check recent tour requests', to: '/admin/bookings', icon: CalendarDays },
  { label: 'Customer directory', detail: 'View customer records', to: '/admin/customers', icon: Users },
  { label: 'Read reviews', detail: 'See feedback on tours', to: '/admin/reviews', icon: Star },
];

const formatDate = (value) => {
  if (!value) return '—';
  const date = new Date(`${value}T00:00:00`);
  return Number.isNaN(date.valueOf()) ? value : new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' }).format(date);
};

export default function AdminDashboardPage() {
  const [state, setState] = useState({ data: null, error: null, loading: true });
  const [reload, setReload] = useState(0);

  useEffect(() => {
    let active = true;
    getAdminDashboard()
      .then((data) => { if (active) setState({ data, error: null, loading: false }); })
      .catch((error) => { if (active) setState({ data: null, error, loading: false }); });
    return () => { active = false; };
  }, [reload]);

  const retry = () => { setState({ data: null, error: null, loading: true }); setReload((value) => value + 1); };

  return (
    <div className="workspace-page">
      <div className="workspace-page__eyebrow">OVERVIEW <span /> 01</div>
      <section className="workspace-welcome">
        <div><p className="section-kicker"><span /> YOUR MOUNTAINMATE</p><h1>Good day. <em>Here’s the view.</em></h1><p>Keep the journeys, places and people of MountainMate in perspective.</p></div>
        <div className="workspace-welcome__date">ADMINISTRATOR<br /><strong>Workspace</strong></div>
      </section>

      {state.loading ? (
        <div className="workspace-loading"><LoaderCircle size={19} /> Loading live dashboard data…</div>
      ) : state.error ? (
        <div className="workspace-error" role="alert"><p>{getErrorMessage(state.error)}</p><button type="button" onClick={retry}>Try again</button></div>
      ) : (
        <>
          <section className="workspace-stat-grid" aria-label="Database record counts">
            {summaryCards.map(({ key, label, icon: Icon, to }) => (
              <Link className="workspace-stat-card" to={to} key={key}>
                <span className="workspace-stat-card__icon"><Icon size={17} /></span>
                <span className="workspace-stat-card__label">{label}</span>
                <strong>{Number(state.data.counts[key] || 0).toLocaleString()}</strong>
                <ArrowUpRight className="workspace-stat-card__arrow" size={15} />
              </Link>
            ))}
          </section>

          <div className="workspace-dashboard-grid">
            <section className="workspace-panel workspace-recent-panel">
              <div className="workspace-panel__heading"><div><p className="section-kicker"><span /> THE LATEST</p><h2>Recent bookings</h2></div><Link to="/admin/bookings">All bookings <ArrowRight size={14} /></Link></div>
              {state.data.recentBookings.length === 0 ? <div className="workspace-empty">No bookings have been recorded yet.</div> : (
                <div className="workspace-table-wrap"><table className="workspace-table"><thead><tr><th>Reference</th><th>Tour</th><th>Date</th><th>People</th><th>Status</th></tr></thead><tbody>
                  {state.data.recentBookings.map((booking) => <tr key={booking.bookingId}><td>#{booking.bookingId}</td><td>{booking.tourName}</td><td>{formatDate(booking.bookingDate)}</td><td>{booking.numPersons ?? '—'}</td><td><span className="workspace-status">{booking.status || '—'}</span></td></tr>)}
                </tbody></table></div>
              )}
            </section>
            <aside className="workspace-panel workspace-quick-panel">
              <p className="section-kicker"><span /> QUICK ACCESS</p><h2>Go to a collection.</h2>
              <div className="workspace-quick-links">{quickLinks.map(({ label, detail, to, icon: Icon }) => <Link to={to} key={to}><Icon size={17} /><span><strong>{label}</strong><small>{detail}</small></span><ArrowUpRight size={14} /></Link>)}</div>
            </aside>
          </div>
        </>
      )}
    </div>
  );
}
