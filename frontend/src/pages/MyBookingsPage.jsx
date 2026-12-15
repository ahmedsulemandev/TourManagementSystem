import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CalendarDays, LoaderCircle, Users } from 'lucide-react';
import PublicHeader from '../components/PublicHeader';
import { getErrorMessage } from '../services/publicService';
import { getMyBookingSummary, getMyBookings } from '../services/bookingService';

const formatPrice = (value) => value === null || value === undefined
  ? 'Unavailable'
  : Number(value).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const formatBookingDate = (value) => {
  if (!value) return 'Date unavailable';
  const parsed = new Date(`${value}T00:00:00`);
  return Number.isNaN(parsed.valueOf()) ? value : new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' }).format(parsed);
};

export default function MyBookingsPage() {
  const [result, setResult] = useState({ bookings: [], error: null, loading: true });
  const [summaryResult, setSummaryResult] = useState({ summaries: [], error: null, loading: true });
  const [retryCount, setRetryCount] = useState(0);
  const [summaryRetryCount, setSummaryRetryCount] = useState(0);
  const requestRef = useRef(null);
  const summaryRequestRef = useRef(null);

  const loadBookings = useCallback(() => {
    if (requestRef.current) return requestRef.current;
    setResult((current) => ({ ...current, loading: true, error: null }));
    requestRef.current = getMyBookings()
      .then((bookings) => setResult({ bookings, error: null, loading: false }))
      .catch((error) => setResult((current) => ({ ...current, error, loading: false })))
      .finally(() => { requestRef.current = null; });
    return requestRef.current;
  }, []);

  const loadSummary = useCallback(() => {
    if (summaryRequestRef.current) return summaryRequestRef.current;
    setSummaryResult((current) => ({ ...current, loading: true, error: null }));
    summaryRequestRef.current = getMyBookingSummary()
      .then((summaries) => setSummaryResult({ summaries, error: null, loading: false }))
      .catch((error) => setSummaryResult((current) => ({ ...current, error, loading: false })))
      .finally(() => { summaryRequestRef.current = null; });
    return summaryRequestRef.current;
  }, []);

  useEffect(() => {
    loadBookings();
  }, [loadBookings, retryCount]);

  useEffect(() => {
    loadSummary();
  }, [loadSummary, summaryRetryCount]);

  return (
    <main className="my-bookings-page">
      <PublicHeader />
      <div className="my-bookings-wrap">
        <header className="my-bookings-heading">
          <p className="section-kicker"><span /> YOUR MOUNTAINMATE ACCOUNT</p>
          <h1>My bookings.</h1>
          <p>Tour requests associated with your account.</p>
        </header>
        {result.loading ? (
          <div className="my-bookings-state" aria-live="polite"><LoaderCircle size={20} /> Loading your bookings…</div>
        ) : result.error ? (
          <div className="section-message" role="alert"><p>{getErrorMessage(result.error)}</p><button type="button" onClick={() => setRetryCount((count) => count + 1)}>Try again</button></div>
        ) : result.bookings.length === 0 ? (
          <section className="my-bookings-empty">
            <p className="section-kicker"><span /> NO BOOKINGS YET</p>
            <h2>Your next story starts somewhere.</h2>
            <p>When you submit a tour booking request, it will appear here.</p>
            <Link className="tour-book-button" to="/#tours">Explore tours <ArrowRight size={16} /></Link>
          </section>
        ) : (
          <>
            <section className="my-booking-summary" aria-labelledby="my-booking-summary-title">
              <header className="my-booking-summary__heading">
                <div><p className="section-kicker"><span /> GROUPED BY TOUR</p><h2 id="my-booking-summary-title">Your booking overview.</h2></div>
                <p>Estimated current costs use today’s listed prices and eligible discounts. They are not historical booking prices or amounts paid.</p>
              </header>
              {summaryResult.loading ? (
                <div className="my-bookings-state my-booking-summary__state" aria-live="polite"><LoaderCircle size={18} /> Preparing tour summaries…</div>
              ) : summaryResult.error ? (
                <div className="section-message my-booking-summary__error" role="alert"><p>{getErrorMessage(summaryResult.error)}</p><button type="button" onClick={() => setSummaryRetryCount((count) => count + 1)}>Retry summary</button></div>
              ) : summaryResult.summaries.length === 0 ? (
                <div className="my-booking-summary__empty">No grouped booking totals are available yet.</div>
              ) : (
                <div className="my-booking-summary__list">
                  {summaryResult.summaries.map((summary) => (
                    <article className="my-booking-summary-card" key={summary.tourId}>
                      <header><div><span>TOUR SUMMARY</span><h3>{summary.tourName}</h3></div><Link to={`/tours/${summary.tourId}`}>View tour <ArrowRight size={14} /></Link></header>
                      <dl className="my-booking-summary-card__totals">
                        <div><dt>Total bookings</dt><dd>{summary.totalBookings}</dd></div>
                        <div><dt>Total persons</dt><dd>{summary.totalPersons}</dd></div>
                        <div><dt>Pending</dt><dd>{summary.pendingBookings}</dd></div>
                        <div><dt>Confirmed</dt><dd>{summary.confirmedBookings}</dd></div>
                        <div><dt>Cancelled</dt><dd>{summary.cancelledBookings}</dd></div>
                        <div><dt>Active persons</dt><dd>{summary.activePersons}</dd></div>
                      </dl>
                      <div className="my-booking-summary-card__price">
                        <div className="my-booking-summary-card__price-details">
                          <span>Current original price</span><strong>{formatPrice(summary.originalPrice)}</strong>
                          {summary.discountPercentage !== null && summary.discountPercentage !== undefined && <small>{summary.discountTitle || 'Active discount'} · {summary.discountPercentage}% · Current price {formatPrice(summary.finalPrice)}</small>}
                          {(summary.discountPercentage === null || summary.discountPercentage === undefined) && <small>Current listed price; no valid discount is active.</small>}
                        </div>
                        <div className="my-booking-summary-card__estimate"><span>Estimated current cost for active persons</span><strong>{formatPrice(summary.estimatedActiveCost)}</strong><small>Pending and Confirmed; Cancelled bookings excluded.</small></div>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </section>

            <section aria-labelledby="my-individual-bookings-title">
              <header className="my-bookings-list-heading"><div><p className="section-kicker"><span /> INDIVIDUAL RECORDS</p><h2 id="my-individual-bookings-title">Your bookings.</h2></div></header>
              <div className="my-bookings-list">
                {result.bookings.map((booking) => (
                  <article className="my-booking-card" key={booking.bookingId}>
                    <div className="my-booking-card__top">
                      <div><span className="my-booking-card__reference">BOOKING #{booking.bookingId}</span><h2>{booking.tourName}</h2></div>
                      <span className={`booking-status booking-status--${booking.status?.toLowerCase()}`}>{booking.status}</span>
                    </div>
                    <div className="my-booking-card__details">
                      <span><CalendarDays size={15} /> {formatBookingDate(booking.bookingDate)}</span>
                      <span><Users size={15} /> {booking.numPersons} {booking.numPersons === 1 ? 'person' : 'persons'}</span>
                    </div>
                    <Link className="my-booking-card__tour-link" to={`/tours/${booking.tourId}`}>View tour details <ArrowRight size={15} /></Link>
                  </article>
                ))}
              </div>
            </section>
          </>
        )}
      </div>
      <footer className="public-footer"><Link className="public-footer__brand" to="/">Mountain<span>Mate</span></Link><span>Thoughtful journeys across Pakistan.</span><Link to="/#tours">Explore tours ↑</Link></footer>
    </main>
  );
}
