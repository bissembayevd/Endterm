import { withoutEditionMarker } from '../utils/displayText';
import { useCallback } from 'react';
import { getMatchDirectory, getTeams, getTournaments } from '../services/api';
import useApiResource from '../hooks/useApiResource';
import useDirectoryQuery from '../hooks/useDirectoryQuery';
import PageHeader from '../components/PageHeader';
import RequestState from '../components/RequestState';
import Pagination from '../components/Pagination';
import ResultsSummary from '../components/ResultsSummary';
import MatchRow from '../components/MatchRow';
import '../styles/teams.css';
import '../styles/competitions.css';

// tab=upcoming → status=upcoming, soonest first; tab=results → status=completed, latest first.
const MATCH_QUERY = {
  tab: { default: 'upcoming', choices: ['upcoming', 'results'] },
  tournament: { default: '', max: 128 },
  page: { default: 1, number: true },
};

// Teams and tournaments are lookups for names, logos and the tournament select (small lists).
async function loadLookups(options) {
  const [teams, tournaments] = await Promise.all([getTeams(options), getTournaments(options)]);
  return { teams, tournaments };
}

export default function Matches() {
  const { query, update, reset } = useDirectoryQuery(MATCH_QUERY);
  const lookups = useApiResource(loadLookups);
  const results = query.tab === 'results';
  const requestQuery = new URLSearchParams({
    status: results ? 'completed' : 'upcoming',
    ...(query.tournament ? { tournament: query.tournament } : {}),
    sort: results ? 'date-desc' : 'date-asc',
    page: String(query.page),
    pageSize: '10',
  }).toString();

  return <div>
    <PageHeader title="Every round matters." description="Explore upcoming fixtures and completed results." />
    <div className="competition-tabs" role="group" aria-label="Match status">
      {['upcoming', 'results'].map((value) => (
        <button key={value} type="button" aria-pressed={query.tab === value} onClick={() => update({ tab: value, page: 1 })}>
          {value === 'results' ? 'Results' : 'Upcoming'}
        </button>
      ))}
    </div>
    {lookups.status === 'loading' && <RequestState title="Loading matches…" message="Getting fixtures, teams, and tournaments." />}
    {lookups.status === 'error' && <RequestState error failure={lookups.error} title="Unable to load matches"
      message={lookups.error?.message} onRetry={lookups.retry} />}
    {lookups.status === 'success' && <>
      <div className="directory-controls competition-controls">
        <label><span>Tournament</span>
          <select value={query.tournament} onChange={(event) => update({ tournament: event.target.value, page: 1 })}>
            <option value="">All tournaments</option>
            {lookups.data.tournaments.map((item) => <option key={item.id} value={item.id}>{withoutEditionMarker(item.name)}</option>)}
          </select>
        </label>
        <button className="directory-reset" type="button" onClick={() => update({ tournament: '', page: 1 })}>Reset filters</button>
      </div>
      <section aria-label={results ? 'Completed results' : 'Upcoming matches'}>
        <MatchResults key={requestQuery} query={requestQuery} noun={results ? 'results' : 'upcoming matches'}
          lookups={lookups.data} reset={reset} onPageChange={(page) => update({ page })} />
      </section>
    </>}
  </div>;
}

function MatchResults({ query, noun, lookups, reset, onPageChange }) {
  const load = useCallback((options) => getMatchDirectory(query, options), [query]);
  const { status, data, error, retry } = useApiResource(load);
  if (status === 'loading') return <RequestState title="Loading matches…" />;
  if (status === 'error') return <RequestState error failure={error} title="Unable to load matches" message={error?.message} onRetry={retry} />;
  if (!data.total) {
    return <RequestState title="No matches found" message="Try another tournament, or reset the filters." onRetry={reset} actionLabel="Reset filters" />;
  }
  return <>
    <ResultsSummary data={data} noun={noun} />
    <div className="competition-match-list">
      {data.items.map((match) => <MatchRow key={match.id} match={match} teams={lookups.teams} tournaments={lookups.tournaments} />)}
    </div>
    <Pagination label="Matches pagination" page={data.page} pageCount={Math.ceil(data.total / data.pageSize)} onPageChange={onPageChange} />
  </>;
}
