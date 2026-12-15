import { useEffect, useMemo, useState } from 'react';
import { ArrowRight, LoaderCircle, MapPin, RotateCcw, Search, Star } from 'lucide-react';
import { Link } from 'react-router-dom';
import { getTours, getErrorMessage } from '../services/publicService';
import { imageForDestinationName } from '../data/destinationImages';

const formatListedPrice = (price) => price === null || price === undefined
  ? 'Price not listed'
  : Number(price).toLocaleString('en-US');

function TourCard({ tour }) {
  const coverImage = imageForDestinationName(tour.destinations[0]);
  const originalPrice = tour.originalPrice ?? tour.tourPrice;
  const hasActiveDiscount = Number.isFinite(Number(tour.discountPercentage)) &&
    Number(tour.discountPercentage) > 0 && Number.isFinite(Number(tour.finalPrice)) &&
    originalPrice !== null && originalPrice !== undefined && Number(tour.finalPrice) < Number(originalPrice);

  return (
    <Link className="tour-card" to={`/tours/${tour.tourId}`} aria-label={`View ${tour.tourName} tour details`}>
      <div className="tour-card__image-wrap">
        {coverImage ? (
          <img className="tour-card__image" src={coverImage} alt={tour.destinations[0]} loading="lazy" />
        ) : (
          <div className="tour-card__image-placeholder"><MapPin size={25} /></div>
        )}
        <span className="tour-card__duration">Duration <b>{tour.duration ?? '—'}</b></span>
      </div>
      <div className="tour-card__body">
        <div className="tour-card__eyebrow">
          <span>{tour.destinations.length ? tour.destinations[0] : 'Pakistan'}</span>
          <span className="tour-card__rating">
            <Star size={14} fill="currentColor" strokeWidth={1.3} aria-hidden="true" />
            {tour.reviewCount > 0 ? `${tour.averageReviewRating} · ${tour.reviewCount} ${tour.reviewCount === 1 ? 'review' : 'reviews'}` : 'No reviews yet'}
          </span>
        </div>
        <h3>{tour.tourName}</h3>
        <p className="tour-card__description">{tour.description || 'Explore this route through Pakistan.'}</p>
        <div className="tour-card__route" aria-label="Destinations on this tour">
          {tour.destinations.length ? tour.destinations.map((destination, index) => (
            <span key={`${destination}-${index}`}>{destination}</span>
          )) : <span>Destination details to follow</span>}
        </div>
        <div className="tour-card__footer">
          <span className="tour-card__price-label">{hasActiveDiscount ? `${tour.discountTitle || 'Active discount'} · ${tour.discountPercentage}% off` : 'Listed price'}</span>
          {hasActiveDiscount ? (
            <span className="tour-card__prices"><del>{formatListedPrice(originalPrice)}</del><strong className="tour-card__price">{formatListedPrice(tour.finalPrice)}</strong></span>
          ) : <span className="tour-card__price">{formatListedPrice(originalPrice)}</span>}
        </div>
      </div>
    </Link>
  );
}

export default function TourDiscovery({ destinations, selectedDestination, onDestinationChange }) {
  const [tours, setTours] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchText, setSearchText] = useState('');
  const [filters, setFilters] = useState({ destinationId: '', minPrice: '', maxPrice: '', duration: '' });
  const [appliedFilters, setAppliedFilters] = useState({});

  async function loadTours(nextFilters = appliedFilters) {
    setLoading(true);
    setError('');
    try {
      setTours(await getTours(nextFilters));
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let active = true;
    getTours(selectedDestination ? { destinationId: selectedDestination } : {})
      .then((result) => { if (active) setTours(result); })
      .catch((requestError) => { if (active) setError(getErrorMessage(requestError)); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [selectedDestination]);

  function updateFilter(event) {
    const { name, value } = event.target;
    setFilters((current) => ({ ...current, [name]: value }));
    if (name === 'destinationId') onDestinationChange(value);
  }

  function submitFilters(event) {
    event.preventDefault();
    const nextFilters = { ...filters, destinationId: selectedDestination || filters.destinationId };
    setFilters(nextFilters);
    setAppliedFilters(nextFilters);
    loadTours(nextFilters);
  }

  function resetFilters() {
    const cleared = { destinationId: '', minPrice: '', maxPrice: '', duration: '' };
    setFilters(cleared);
    setAppliedFilters(cleared);
    setSearchText('');
    onDestinationChange('');
    loadTours(cleared);
  }

  const visibleTours = useMemo(() => {
    const search = searchText.trim().toLowerCase();
    if (!search) return tours;
    return tours.filter((tour) => [tour.tourName, tour.description, ...tour.destinations]
      .filter(Boolean)
      .some((value) => value.toLowerCase().includes(search)));
  }, [searchText, tours]);

  return (
    <section className="tour-section" id="tours" aria-labelledby="tour-heading">
      <div className="section-heading tour-section-heading">
        <div>
          <p className="section-kicker"><span /> JOURNEYS, WELL CONSIDERED</p>
          <h2 id="tour-heading">Find a route <em>that feels like yours.</em></h2>
        </div>
        <p className="section-description">Browse the tours currently listed by MountainMate.</p>
      </div>

      <div className="tour-discovery-tools">
        <label className="tour-search" htmlFor="tour-search">
          <Search size={17} aria-hidden="true" />
          <input id="tour-search" type="search" value={searchText} onChange={(event) => setSearchText(event.target.value)} placeholder="Search tours or destinations" />
        </label>
        <form className="tour-filter-form" onSubmit={submitFilters}>
          <label>
            <span>Destination</span>
            <select name="destinationId" value={selectedDestination || filters.destinationId} onChange={updateFilter}>
              <option value="">All destinations</option>
              {destinations.map((destination) => <option key={destination.destId} value={destination.destId}>{destination.destName}</option>)}
            </select>
          </label>
          <label>
            <span>Minimum listed price</span>
            <input name="minPrice" type="number" min="0" step="any" value={filters.minPrice} onChange={updateFilter} placeholder="Any" />
          </label>
          <label>
            <span>Maximum listed price</span>
            <input name="maxPrice" type="number" min="0" step="any" value={filters.maxPrice} onChange={updateFilter} placeholder="Any" />
          </label>
          <label>
            <span>Duration value</span>
            <input name="duration" type="number" min="0" step="1" value={filters.duration} onChange={updateFilter} placeholder="Any" />
          </label>
          <button className="tour-filter-submit" type="submit">Apply filters <ArrowRight size={15} /></button>
          <button className="tour-filter-reset" type="button" onClick={resetFilters} aria-label="Clear tour filters"><RotateCcw size={15} /> Clear</button>
        </form>
      </div>

      <div className="tour-results-heading">
        <span>{loading ? 'Finding tours…' : `${visibleTours.length} ${visibleTours.length === 1 ? 'tour' : 'tours'}`}</span>
        <span>Listed price and duration values are shown as provided.</span>
      </div>

      {error ? (
        <div className="section-message" role="alert">
          <p>{error}</p>
          <button className="text-retry" type="button" onClick={() => loadTours()}>Try again</button>
        </div>
      ) : loading ? (
        <div className="tour-grid tour-grid--loading" aria-live="polite">
          <div className="tour-loading"><LoaderCircle size={19} /> Loading listed tours</div>
        </div>
      ) : visibleTours.length === 0 ? (
        <div className="section-message tour-empty">
          <p>No listed tours match these choices.</p>
          <button className="text-retry" type="button" onClick={resetFilters}>Clear filters and search</button>
        </div>
      ) : (
        <div className="tour-grid">
          {visibleTours.map((tour) => <TourCard tour={tour} key={tour.tourId} />)}
        </div>
      )}
    </section>
  );
}
