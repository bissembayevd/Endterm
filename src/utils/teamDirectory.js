/** Players of a team in the team's own order. Search, filters and pagination run on the server. */
export function getTeamRoster(team, players) {
  const byId = new Map(players.map((player) => [player.id, player]));
  return team.playerIds.map((id) => byId.get(id)).filter((player) => player && player.teamId === team.id);
}
