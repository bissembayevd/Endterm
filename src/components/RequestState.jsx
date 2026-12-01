import useOnline from '../hooks/useOnline';
import Offline from '../pages/Offline';

// Reusable loading / empty / error block. Network failures show the dedicated offline page.
export default function RequestState({ title, message, error = false, failure, onRetry, actionLabel = 'Try again' }) {
  const online = useOnline();
  const networkFailure = failure?.code === 'OFFLINE' || failure?.code === 'NETWORK_ERROR';
  if (failure?.code === 'OFFLINE' || (error && !online && (networkFailure || onRetry))) {
    return <Offline onRetry={onRetry} />;
  }
  return (
    <div className="directory-state" role={error ? 'alert' : 'status'}>
      <h2>{title}</h2>
      {message && <p>{message}</p>}
      {onRetry && <button type="button" className="button" onClick={onRetry}>{actionLabel}</button>}
    </div>
  );
}
