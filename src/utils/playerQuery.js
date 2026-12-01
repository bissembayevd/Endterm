export const PLAYER_SORTS = [
  ['rating-desc', 'Rating (highest first)'], ['rating-asc', 'Rating (lowest first)'],
  ['nickname-asc', 'Nickname (A–Z)'], ['nickname-desc', 'Nickname (Z–A)'],
  ['age-asc', 'Age (youngest first)'], ['age-desc', 'Age (oldest first)'],
];
export const PLAYER_AGES = [['under-19', '18 and under'], ['19-24', '19–24'], ['25-plus', '25 and older']];
export const PLAYER_STATUSES = [['active', 'Active'], ['free-agent', 'Free agent']];
export const PLAYER_PAGE_SIZES = [10, 20, 50];

const defaults = {
  q: '', country: '', team: '', role: '', status: '', age: '',
  sort: 'rating-desc', page: 1, pageSize: 10,
};

export function readPlayerQuery(params) {
  const option = (name, choices) => choices.some(([id]) => id === params.get(name)) ? params.get(name) : defaults[name];
  const page = Number(params.get('page'));
  const pageSize = Number(params.get('pageSize'));
  return {
    q: (params.get('q') || '').trim().slice(0, 160),
    country: (params.get('country') || '').slice(0, 80),
    team: (params.get('team') || '').slice(0, 128),
    role: (params.get('role') || '').slice(0, 80),
    status: option('status', PLAYER_STATUSES),
    age: option('age', PLAYER_AGES),
    sort: option('sort', PLAYER_SORTS),
    page: Number.isSafeInteger(page) && page > 0 ? page : 1,
    pageSize: PLAYER_PAGE_SIZES.includes(pageSize) ? pageSize : 10,
  };
}

export function writePlayerQuery(query, includeDefaults = false) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value !== defaults[key] || (includeDefaults && value !== '')) params.set(key, value);
  }
  return params.toString();
}
