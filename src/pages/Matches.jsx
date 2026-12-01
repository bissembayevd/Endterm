import { withoutEditionMarker } from '../utils/displayText';
import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { getMatches, getTeams, getTournaments } from '../services/api';
import useApiResource from '../hooks/useApiResource';
import PageHeader from '../components/PageHeader';
import RequestState from '../components/RequestState';
import Pagination from '../components/Pagination';
import MatchRow from '../components/MatchRow';
import { selectMatches } from '../utils/competitionDirectory';
import '../styles/teams.css';
import '../styles/competitions.css';

async function loadMatches(options) {
  const [matches, teams, tournaments] = await Promise.all([
    getMatches(options), getTeams(options), getTournaments(options),
  ]);
  return { matches, teams, tournaments };
}

export default function Matches() {
  const location = useLocation();
  const navigate = useNavigate();
  // The active tab lives in the URL (#results), so it survives refresh and back/forward navigation.
  const tab = location.hash === '#results' ? 'results' : 'upcoming';
  const [controls, setControls] = useState({ tournament: '', page: 1, tab });
  const { status, data, error, retry } = useApiResource(loadMatches);
  // The page number belongs to the tab it was chosen on; switching tabs starts from page 1.
  const page = controls.tab === tab ? controls.page : 1;

  function change(field, value) { setControls((previous) => ({ ...previous, [field]: value, page: 1, tab })); }
  function reset() { setControls({ tournament: '', page: 1, tab }); }
  const results = selectMatches(data?.matches ?? [], {
    tournament: controls.tournament, page, tab, sort: tab === 'results' ? 'date-desc' : 'date-asc',
  });

  return <div>
    <PageHeader title="Every round matters." description="Explore upcoming fixtures and completed results." />
    <div className="competition-tabs" role="group" aria-label="Match status">
      {['upcoming', 'results'].map((value) => (
        <button key={value} type="button" aria-pressed={tab === value}
          onClick={() => navigate(value === 'results' ? '/matches#results' : '/matches')}>
          {value === 'results' ? 'Results' : 'Upcoming'}
        </button>
      ))}
    </div>
    {status === 'loading' && <RequestState title="Loading matches…" message="Getting fixtures, teams, and tournaments." />}
    {status === 'error' && <RequestState error failure={error} title="Unable to load matches" message={error?.message} onRetry={retry} />}
    {status === 'success' && <>
      <div className="directory-controls competition-controls">
        <label><span>Tournament</span>
          <select value={controls.tournament} onChange={(event) => change('tournament', event.target.value)}>
            <option value="">All tournaments</option>
            {data.tournaments.map((item) => <option key={item.id} value={item.id}>{withoutEditionMarker(item.name)}</option>)}
          </select>
        </label>
        <button className="directory-reset" type="button" onClick={reset}>Reset filters</button>
      </div>
      <p className="directory-summary" role="status">
        {results.total
          ? `Showing ${results.start + 1}–${results.start + results.items.length} of ${results.total} ${tab === 'results' ? 'results' : 'upcoming matches'} · Page ${results.page} of ${results.pageCount}`
          : '0 matches found'}
      </p>
      <section id={tab === 'results' ? 'results' : 'upcoming'} aria-label={tab === 'results' ? 'Completed results' : 'Upcoming matches'}>
        {results.total ? (
          <div className="competition-match-list">
            {results.items.map((match) => <MatchRow key={match.id} match={match} teams={data.teams} tournaments={data.tournaments} />)}
          </div>
        ) : <RequestState title="No matches found" message="Try another tournament, or reset the filters." />}
      </section>
      <Pagination label="Matches pagination" page={results.page} pageCount={results.pageCount}
        onPageChange={(next) => setControls((previous) => ({ ...previous, page: next, tab }))} />
    </>}
  </div>;
}
