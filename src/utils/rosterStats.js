export const ROSTER_CAPACITY = 5;
export const FILL_CATEGORIES = [
  { value: 'empty', label: 'Empty' },
  { value: 'partial', label: 'Partial' },
  { value: 'full', label: 'Full' },
];

export function rosterFill(roster) {
  const size = roster.members.length;
  if (size === 0) return 'empty';
  return size === ROSTER_CAPACITY ? 'full' : 'partial';
}

export function summarizeRosters(rosters) {
  const fill = { empty: 0, partial: 0, full: 0 };
  const assignments = new Map();
  let occupied = 0;
  for (const roster of rosters) {
    fill[rosterFill(roster)]++;
    occupied += roster.members.length;
    for (const member of roster.members) {
      const role = member.role?.trim() || 'Unknown';
      assignments.set(role, (assignments.get(role) ?? 0) + 1);
    }
  }

  return {
    total: rosters.length,
    full: fill.full,
    occupied,
    available: rosters.length * ROSTER_CAPACITY - occupied,
    fill,
    roles: [...assignments].sort(([a, countA], [b, countB]) => countB - countA || a.localeCompare(b)),
  };
}
