import { useEffect, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, LoaderCircle, MapPin, Star } from 'lucide-react';
import PublicHeader from '../components/PublicHeader';
import { getErrorMessage, getTourById } from '../services/publicService';
import { imageForDestinationName } from '../data/destinationImages';
import { useAuth } from '../context/useAuth';

const listedPrice = (price) => price === null || price === undefined ? 'Price not listed' : Number(price).toLocaleString('en-US');

function TourState({ title, detail, notFound = false }) {
  return (
    <main className="tour-state-page">
      <PublicHeader />
      <section className="tour-state" role={notFound ? 'status' : 'alert'}>
        <p className="section-kicker"><span /> MOUNTAINMATE TOUR COLLECTION</p>
        <h1>{title}</h1>
        {detail && <p>{detail}</p>}
        <a className="tour-back-link" href="/#tours"><ArrowLeft size={16} /> Back to all tours</a>
      </section>
    </main>
  );
}

export default function TourDetailsPage() {
  const { tourId } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const { user, isLoading: sessionLoading } = useAuth();
  const [result, setResult] = useState({ tourId: null, tour: null, error: null, loading: true });

  useEffect(() => {
    let active = true;
    getTourById(tourId)
      .then((tour) => { if (active) setResult({ tourId, tour, error: null, loading: false }); })
      .catch((error) => { if (active) setResult({ tourId, tour: null, error, loading: false }); });
    return () => { active = false; };
  }, [tourId]);

  const isCurrentTour = result.tourId === tourId;
  const tour = isCurrentTour ? result.tour : null;
  const error = isCurrentTour ? result.error : null;
  if (!isCurrentTour || result.loading || sessionLoading) {
    return (
      <main className="tour-state-page">
        <PublicHeader />
        <div className="tour-detail-loading" aria-live="polite"><LoaderCircle size={21} /> Loading tour details…</div>
      </main>
    );
  }

  if (error?.response?.status === 404 || error?.response?.status === 400) return <TourState title="This tour could not be found." detail="It may have been removed or the address may be incorrect." notFound />;
  if (error) return <TourState title="We couldn’t load this tour." detail={getErrorMessage(error)} />;
  if (!tour) return <TourState title="This tour could not be found." notFound />;

  const coverImage = imageForDestinationName(tour.destinations?.[0]) || '/images/login.jpg';
  const originalPrice = tour.originalPrice ?? tour.tourPrice;
  const hasActiveDiscount = Number.isFinite(Number(tour.discountPercentage)) &&
    Number(tour.discountPercentage) > 0 && Number.isFinite(Number(tour.finalPrice)) &&
    originalPrice !== null && originalPrice !== undefined && Number(tour.finalPrice) < Number(originalPrice);

  function handleBooking() {
    if (user) {
      navigate(`/booking/tours/${tour.tourId}`);
      return;
    }
    navigate('/login', { state: { from: { pathname: location.pathname } } });
  }

  return (
    <main className="tour-detail-page">
      <div className="tour-detail-hero">
        <img className="tour-detail-hero__image" src={coverImage} alt={tour.destinations?.[0] ? `Landscape near ${tour.destinations[0]}` : 'Mountain landscape in Pakistan'} fetchPriority="high" />
        <div className="tour-detail-hero__shade" aria-hidden="true" />
        <PublicHeader />
        <div className="tour-detail-hero__copy">
          <a className="tour-back-link tour-back-link--light" href="/#tours"><ArrowLeft size={15} /> All tours</a>
          <p className="public-kicker"><span /> A MOUNTAINMATE JOURNEY</p>
          <h1>{tour.tourName}</h1>
          <div className="tour-detail-hero__facts">
            <span><MapPin size={15} /> {tour.destinations?.length ? tour.destinations.join(' · ') : 'Pakistan'}</span>
            <span>Duration <b>{tour.duration ?? '—'}</b></span>
          </div>
        </div>
      </div>

      <div className="tour-detail-content">
        <article className="tour-detail-main">
          <p className="section-kicker"><span /> THE JOURNEY</p>
          <h2>Take the scenic route.</h2>
          <p className="tour-detail-description">{tour.description?.trim() || 'A description for this tour has not been provided yet.'}</p>
          <section className="tour-itinerary" aria-labelledby="tour-stops-heading">
            <p className="section-kicker"><span /> VISIT ORDER</p>
            <h2 id="tour-stops-heading">Places along the way</h2>
            {tour.destinations?.length ? (
              <ol className="tour-stop-list">
                {tour.destinations.map((destination, index) => (
                  <li key={`${destination}-${index}`}><span className="tour-stop-number">{String(index + 1).padStart(2, '0')}</span><span>{destination}</span></li>
                ))}
              </ol>
            ) : <p className="tour-detail-muted">Destinations have not been listed for this tour.</p>}
          </section>
          <section className="tour-guide-section" aria-labelledby="tour-guide-heading">
            <p className="section-kicker"><span /> YOUR GUIDE</p>
            <h2 id="tour-guide-heading">Local knowledge, along the way.</h2>
            {tour.guide ? (
              <div className="tour-guide-card">
                <div className="tour-guide-card__details">
                  <div><span>Name</span><strong>{tour.guide.name || 'Name not listed'}</strong></div>
                  <div><span>Phone</span><strong>{tour.guide.phone || 'Phone not listed'}</strong></div>
                </div>
                <div className="tour-guide-languages">
                  <span>Languages</span>
                  {tour.guide.languages?.length
                    ? <ul>{tour.guide.languages.map((language) => <li key={language}>{language}</li>)}</ul>
                    : <p>No languages are listed for this guide.</p>}
                </div>
              </div>
            ) : <p className="tour-detail-muted">No guide has been assigned to this tour.</p>}
          </section>
        </article>

        <aside className="tour-booking-panel" aria-label="Tour summary and booking">
          <p className="section-kicker"><span /> TOUR OVERVIEW</p>
          {hasActiveDiscount ? <>
            <div className="tour-overview-row"><span>Original price</span><del>{listedPrice(originalPrice)}</del></div>
            <div className="tour-overview-row tour-overview-row--discount"><span>{tour.discountTitle || 'Discount'} · {tour.discountPercentage}% off</span><strong>{listedPrice(tour.finalPrice)}</strong></div>
          </> : <div className="tour-overview-row"><span>Listed price</span><strong>{listedPrice(originalPrice)}</strong></div>}
          <div className="tour-overview-row"><span>Duration</span><strong>{tour.duration ?? '—'}</strong></div>
          <div className="tour-review-summary">
            <Star size={17} fill="currentColor" strokeWidth={1.2} aria-hidden="true" />
            {tour.reviewCount > 0
              ? <span><strong>{tour.averageReviewRating ?? '—'}</strong> average · {tour.reviewCount} {tour.reviewCount === 1 ? 'review' : 'reviews'}</span>
              : <span>No reviews yet</span>}
          </div>
          <button className="tour-book-button" type="button" onClick={handleBooking} disabled={sessionLoading}>
            {sessionLoading ? 'Checking your session…' : 'Book this tour'} <ArrowRight size={17} />
          </button>
          <p className="tour-book-note">Tour details and listed values are shown as provided.</p>
        </aside>
      </div>
      <footer className="public-footer">
        <a className="public-footer__brand" href="/#home">Mountain<span>Mate</span></a>
        <span>Thoughtful journeys across Pakistan.</span>
        <a href="/#tours">Explore all tours ↑</a>
      </footer>
    </main>
  );
}
