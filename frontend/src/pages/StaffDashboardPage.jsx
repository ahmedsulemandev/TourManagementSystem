import { useEffect, useState } from 'react';
import { ArrowRight, CalendarDays, LoaderCircle, MessageSquareText, Mountain } from 'lucide-react';
import { Link } from 'react-router-dom';
import { getStaffDashboard } from '../services/workspaceService';
import { getErrorMessage } from '../services/publicService';

const formatDate = (value) => {
  if (!value) return '—';
  const date = new Date(`${value}T00:00:00`);
  return Number.isNaN(date.valueOf()) ? value : new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' }).format(date);
};

export default function StaffDashboardPage() {
  const [state, setState] = useState({ data: null, error: null, loading: true });
  const [reload, setReload] = useState(0);

  useEffect(() => {
    let active = true;
    getStaffDashboard()
      .then((data) => { if (active) setState({ data, error: null, loading: false }); })
      .catch((error) => { if (active) setState({ data: null, error, loading: false }); });
    return () => { active = false; };
  }, [reload]);

  const retry = () => { setState({ data: null, error: null, loading: true }); setReload((value) => value + 1); };

  return (
    <div className="workspace-page">
      <div className="workspace-page__eyebrow">STAFF WORKSPACE <span /> 01</div>
      <section className="workspace-welcome workspace-welcome--staff">
        <div><p className="section-kicker"><span /> MOUNTAINMATE OPERATIONS</p><h1>Welcome to <em>your workspace.</em></h1><p>A clear view of current tours, bookings and guest feedback.</p></div>
        <div className="workspace-welcome__date">STAFF<br /><strong>Workspace</strong></div>
      </section>
      {state.loading ? (
        <div className="workspace-loading"><LoaderCircle size={19} /> Loading workspace data…</div>
      ) : state.error ? (
        <div className="workspace-error" role="alert"><p>{getErrorMessage(state.error)}</p><button type="button" onClick={retry}>Try again</button></div>
      ) : (
        <>
          <section className="workspace-stat-grid workspace-stat-grid--staff" aria-label="Operational record counts">
            <Link className="workspace-stat-card" to="/staff/bookings"><span className="workspace-stat-card__icon"><CalendarDays size={17} /></span><span className="workspace-stat-card__label">Bookings</span><strong>{Number(state.data.counts.bookings).toLocaleString()}</strong></Link>
            <Link className="workspace-stat-card" to="/staff/bookings"><span className="workspace-stat-card__icon"><CalendarDays size={17} /></span><span className="workspace-stat-card__label">Pending bookings</span><strong>{Number(state.data.counts.pendingBookings).toLocaleString()}</strong></Link>
            <Link className="workspace-stat-card" to="/staff/reviews"><span className="workspace-stat-card__icon"><MessageSquareText size={17} /></span><span className="workspace-stat-card__label">Reviews</span><strong>{Number(state.data.counts.reviews).toLocaleString()}</strong></Link>
            <Link className="workspace-stat-card" to="/#tours"><span className="workspace-stat-card__icon"><Mountain size={17} /></span><span className="workspace-stat-card__label">Tours listed</span><strong>{Number(state.data.counts.tours).toLocaleString()}</strong></Link>
          </section>
          <section className="workspace-panel workspace-recent-panel workspace-staff-recent">
            <div className="workspace-panel__heading"><div><p className="section-kicker"><span /> THE LATEST</p><h2>Recent bookings</h2></div><Link to="/staff/bookings">All bookings <ArrowRight size={14} /></Link></div>
            {state.data.recentBookings.length === 0 ? <div className="workspace-empty">No bookings have been recorded yet.</div> : (
              <div className="workspace-table-wrap"><table className="workspace-table"><thead><tr><th>Reference</th><th>Tour</th><th>Date</th><th>People</th><th>Status</th></tr></thead><tbody>
                {state.data.recentBookings.map((booking) => <tr key={booking.bookingId}><td>#{booking.bookingId}</td><td>{booking.tourName}</td><td>{formatDate(booking.bookingDate)}</td><td>{booking.numPersons ?? '—'}</td><td><span className="workspace-status">{booking.status || '—'}</span></td></tr>)}
              </tbody></table></div>
            )}
          </section>
        </>
      )}
    </div>
  );
}
