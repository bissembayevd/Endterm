import useOnline from '../hooks/useOnline';

export default function RequestState({ title, message, error = false, failure, onRetry, actionLabel = 'Try again' }) {
  const online = useOnline();
  if (failure?.code === 'OFFLINE' || (!online && error && onRetry)) {
    return <div className="directory-state offline-screen" role="alert">
      <h2>You’re offline</h2>
      <p>This data isn’t saved on this device yet. Reconnect and try again.</p>
      {onRetry && <button type="button" className="button" onClick={onRetry}>Try again</button>}
    </div>;
  }
  return (
    <div className="directory-state" role={error ? 'alert' : 'status'}>
      <h2>{title}</h2>
      {message && <p>{message}</p>}
      {onRetry && <button type="button" className="button" onClick={onRetry}>{actionLabel}</button>}
    </div>
  );
}
