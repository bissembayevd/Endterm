import { useCallback } from 'react';
import { useParams, Link, useLocation } from 'react-router-dom';
import { getPlayerById, getTeamById } from '../services/api';
import useApiResource from '../hooks/useApiResource';
import RequestState from '../components/RequestState';
import SafeImage from '../components/SafeImage';
import AddToRoster from '../components/AddToRoster';
import TeamLogo from '../components/TeamLogo';
import '../styles/teams.css';
import '../styles/players.css';

export default function PlayerDetails() {
  const { playerId } = useParams();
  return <PlayerProfile key={playerId} playerId={playerId} />;
}

function PlayerProfile({ playerId }) {
  const location = useLocation();
  const load = useCallback(async (options) => {
    const player = await getPlayerById(playerId, options);
    const team = player.status === 'active' && player.teamId ? await getTeamById(player.teamId, options) : null;
    return { player, team };
  }, [playerId]);
  const { status, data, error, retry } = useApiResource(load);
  const missing = error?.code === 'NOT_FOUND' || error?.code === 'INVALID_ID';
  const from = location.state?.fromDirectory;
  const fromFreeAgents = from?.pathname === '/free-agents';
  const back = fromFreeAgents || from?.pathname === '/players' ? from : '/players';

  return <div className="player-details-page">
    <Link className="back-link" to={back}>← {fromFreeAgents ? 'All free agents' : 'Players'}</Link>
    {status === 'loading' && <RequestState title="Loading player…" message="Getting the player profile." />}
    {status === 'error' && <RequestState error failure={error} title={missing ? 'Player not found' : 'Unable to load player'}
      message={missing ? 'This player ID is not in the directory.' : error?.message || 'Please try again.'} onRetry={missing ? undefined : retry} />}
    {status === 'success' && <PlayerInformation player={data.player} team={data.team} />}
  </div>;
}

function PlayerInformation({ player, team }) {
  const freeAgent = player.status === 'free-agent';
  const facts = [
    ['Player ID', player.id],
    ['Status', freeAgent ? 'Free agent' : 'Active player'],
    ['Nationality', player.nationality],
    ['Age', `${player.age} years`],
    ['Role', player.provenance && !player.provenance.roleVerified ? 'Unverified' : player.role],
    ['Rating', player.rating.toFixed(2)],
  ];
  return <>
    <header className="player-profile-header">
      <SafeImage src={freeAgent ? '/images/player-placeholder.svg' : player.image} fallback="/images/player-placeholder.svg" alt="" loading="eager" />
      <div><p className="eyebrow">PLAYER PROFILE</p><h1>{player.nickname}</h1><p>{player.firstName} {player.lastName}</p>
        <span className="player-status-badge">{freeAgent ? 'Free agent · Available' : 'Active player'}</span>
      </div>
    </header>
    <section className="player-profile-information" aria-labelledby="player-information">
      <h2 id="player-information">Player information</h2>
      <dl className="player-facts">{facts.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
    </section>
    <section className="player-team-section" aria-labelledby="player-team">
      <h2 id="player-team">{team ? (player.provenance ? 'Team at roster snapshot' : 'Team') : 'Availability'}</h2>
      {team ? <Link className="player-team-link" to={`/teams/${team.id}`}>
        <TeamLogo team={team} /><span>{team.name}<small>{team.country} · Rank #{team.ranking}</small></span>
        <span className="directory-detail-link">View team →</span>
      </Link> : <p>Available as a free agent. This player is not attached to a team.</p>}
    </section>
    <AddToRoster playerId={player.id} />
  </>;
}
