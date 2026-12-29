import { useState } from 'react';
import { ArrowRight, Compass } from 'lucide-react';
import PublicHeader from '../components/PublicHeader';
import DestinationSection from '../components/DestinationSection';
import TourDiscovery from '../components/TourDiscovery';

export default function HomePage() {
  const [selectedDestination, setSelectedDestination] = useState('');
  const [destinations, setDestinations] = useState([]);

  function chooseDestination(destinationId) {
    setSelectedDestination(String(destinationId));
    window.location.hash = 'tours';
  }

  return (
    <main className="public-home" id="home">
      <div className="public-hero-shell">
        <img className="public-hero__image" src="/images/login.jpg" alt="Mountain peaks and a valley in northern Pakistan" fetchPriority="high" />
        <div className="public-hero__shade" aria-hidden="true" />
        <PublicHeader />
        <section className="public-hero" aria-labelledby="home-heading">
          <div className="public-hero__copy">
            <p className="public-kicker"><span /> JOURNEYS THROUGH PAKISTAN</p>
            <h1 id="home-heading">Discover the<br /><em>Beauty of Pakistan</em></h1>
            <p className="public-hero__intro">Find your way through mountain valleys, quiet lakes and the places that make every journey worth taking.</p>
            <a className="public-hero__cta" href="#tours">Explore tours <ArrowRight size={17} /></a>
          </div>
          <div className="public-hero__caption"><Compass size={15} /><span>PAKISTAN · THE NORTH</span></div>
        </section>
      </div>

      <DestinationSection onChooseDestination={chooseDestination} onDestinationsLoaded={setDestinations} />
      <TourDiscovery
        selectedDestination={selectedDestination}
        onDestinationChange={setSelectedDestination}
        destinations={destinations}
      />

      <footer className="public-footer">
        <a className="public-footer__brand" href="#home">Mountain<span>Mate</span></a>
        <span>Thoughtful journeys across Pakistan. | CD Test 2026</span>
        <a href="#home">Back to top ↑</a>
      </footer>
    </main>
  );
}
