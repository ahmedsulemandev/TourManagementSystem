import { Link } from 'react-router-dom';
import { ArrowLeft, Mountain } from 'lucide-react';

const visualCopy = {
  login: {
    image: '/images/login.jpg',
    alt: 'A high mountain valley beneath the Karakoram peaks',
    location: 'KARAKORAM RANGE · PAKISTAN',
    quote: <>The mountains are calling.<br /><em>We’ll help you answer.</em></>,
    position: 'center 39%',
  },
  register: {
    image: '/images/register.jpg',
    alt: 'A sweeping view of Pakistan’s northern mountain range',
    location: 'NORTHERN PAKISTAN',
    quote: <>Some journeys stay with you<br /><em>long after the road ends.</em></>,
    position: 'center 42%',
  },
};

export default function AuthLayout({ variant, children }) {
  const visual = visualCopy[variant];
  return (
    <main className={`auth-page auth-page--${variant}`}>
      <aside className="auth-visual" aria-label={visual.alt}>
        <img className="auth-visual-image" src={visual.image} alt={visual.alt} style={{ objectPosition: visual.position }} />
        <div className="auth-visual-shade" />
        <Link className="brand-lockup auth-brand" to="/" aria-label="MountainMate home">
          <span className="brand-mark"><Mountain size={20} strokeWidth={1.7} /></span>
          <span>Mountain<span className="brand-light">Mate</span></span>
        </Link>
        <div className="visual-caption">
          <span className="visual-location"><span />{visual.location}</span>
          <p>{visual.quote}</p>
          <span className="visual-note">A more considered way to explore.</span>
        </div>
        <Link className="visual-back" to="/" aria-label="Back to MountainMate home"><ArrowLeft size={16} /> Back to home</Link>
      </aside>
      <section className="auth-content">
        <Link className="mobile-brand brand-lockup" to="/" aria-label="MountainMate home">
          <span className="brand-mark"><Mountain size={19} strokeWidth={1.7} /></span>
          <span>Mountain<span className="brand-light">Mate</span></span>
        </Link>
        {children}
        <footer className="auth-legal">MountainMate · Thoughtful journeys across Pakistan.</footer>
      </section>
    </main>
  );
}
