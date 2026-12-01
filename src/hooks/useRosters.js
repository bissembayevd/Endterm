import { useCallback, useMemo } from 'react';
import { createRosterService } from '../services/rosters';
import useApiResource from './useApiResource';

/**
 * Business-logic hook: the signed-in user's rosters and the operations on them.
 * Pages only render the result and call these functions.
 */
export function useRosters(user) {
  // One service per user, so list/create keep stable identities between renders.
  const service = useMemo(() => createRosterService(user), [user]);
  const { data, refresh, ...resource } = useApiResource(service.list);

  const addPlayer = useCallback(async (rosterId, playerId) => {
    const roster = await service.addPlayer(rosterId, playerId);
    refresh(); // keeps the current list on screen while it reloads
    return roster;
  }, [service, refresh]);

  return { ...resource, rosters: data, refresh, create: service.create, addPlayer };
}

/** One roster by ID, with update / delete / remove-member operations. */
export function useRoster(user, rosterId) {
  const service = useMemo(() => createRosterService(user), [user]);
  const load = useCallback((options) => service.get(rosterId, options), [service, rosterId]);
  const { data, refresh, ...resource } = useApiResource(load);

  const update = useCallback(async (values) => {
    await service.update(rosterId, values);
    refresh();
  }, [service, rosterId, refresh]);

  const removePlayer = useCallback(async (playerId) => {
    await service.removePlayer(rosterId, playerId);
    refresh();
  }, [service, rosterId, refresh]);

  const remove = useCallback(() => service.remove(rosterId), [service, rosterId]);

  return { ...resource, roster: data, refresh, update, removePlayer, remove };
}
