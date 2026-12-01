import { useCallback, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { Search } from 'lucide-react';
import { getTeamDirectory, getTeamDirectoryOptions } from '../services/api';
import useApiResource from '../hooks/useApiResource';
import useDebouncedEffect from '../hooks/useDebouncedEffect';
import useDirectoryQuery from '../hooks/useDirectoryQuery';
import PageHeader from '../components/PageHeader';
import RequestState from '../components/RequestState';
import Pagination from '../components/Pagination';
import ResultsSummary from '../components/ResultsSummary';
import TeamRankingRow from '../components/TeamRankingRow';
import '../styles/teams.css';

const TEAM_QUERY = {
  q: { default: '', max: 80 },
  country: { default: '', max: 80 },
  sort: { default: 'ranking', choices: ['ranking', 'name-asc', 'name-desc'] },
  page: { default: 1, number: true },
};
const SORTS = [['ranking', 'Ranking'], ['name-asc', 'Name (A–Z)'], ['name-desc', 'Name (Z–A)']];

export default function Teams() {
  const location = useLocation();
  const { query, update, reset, requestQuery } = useDirectoryQuery(TEAM_QUERY);
  const options = useApiResource(getTeamDirectoryOptions);
  // The typed text belongs to the current navigation; after back/forward the input shows the URL value.
  const [draft, setDraft] = useState({ key: location.key, value: query.q });
  const search = draft.key === location.key ? draft.value : query.q;

  const applySearch = useCallback(() => {
    if (search.trim() !== query.q) update({ q: search.trim(), page: 1 });
  }, [search, query.q, update]);
  useDebouncedEffect(applySearch, 300);

  const change = (field, value) => update({ [field]: value, q: search.trim(), page: 1 });
  const resetAll = () => { setDraft({ key: location.key, value: '' }); reset(); };

  return (
    <div className="teams-page">
      <PageHeader eyebrow="THE COMPETITIVE LANDSCAPE" title="Team rankings."
        description="Explore the teams, compare rankings, and meet the players behind each name." />
      <div className="directory-controls">
        <label className="team-search"><span>Search teams</span>
          <div>
            <Search size={17} aria-hidden="true" />
            <input type="search" value={search} placeholder="Search by team name…" maxLength={80}
              onChange={(event) => setDraft({ key: location.key, value: event.target.value })} />
          </div>
        </label>
        <label><span>Country / region</span>
          <select value={query.country} onChange={(event) => change('country', event.target.value)}>
            <option value="">All countries / regions</option>
            {(options.data?.countries ?? []).map((item) => <option key={item} value={item}>{item}</option>)}
          </select>
        </label>
        <label><span>Sort by</span>
          <select value={query.sort} onChange={(event) => change('sort', event.target.value)}>
            {SORTS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </label>
        <button className="directory-reset" type="button" onClick={resetAll}>Reset</button>
      </div>
      {options.status === 'error' && <p className="form-feedback form-error" role="alert">
        Could not load filter options. <button type="button" className="directory-reset" onClick={options.retry}>Try again</button>
      </p>}
      {/* Keyed by the request: a new query starts a fresh request and the previous one is aborted. */}
      <TeamResults key={requestQuery} query={requestQuery} reset={resetAll} onPageChange={(page) => update({ page })} />
    </div>
  );
}

function TeamResults({ query, reset, onPageChange }) {
  const load = useCallback((options) => getTeamDirectory(query, options), [query]);
  const { status, data, error, retry } = useApiResource(load);
  if (status === 'loading') return <RequestState title="Loading teams…" message="Getting team rankings and rosters." />;
  if (status === 'error') {
    return <RequestState error failure={error} title="Unable to load teams" message={error?.message || 'Please try again.'} onRetry={retry} />;
  }
  if (!data.total) {
    return <RequestState title="No teams match your search" message="Try another name or country, or reset your filters."
      onRetry={reset} actionLabel="Reset filters" />;
  }
  return <>
    <ResultsSummary data={data} noun="teams" />
    <div className="directory-column-labels" aria-hidden="true">
      <span>Rank</span><span>Team</span><span>Country / region</span><span>Players</span><span>Profile</span>
    </div>
    <ol className="team-directory" aria-label="Team rankings">
      {data.items.map((team) => <TeamRankingRow key={team.id} team={team} />)}
    </ol>
    <Pagination label="Teams pagination" page={data.page} pageCount={Math.ceil(data.total / data.pageSize)} onPageChange={onPageChange} />
  </>;
}
