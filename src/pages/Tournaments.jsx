import { useCallback } from 'react';
import { getTournamentDirectory } from '../services/api';
import useApiResource from '../hooks/useApiResource';
import useDirectoryQuery from '../hooks/useDirectoryQuery';
import PageHeader from '../components/PageHeader';
import RequestState from '../components/RequestState';
import Pagination from '../components/Pagination';
import ResultsSummary from '../components/ResultsSummary';
import TournamentCard from '../components/TournamentCard';
import '../styles/teams.css';
import '../styles/competitions.css';

const STATUSES = [['upcoming', 'Upcoming'], ['ongoing', 'Ongoing'], ['completed', 'Completed']];
const SORTS = [['date-asc', 'Start date (earliest)'], ['date-desc', 'Start date (latest)'], ['prize-desc', 'Prize pool (highest)']];
const TOURNAMENT_QUERY = {
  status: { default: '', choices: ['', ...STATUSES.map(([value]) => value)] },
  sort: { default: 'date-asc', choices: SORTS.map(([value]) => value) },
  page: { default: 1, number: true },
};

export default function Tournaments() {
  const { query, update, reset, requestQuery } = useDirectoryQuery(TOURNAMENT_QUERY);
  const change = (field, value) => update({ [field]: value, page: 1 });

  return <div>
    <PageHeader title="The biggest stages." description="Explore the events in the CS2 ARENA circuit." />
    <div className="directory-controls competition-controls">
      <label><span>Status</span>
        <select value={query.status} onChange={(event) => change('status', event.target.value)}>
          <option value="">All statuses</option>
          {STATUSES.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>
      </label>
      <label><span>Sort by</span>
        <select value={query.sort} onChange={(event) => change('sort', event.target.value)}>
          {SORTS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>
      </label>
      <button className="directory-reset" type="button" onClick={reset}>Reset filters</button>
    </div>
    <TournamentResults key={requestQuery} query={requestQuery} reset={reset} onPageChange={(page) => update({ page })} />
  </div>;
}

function TournamentResults({ query, reset, onPageChange }) {
  const load = useCallback((options) => getTournamentDirectory(query + '&pageSize=6', options), [query]);
  const { status, data, error, retry } = useApiResource(load);
  if (status === 'loading') return <RequestState title="Loading tournaments…" />;
  if (status === 'error') return <RequestState error failure={error} title="Unable to load tournaments" message={error?.message} onRetry={retry} />;
  if (!data.total) {
    return <RequestState title="No tournaments found" message="Try another status, or reset the filters." onRetry={reset} actionLabel="Reset filters" />;
  }
  return <>
    <ResultsSummary data={data} noun="tournaments" />
    <ul className="tournament-grid">{data.items.map((tournament) => <TournamentCard key={tournament.id} tournament={tournament} />)}</ul>
    <Pagination label="Tournaments pagination" page={data.page} pageCount={Math.ceil(data.total / data.pageSize)} onPageChange={onPageChange} />
  </>;
}
