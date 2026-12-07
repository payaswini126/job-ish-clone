import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { withTransition } from '../motion';
import Logo from './Logo';

export default function Nav() {
  const [shrunk, setShrunk] = useState(false);
  const { pathname } = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    const onScroll = () => setShrunk(window.scrollY > 40);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const go = (to: string) => (e: React.MouseEvent) => {
    e.preventDefault();
    withTransition(() => navigate(to));
  };

  return (
    <header className={`nav ${shrunk ? 'nav--shrunk' : ''}`}>
      <Link to="/" onClick={go('/')} className="nav__brand" aria-label="Hire-ish home">
        <Logo />
        <span>Hire<em>-ish</em></span>
      </Link>
      <nav className="nav__links" aria-label="Main">
        {pathname === '/' ? (
          <>
            <a href="#how" className="sweep">How it works</a>
            <a href="#features" className="sweep">Features</a>
          </>
        ) : (
          <Link to="/" onClick={go('/')} className="sweep">Home</Link>
        )}
        <Link to="/app" onClick={go('/app')} className="btn btn--ink btn--sm magnetic">
          {pathname === '/app' ? 'Your board' : 'Open demo board'} <span aria-hidden>→</span>
        </Link>
      </nav>
    </header>
  );
}
