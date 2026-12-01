import { useCallback, useMemo, useState } from 'react';
import { useLocation, useSearchParams } from 'react-router-dom';
import { getPlayerDirectory, getPlayerDirectoryOptions } from '../services/api';
import useDebouncedEffect from '../hooks/useDebouncedEffect';
import useApiResource from '../hooks/useApiResource';
import PageHeader from '../components/PageHeader';
import RequestState from '../components/RequestState';
import Pagination from '../components/Pagination';
import PlayerCard from '../components/PlayerCard';
import { PLAYER_AGES, PLAYER_PAGE_SIZES, PLAYER_SORTS, PLAYER_STATUSES, readPlayerQuery, writePlayerQuery } from '../utils/playerQuery';
import '../styles/teams.css';
import '../styles/players.css';

const searchDelay = 300;

function SelectFilter({ label, value, choices, empty, onChange }) {
  return <label><span>{label}</span>
    <select value={value} onChange={(event) => onChange(event.target.value)}>
      {empty && <option value="">{empty}</option>}
      {choices.map(([id, name]) => <option key={id} value={id}>{name}</option>)}
    </select>
  </label>;
}

export default function Players() {
  const [params, setParams] = useSearchParams();
  const location = useLocation();
  const query = useMemo(() => readPlayerQuery(params), [params]);
  const [draft, setDraft] = useState({ key: location.key, value: query.q });
  const search = draft.key === location.key ? draft.value : query.q;
  const options = useApiResource(getPlayerDirectoryOptions);
  const serialized = writePlayerQuery(query);
  const requestQuery = writePlayerQuery(query, true);
  // No effect is needed to sync the draft with the URL: a draft only applies to the navigation
  // (location.key) it was typed in, so after back/forward the input shows the URL value again.

  const update = useCallback((changes) => {
    const next = writePlayerQuery({ ...query, ...changes });
    if (next !== serialized) setParams(next);
  }, [query, serialized, setParams]);

  const applySearch = useCallback(() => {
    const value = search.trim();
    if (value !== query.q) update({ q: value, page: 1 });
  }, [query.q, search, update]);
  useDebouncedEffect(applySearch, searchDelay);

  const change = (field, value) => update({ [field]: value, q: search.trim(), page: 1 });
  const reset = () => {
    setDraft({ key: location.key, value: '' });
    if (params.size) setParams('');
  };
  const sameLabels = (values) => (values || []).map((value) => [value, value]);

  return <div className="players-page">
    <PageHeader title="Players" description="Browse the CS2 Arena player directory." />
    <div className="directory-controls players-directory-controls">
      <label><span>Search players</span><input type="search" placeholder="Nickname or full name" maxLength={160} value={search}
        onChange={(event) => setDraft({ key: location.key, value: event.target.value })} /></label>
      <SelectFilter label="Nationality" empty="All countries" choices={sameLabels(options.data?.countries)} value={query.country} onChange={(value) => change('country', value)} />
      <SelectFilter label="Team" empty="All teams" choices={options.data?.teams.map(({ id, name }) => [id, name]) || []} value={query.team} onChange={(value) => change('team', value)} />
      <SelectFilter label="Role" empty="All roles" choices={sameLabels(options.data?.roles)} value={query.role} onChange={(value) => change('role', value)} />
      <SelectFilter label="Status" empty="All statuses" choices={PLAYER_STATUSES} value={query.status} onChange={(value) => change('status', value)} />
      <SelectFilter label="Age group" empty="All ages" choices={PLAYER_AGES} value={query.age} onChange={(value) => change('age', value)} />
      <SelectFilter label="Sort by" choices={PLAYER_SORTS} value={query.sort} onChange={(value) => change('sort', value)} />
      <SelectFilter label="Players per page" choices={PLAYER_PAGE_SIZES.map((size) => [size, size])} value={query.pageSize} onChange={(value) => change('pageSize', Number(value))} />
      <button type="button" className="directory-reset" onClick={reset}>Reset filters</button>
    </div>
    {options.status === 'error' && <p className="form-feedback form-error" role="alert">
      Could not load filter options. <button className="directory-reset" onClick={options.retry}>Try again</button>
    </p>}
    <PlayerResults key={requestQuery} query={requestQuery} location={location} reset={reset} onPageChange={(page) => {
      const q = search.trim();
      update({ q, page: q === query.q ? page : 1 });
    }} />
  </div>;
}

function PlayerResults({ query, location, reset, onPageChange }) {
  const load = useCallback((options) => getPlayerDirectory(query, options), [query]);
  const { status, data, error, retry } = useApiResource(load);
  if (status === 'loading') return <RequestState title="Loading players…" message="Searching the player directory." />;
  if (status === 'error') return <RequestState error failure={error} title="Unable to load players" message={error.message} onRetry={retry} />;
  if (!data.total) return <RequestState title="No players found" message="Try a different search or change the filters."
    onRetry={reset} actionLabel="Reset filters" />;

  const start = (data.page - 1) * data.pageSize;
  return <>
    <p className="directory-summary" role="status">Showing {start + 1}–{start + data.items.length} of {data.total} players · Page {data.page} of {Math.ceil(data.total / data.pageSize)}</p>
    <ul className="agent-grid">{data.items.map((player) => <PlayerCard key={player.id} player={player}
      fromDirectory={{ pathname: location.pathname, search: location.search }} />)}</ul>
    <Pagination page={data.page} pageCount={Math.ceil(data.total / data.pageSize)} label="Players pagination" onPageChange={onPageChange} />
  </>;
}
