import { useMemo } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import PageHeader from '../components/PageHeader';
import RequestState from '../components/RequestState';
import RosterForm from '../components/RosterForm';
import { useRosters } from '../hooks/useRosters';
import { FILL_CATEGORIES, ROSTER_CAPACITY, rosterFill } from '../utils/rosterStats';
import '../styles/players.css';
import '../styles/rosters.css';

export default function MyRosters() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const feedback = useLocation().state?.feedback;
  const [query] = useSearchParams();
  const activeFilter = FILL_CATEGORIES.find(({ value }) => value === query.get('fill'));
  const { status, rosters, error, retry, create } = useRosters(user);
  const filtered = useMemo(
    () => (activeFilter ? rosters?.filter((roster) => rosterFill(roster) === activeFilter.value) : rosters),
    [rosters, activeFilter],
  );

  async function createAndOpen(values) {
    const roster = await create(values);
    navigate(`/my-rosters/${roster.id}`, { state: { feedback: `Roster “${roster.name}” created.` } });
  }

  let emptyMessage = 'You haven’t created a roster yet. Use the form to create your first one.';
  if (rosters?.length && activeFilter) {
    emptyMessage = `No ${activeFilter.label.toLowerCase()} rosters. `;
  }

  return <div className="rosters-page">
    <PageHeader eyebrow="CS2 ARENA ACCOUNT" title="My Rosters" description="Build your own lineups from the player directory." />
    {feedback && <p className="form-feedback form-success" role="status">{feedback}</p>}
    <div className="roster-layout">
      <section aria-label="Your rosters">
        <nav className="roster-filters" aria-label="Filter rosters by fill">
          <Link to="/my-rosters" aria-current={!activeFilter || undefined}>All</Link>
          {FILL_CATEGORIES.map(({ value, label }) => (
            <Link key={value} to={`?fill=${value}`} aria-current={activeFilter?.value === value || undefined}>{label}</Link>
          ))}
        </nav>
        {status === 'loading' && <p role="status">Loading your rosters…</p>}
        {status === 'error' && <RequestState error failure={error} title="Unable to load rosters" message={error.message} onRetry={retry} />}
        {status === 'success' && (filtered.length ? (
          <ul className="roster-list">
            {filtered.map((roster) => (
              <li key={roster.id}>
                <Link to={`/my-rosters/${roster.id}`}>
                  <strong>{roster.name}</strong><span>{roster.members.length}/{ROSTER_CAPACITY}</span>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p>{emptyMessage}{rosters.length > 0 && <Link className="text-link" to="/my-rosters">Show all rosters</Link>}</p>
        ))}
      </section>
      <RosterForm onSave={createAndOpen} />
    </div>
  </div>;
}
