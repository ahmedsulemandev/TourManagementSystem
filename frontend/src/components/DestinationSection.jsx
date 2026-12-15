import { useEffect, useState } from 'react';
import { ArrowUpRight, MapPin } from 'lucide-react';
import { getDestinations, getErrorMessage } from '../services/publicService';
import { destinationImages } from '../data/destinationImages';

export default function DestinationSection({ onChooseDestination, onDestinationsLoaded }) {
  const [destinations, setDestinations] = useState([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  async function loadDestinations() {
    setLoading(true);
    setError('');
    try {
      const result = await getDestinations();
      setDestinations(result);
      onDestinationsLoaded?.(result);
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let active = true;
    getDestinations()
      .then((result) => {
        if (!active) return;
        setDestinations(result);
        onDestinationsLoaded?.(result);
      })
      .catch((requestError) => { if (active) setError(getErrorMessage(requestError)); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [onDestinationsLoaded]);

  return (
    <section className="destination-section" id="destinations" aria-labelledby="destination-heading">
      <div className="section-heading destination-heading">
        <div>
          <p className="section-kicker"><span /> FIND YOUR PLACE</p>
          <h2 id="destination-heading">A country of <em>many worlds.</em></h2>
        </div>
        <p className="section-description">From high-altitude valleys to pine-covered hills, explore places that stay with you.</p>
      </div>

      {loading ? (
        <div className="destination-grid" aria-label="Loading destinations">
          {Array.from({ length: 5 }, (_, index) => <div className="destination-skeleton" key={index} />)}
        </div>
      ) : error ? (
        <div className="section-message" role="alert">
          <p>{error}</p>
          <button className="text-retry" type="button" onClick={loadDestinations}>Try again</button>
        </div>
      ) : destinations.length === 0 ? (
        <div className="section-message">No destinations are available right now.</div>
      ) : (
        <div className="destination-grid">
          {destinations.map((destination) => (
            <button
              className="destination-card"
              type="button"
              key={destination.destId}
              onClick={() => onChooseDestination(destination.destId)}
              aria-label={`Explore tours visiting ${destination.destName}`}
            >
              {destinationImages[destination.destId] ? (
                <img src={destinationImages[destination.destId]} alt={`${destination.destName} landscape`} loading="lazy" />
              ) : (
                <span className="destination-card__fallback"><MapPin size={24} /></span>
              )}
              <span className="destination-card__shade" />
              <span className="destination-card__content">
                <span className="destination-card__region">{destination.region}</span>
                <span className="destination-card__name">{destination.destName}</span>
                <span className="destination-card__meta">
                  {destination.tourCount} {destination.tourCount === 1 ? 'tour' : 'tours'}
                  <ArrowUpRight size={15} aria-hidden="true" />
                </span>
              </span>
            </button>
          ))}
        </div>
      )}
    </section>
  );
}
