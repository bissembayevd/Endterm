import { Link } from 'react-router-dom';
import { WifiOff } from 'lucide-react';
import useOnline from '../hooks/useOnline';
import '../styles/teams.css';
import '../styles/players.css';

/**
 * Dedicated offline page. It is shown:
 * - at /offline (the route is not lazy-loaded, so it is part of the cached app shell);
 * - in place of any page whose data could not be loaded because the network is unavailable
 *   (RequestState renders it for OFFLINE errors from the service worker).
 */
export default function Offline({ onRetry }) {
  const online = useOnline();
  const retry = onRetry ?? (() => window.location.reload());

  return <section className="directory-state offline-screen" role="alert" aria-labelledby="offline-title">
    <WifiOff size={32} aria-hidden="true" />
    <h2 id="offline-title">{online ? 'Connection restored' : 'You’re offline'}</h2>
    <p>
      {online
        ? 'You are back online. Try again to load the latest data.'
        : 'This data isn’t saved on this device yet. Pages you opened before — the home page, player directory, player and team profiles — still work offline.'}
    </p>
    <div className="player-form-actions">
      <button type="button" className="button" onClick={retry}>Try again</button>
      <Link className="directory-reset" to="/players">Open player directory</Link>
    </div>
  </section>;
}
