import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import PageHeader from '../components/PageHeader';
import RequestState from '../components/RequestState';
import { useRosters } from '../hooks/useRosters';
import { FILL_CATEGORIES, summarizeRosters } from '../utils/rosterStats';
import '../styles/rosters.css';
import '../styles/players.css';

export default function Dashboard() {
  const { user } = useAuth();
  const { status, rosters, error, retry } = useRosters(user);
  // Statistics are derived from the loaded rosters and recalculated only when they change.
  const stats = useMemo(() => (rosters ? summarizeRosters(rosters) : null), [rosters]);

  return <div className="rosters-page">
    <PageHeader eyebrow="CS2 ARENA ACCOUNT" title="Dashboard" description="Track the players and available slots across your rosters." />
    {status === 'loading' && <p role="status">Loading your roster statistics…</p>}
    {status === 'error' && <RequestState error failure={error} title="Unable to load dashboard" message={error.message} onRetry={retry} />}
    {status === 'success' && <DashboardSummary stats={stats} />}
  </div>;
}

function DashboardSummary({ stats }) {
  const metrics = [
    ['Total rosters', stats.total],
    ['Full rosters', stats.full],
    ['Filled slots', stats.occupied],
    ['Available slots', stats.available],
  ];
  return <>
    <dl className="dashboard-metrics" aria-label="Roster statistics">
      {metrics.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
    </dl>
    {stats.total === 0 && <p className="dashboard-empty">
      You haven’t created a roster yet. <Link className="text-link" to="/my-rosters">Create your first roster</Link>
    </p>}
    <div className="roster-layout dashboard-breakdowns">
      <section className="player-form" aria-labelledby="dashboard-fill">
        <h2 id="dashboard-fill">Rosters by fill</h2>
        <ul className="roster-list">
          {FILL_CATEGORIES.map(({ value, label }) => <li key={value}>
            <Link to={`/my-rosters?fill=${value}`}><strong>{label}</strong><span>{stats.fill[value]}</span></Link>
          </li>)}
        </ul>
      </section>
      <section className="player-form" aria-labelledby="dashboard-roles">
        <h2 id="dashboard-roles">Player assignments by role</h2>
        {stats.roles.length ? <dl className="dashboard-roles">
          {stats.roles.map(([role, total]) => <div key={role}><dt>{role}</dt><dd>{total}</dd></div>)}
        </dl> : <p>No players assigned yet.</p>}
      </section>
    </div>
  </>;
}
