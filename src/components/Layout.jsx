import { Suspense } from 'react';
import { Outlet } from 'react-router-dom';
import { publicAsset } from '../utils/publicAsset';
import useOnline from '../hooks/useOnline';
import Navbar from './Navbar';

// With HashRouter the URL hash is the route, so a plain "#main-content" link would navigate away.
// The skip link moves keyboard focus to <main> directly instead.
function skipToContent(event) {
  event.preventDefault();
  document.getElementById('main-content')?.focus();
}

export default function Layout() {
  const online = useOnline();
  return (
    <>
      <a className="skip-link" href="#main-content" onClick={skipToContent}>Skip to content</a>
      <Navbar />
      {!online && <p className="offline-indicator" role="status">Offline</p>}
      <main id="main-content" tabIndex={-1} className="container main-content"><Suspense fallback={<p role="status">Loading page…</p>}><Outlet /></Suspense></main>
      <footer className="site-footer container"><span>CS2 ARENA</span><a href={publicAsset('/asset-credits.html')}>Artwork &amp; logo credits</a><p>Independent Counter-Strike 2 community portal.</p></footer>
    </>
  );
}
