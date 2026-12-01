import { useCallback, useState } from 'react';
import { getPlayerDirectory, getPlayerDirectoryOptions } from '../services/api';
import useApiResource from '../hooks/useApiResource';
import useDebouncedEffect from '../hooks/useDebouncedEffect';
import PageHeader from '../components/PageHeader';
import RequestState from '../components/RequestState';
import Pagination from '../components/Pagination';
import PlayerCard from '../components/PlayerCard';
import { writePlayerQuery } from '../utils/playerQuery';
import '../styles/teams.css';
import '../styles/players.css';

const PAGE_SIZE = 10;
const initialControls = { search: '', country: '', role: '', sort: 'rating-desc', page: 1 };
// Only countries and roles that actually have free agents (computed on the server).
const loadFreeAgentOptions = (options) => getPlayerDirectoryOptions(options, 'free-agent');
const SORTS = [['rating-desc', 'Rating (highest first)'], ['rating-asc', 'Rating (lowest first)'], ['nickname-asc', 'Nickname (A–Z)']];

// Search, filters and pagination run on the server (/players/directory?status=free-agent),
// so the browser never downloads and filters the whole player list.
function freeAgentQuery({ search, country, role, sort, page }) {
  return writePlayerQuery({
    q: search, country, team: '', role, status: 'free-agent', age: '', sort, page, pageSize: PAGE_SIZE,
  }, true);
}

export default function FreeAgents() {
  const options = useApiResource(loadFreeAgentOptions);
  const [searchInput, setSearchInput] = useState('');
  const [controls, setControls] = useState(initialControls);

  // Debounce: the search is sent 300 ms after the user stops typing.
  const applySearch = useCallback(() => {
    const value = searchInput.trim();
    setControls((previous) => (previous.search === value ? previous : { ...previous, search: value, page: 1 }));
  }, [searchInput]);
  useDebouncedEffect(applySearch, 300);

  function change(field, value) { setControls((previous) => ({ ...previous, [field]: value, page: 1 })); }
  function reset() { setSearchInput(''); setControls(initialControls); }
  const query = freeAgentQuery(controls);

  return <div className="players-page">
    <div className="players-page-heading">
      <PageHeader eyebrow="THE NEXT CHAPTER" title="Free agents." description="Discover unattached talent and explore their player profiles." />
    </div>
    <div className="directory-controls agent-controls">
      <label><span>Search players</span>
        <input type="search" placeholder="Nickname or full name…" maxLength={160} value={searchInput}
          onChange={(event) => setSearchInput(event.target.value)} />
      </label>
      <label><span>Nationality</span>
        <select value={controls.country} onChange={(event) => change('country', event.target.value)}>
          <option value="">All countries</option>
          {(options.data?.countries ?? []).map((country) => <option key={country}>{country}</option>)}
        </select>
      </label>
      <label><span>Role</span>
        <select value={controls.role} onChange={(event) => change('role', event.target.value)}>
          <option value="">All roles</option>
          {(options.data?.roles ?? []).map((role) => <option key={role}>{role}</option>)}
        </select>
      </label>
      <label><span>Sort by</span>
        <select value={controls.sort} onChange={(event) => change('sort', event.target.value)}>
          {SORTS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>
      </label>
      <button type="button" className="directory-reset" onClick={reset}>Reset filters</button>
    </div>
    {options.status === 'error' && <p className="form-feedback form-error" role="alert">
      Could not load filter options. <button type="button" className="directory-reset" onClick={options.retry}>Try again</button>
    </p>}
    {/* Keyed by the query: a new query starts a fresh request, the old one is aborted. */}
    <FreeAgentResults key={query} query={query} reset={reset}
      onPageChange={(page) => setControls((previous) => ({ ...previous, page }))} />
  </div>;
}

function FreeAgentResults({ query, reset, onPageChange }) {
  const load = useCallback((options) => getPlayerDirectory(query, options), [query]);
  const { status, data, error, retry } = useApiResource(load);
  if (status === 'loading') return <RequestState title="Loading free agents…" message="Finding available players." />;
  if (status === 'error') {
    return <RequestState error failure={error} title="Unable to load free agents" message={error?.message || 'Please try again.'} onRetry={retry} />;
  }
  if (!data.total) {
    return <RequestState title="No free agents found" message="Try a different search or change the filters." onRetry={reset} actionLabel="Reset filters" />;
  }

  const pageCount = Math.ceil(data.total / data.pageSize);
  const start = (data.page - 1) * data.pageSize;
  return <>
    <p className="directory-summary" role="status">
      Showing {start + 1}–{start + data.items.length} of {data.total} free agents · Page {data.page} of {pageCount}
    </p>
    <ul className="agent-grid">
      {data.items.map((player) => <PlayerCard key={player.id} player={player} fromDirectory={{ pathname: '/free-agents' }} />)}
    </ul>
    <Pagination label="Free agents pagination" page={data.page} pageCount={pageCount} onPageChange={onPageChange} />
  </>;
}
