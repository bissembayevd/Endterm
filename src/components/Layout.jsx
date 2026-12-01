import { Suspense } from 'react';
import { Link, Outlet, useLocation } from 'react-router-dom';
import { publicAsset } from '../utils/publicAsset';
import useOnline from '../hooks/useOnline';
import Navbar from './Navbar';

export default function Layout() {
  const location = useLocation();
  const online = useOnline();
  return (
    <>
      <Link className="skip-link" to={{ pathname: location.pathname, search: location.search, hash: '#main-content' }}>Skip to content</Link>
      <Navbar />
      {!online && <p className="offline-indicator" role="status">Offline</p>}
      <main id="main-content" className="container main-content"><Suspense fallback={<p role="status">Loading page…</p>}><Outlet /></Suspense></main>
      <footer className="site-footer container"><span>CS2 ARENA</span><a href={publicAsset('/asset-credits.html')}>Artwork &amp; logo credits</a><p>Independent Counter-Strike 2 community portal.</p></footer>
    </>
  );
}
