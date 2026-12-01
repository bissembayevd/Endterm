import { useCallback, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { readQuery, writeQuery } from '../utils/directoryQuery';

/**
 * Directory filters stored in the URL with useSearchParams, so they survive refresh and
 * back/forward navigation. `fields` must be a module-level constant (stable identity).
 *
 * update(changes) writes a new URL only when the serialized query actually changes,
 * which avoids duplicate history entries and duplicate requests.
 */
export default function useDirectoryQuery(fields) {
  const [params, setParams] = useSearchParams();
  const query = useMemo(() => readQuery(params, fields), [params, fields]);
  const serialized = writeQuery(query, fields);

  const update = useCallback((changes) => {
    const next = writeQuery({ ...query, ...changes }, fields);
    if (next !== serialized) setParams(next);
  }, [query, fields, serialized, setParams]);

  const reset = useCallback(() => {
    if (serialized) setParams('');
  }, [serialized, setParams]);

  return { query, update, reset, requestQuery: writeQuery(query, fields, true) };
}
