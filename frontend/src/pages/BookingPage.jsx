import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, CheckCircle2, LoaderCircle } from 'lucide-react';
import PublicHeader from '../components/PublicHeader';
import { getErrorMessage, getTourById } from '../services/publicService';
import { createBooking } from '../services/bookingService';
import { imageForDestinationName } from '../data/destinationImages';

const formatPrice = (price) => price === null || price === undefined ? 'Price not listed' : Number(price).toLocaleString('en-US');

export default function BookingPage() {
  const { tourId } = useParams();
  const [tourState, setTourState] = useState({ id: null, tour: null, error: null, loading: true });
  const [numPersons, setNumPersons] = useState('1');
  const [submitting, setSubmitting] = useState(false);
  const [requestError, setRequestError] = useState('');
  const [booking, setBooking] = useState(null);

  useEffect(() => {
    let active = true;
    getTourById(tourId)
      .then((tour) => { if (active) setTourState({ id: tourId, tour, error: null, loading: false }); })
      .catch((error) => { if (active) setTourState({ id: tourId, tour: null, error, loading: false }); });
    return () => { active = false; };
  }, [tourId]);

  const current = tourState.id === tourId;
  const tour = current ? tourState.tour : null;
  const tourError = current ? tourState.error : null;
  const loading = !current || tourState.loading;

  async function submitBooking(event) {
    event.preventDefault();
    setRequestError('');
    const count = Number(numPersons);
    if (!Number.isSafeInteger(count) || count < 1 || count > 2147483647) {
      setRequestError('Enter a positive whole number of persons.');
      return;
    }

    setSubmitting(true);
    try {
      setBooking(await createBooking({ tourId: tour.tourId, numPersons: count }));
    } catch (error) {
      setRequestError(getErrorMessage(error));
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return <main className="tour-state-page"><PublicHeader /><div className="tour-detail-loading"><LoaderCircle size={20} /> Preparing your booking…</div></main>;
  }
  if (tourError) {
    const notFound = [400, 404].includes(tourError.response?.status);
    return (
      <main className="tour-state-page">
        <PublicHeader />
        <section className="tour-state" role="alert">
          <p className="section-kicker"><span /> TOUR BOOKING</p>
          <h1>{notFound ? 'This tour could not be found.' : 'We couldn’t load this tour.'}</h1>
          <p>{notFound ? 'Choose a tour from the public collection and try again.' : getErrorMessage(tourError)}</p>
          <Link className="tour-back-link" to="/#tours"><ArrowLeft size={16} /> Back to tours</Link>
        </section>
      </main>
    );
  }

  const image = imageForDestinationName(tour.destinations?.[0]) || '/images/login.jpg';

  return (
    <main className="booking-page">
      <PublicHeader />
      <div className="booking-page__wrap">
        <Link className="tour-back-link" to={`/tours/${tour.tourId}`}><ArrowLeft size={15} /> Return to tour details</Link>
        {booking ? (
          <section className="booking-success" role="status">
            <CheckCircle2 size={35} strokeWidth={1.5} />
            <p className="section-kicker"><span /> BOOKING REQUEST RECEIVED</p>
            <h1>Your journey is one step closer.</h1>
            <p>Booking #{booking.bookingId} for <strong>{tour.tourName}</strong> has been recorded with status <strong>{booking.status}</strong>.</p>
            <p className="booking-success__date">Booking date: {booking.bookingDate}</p>
            <Link className="tour-book-button booking-success__link" to="/my-bookings">View my bookings <ArrowRight size={16} /></Link>
          </section>
        ) : (
          <>
            <header className="booking-page__heading">
              <p className="section-kicker"><span /> YOUR NEXT JOURNEY</p>
              <h1>Request a tour booking.</h1>
              <p>Review the tour information and choose how many people to include in your request.</p>
            </header>
            <div className="booking-layout">
              <form className="booking-form-panel" onSubmit={submitBooking}>
                <div className="booking-tour-summary">
                  <img src={image} alt={tour.destinations?.[0] ? `Landscape near ${tour.destinations[0]}` : 'Mountain landscape in Pakistan'} />
                  <div><span className="booking-tour-summary__eyebrow">SELECTED TOUR</span><h2>{tour.tourName}</h2><span>{tour.destinations?.join(' · ') || 'Pakistan'}</span></div>
                </div>
                <label className="field-group booking-person-field" htmlFor="booking-persons">
                  <span>Number of persons</span>
                  <input id="booking-persons" name="numPersons" type="number" min="1" step="1" required value={numPersons} onChange={(event) => setNumPersons(event.target.value)} />
                </label>
                {requestError && <div className="form-alert" role="alert">{requestError}</div>}
                <button className="tour-book-button" type="submit" disabled={submitting}>
                  {submitting ? <><LoaderCircle className="button-spinner" size={17} /> Sending request…</> : <>Confirm booking request <ArrowRight size={17} /></>}
                </button>
                <p className="booking-form-note">Your request will be recorded as Pending. This page does not confirm departure or seat availability.</p>
              </form>

              <aside className="booking-summary-panel" aria-label="Booking summary">
                <p className="section-kicker"><span /> BOOKING SUMMARY</p>
                <h2>{tour.tourName}</h2>
                <dl>
                  <div><dt>Duration</dt><dd>{tour.duration ?? '—'}</dd></div>
                  <div><dt>Listed price</dt><dd>{formatPrice(tour.tourPrice)}</dd></div>
                  <div><dt>Persons</dt><dd>{numPersons || '—'}</dd></div>
                </dl>
                <p>No total payable amount is calculated here.</p>
              </aside>
            </div>
          </>
        )}
      </div>
      <footer className="public-footer"><Link className="public-footer__brand" to="/">Mountain<span>Mate</span></Link><span>Thoughtful journeys across Pakistan.</span><Link to="/my-bookings">My bookings ↑</Link></footer>
    </main>
  );
}
