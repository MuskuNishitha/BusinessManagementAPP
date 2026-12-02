import { createContext, useCallback, useContext, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import { requestError, useSession } from './Session';

export const BusinessContext = createContext(null);
export const useBusiness = () => useContext(BusinessContext);

export function useRequest() {
  const { api, token, logout } = useSession();
  return useCallback(
    async (url, method = 'GET', data, signal) => {
      try {
        const response = await api.request({
          url,
          method,
          data,
          signal,
          headers: { Authorization: 'Bearer ' + token },
        });
        return response.data.data;
      } catch (error) {
        if (error.response?.status === 401) await logout();
        throw error;
      }
    },
    [api, token, logout],
  );
}

export function useData(path, load) {
  const request = useRequest();
  const [state, setState] = useState({});
  const [revision, setRevision] = useState(0);
  const refresh = () => setRevision(value => value + 1);
  useFocusEffect(
    useCallback(() => {
      if (!path) return;
      let active = true;
      setState(previous =>
        previous.path === path && previous.data
          ? { path, revision, data: previous.data, pending: true }
          : { path, revision, loading: true },
      );
      const controller = new AbortController();
      (load
        ? load(request, path, controller.signal)
        : request(path, 'GET', undefined, controller.signal)
      ).then(
        data => {
          if (active) setState({ path, revision, data });
        },
        error => {
          if (active) setState({ path, revision, error: requestError(error) });
        },
      );
      return () => {
        active = false;
        controller.abort();
      };
    }, [path, request, revision, load]),
  );
  const current =
    state.path === path && (state.revision === revision || state.data);
  const refreshing =
    !!path &&
    revision > 0 &&
    (state.revision !== revision ||
      state.pending ||
      (state.path === path && state.loading));
  return { ...(current ? state : { loading: !!path }), refreshing, refresh };
}
